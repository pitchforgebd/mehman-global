import { strFromU8, strToU8, unzipSync, zipSync, type Unzipped } from "fflate";

import { MARK_COLOURS, SHEET_LIMITS, tidySheet, type SheetData } from "@/lib/sheets";

/**
 * A small XLSX reader and writer, in the browser.
 *
 * Why not a spreadsheet library: the options are either large, or carry a
 * parser the shared host cannot afford, and this screen needs only values and
 * four fill colours (D-157). An `.xlsx` is a zip of XML files; `fflate` (pure
 * JavaScript, no dependencies) does the zip, and the XML is read with a few
 * regular expressions rather than a DOM so this module also runs under Vitest.
 *
 * Reading keeps each cell's displayed value: shared and inline strings as
 * text, numbers as written, dates (a number with a date format) as
 * `YYYY-MM-DD`, booleans as TRUE/FALSE, a formula as its last computed value.
 * Styles, merged cells, charts and images are dropped.
 *
 * The zip is untrusted input: entries are filtered by size before they are
 * inflated, and cell references are range-checked before anything is
 * allocated, so a crafted file cannot ask for a million-row array.
 */

export class XlsxError extends Error {}

const MAX_ENTRY_BYTES = 40 * 1024 * 1024;

/* ── reading ───────────────────────────────────────────────────────────── */

function decodeXml(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, entity: string) => {
    switch (entity) {
      case "amp":
        return "&";
      case "lt":
        return "<";
      case "gt":
        return ">";
      case "quot":
        return '"';
      case "apos":
        return "'";
      default: {
        const code = entity.startsWith("#x")
          ? Number.parseInt(entity.slice(2), 16)
          : Number.parseInt(entity.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : "";
      }
    }
  });
}

function attr(attributes: string, name: string): string | undefined {
  const match = new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attributes);
  return match?.[1] === undefined ? undefined : decodeXml(match[1]);
}

/** The text of every `<t>` in a fragment, joined. Phonetic runs are skipped. */
function textOf(fragment: string): string {
  const withoutPhonetic = fragment.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "");
  let out = "";
  for (const match of withoutPhonetic.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>|<t\b[^>]*\/>/g)) {
    out += decodeXml(match[1] ?? "");
  }
  return out;
}

function columnIndex(letters: string): number {
  let index = 0;
  for (const char of letters) index = index * 26 + (char.charCodeAt(0) - 64);
  return index - 1;
}

function readEntry(files: Unzipped, name: string): string | undefined {
  const entry = files[name];
  return entry ? strFromU8(entry) : undefined;
}

/** Built-in number formats that show a date or a time. */
const BUILT_IN_DATE_FORMATS = new Set([
  14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51,
  52, 53, 54, 55, 56, 57, 58,
]);

function isDateFormatCode(code: string): boolean {
  const bare = code
    .replace(/"[^"]*"/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\\./g, "");
  return /[dmyhs]/i.test(bare) && !/^general$/i.test(bare.trim());
}

/** Which cell style numbers (`s="3"`) format their value as a date. */
function dateStyles(files: Unzipped): Set<number> {
  const styles = readEntry(files, "xl/styles.xml");
  const result = new Set<number>();
  if (!styles) return result;

  const custom = new Map<number, string>();
  for (const match of styles.matchAll(/<numFmt\b([^>]*)\/?>/g)) {
    const id = Number(attr(match[1] ?? "", "numFmtId"));
    const code = attr(match[1] ?? "", "formatCode");
    if (Number.isFinite(id) && code !== undefined) custom.set(id, code);
  }

  const xfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1] ?? "";
  let position = 0;
  for (const match of xfs.matchAll(/<xf\b([^>]*?)(?:\/>|>[\s\S]*?<\/xf>)/g)) {
    const id = Number(attr(match[1] ?? "", "numFmtId") ?? 0);
    const code = custom.get(id);
    if (code !== undefined ? isDateFormatCode(code) : BUILT_IN_DATE_FORMATS.has(id)) {
      result.add(position);
    }
    position += 1;
  }
  return result;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** An Excel serial date (1900 system) as `YYYY-MM-DD`, plus `HH:MM` when it has a time. */
function serialToText(serial: number): string {
  const wholeDays = Math.floor(serial);
  const seconds = Math.round((serial - wholeDays) * 86400);
  // 25569 is the serial of 1970-01-01. The 1900 leap-year bug only affects
  // serials before 61, which no office sheet has.
  const date = new Date((wholeDays - 25569) * 86400000 + seconds * 1000);
  const day = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
  if (seconds === 0) return day;
  const time = `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
  return wholeDays === 0 ? time : `${day} ${time}`;
}

function readSharedStrings(files: Unzipped): string[] {
  const xml = readEntry(files, "xl/sharedStrings.xml");
  if (!xml) return [];
  const strings: string[] = [];
  for (const match of xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>|<si\b[^>]*\/>/g)) {
    strings.push(textOf(match[1] ?? ""));
  }
  return strings;
}

function readSheet(xml: string, shared: string[], dates: Set<number>): string[][] {
  const rows: string[][] = [];
  let rowIndex = -1;

  for (const rowMatch of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const rowRef = attr(rowMatch[1] ?? "", "r");
    rowIndex = rowRef ? Number(rowRef) - 1 : rowIndex + 1;
    if (rowIndex >= SHEET_LIMITS.maxRows) {
      // Blank trailing rows are still rows to Excel; only a row with content matters.
      if (!/<v\b|<is\b/.test(rowMatch[2] ?? "")) continue;
      throw new XlsxError("tooLarge");
    }
    const cells: string[] = (rows[rowIndex] ??= []);
    let colIndex = -1;

    for (const cellMatch of (rowMatch[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attributes = cellMatch[1] ?? "";
      const ref = attr(attributes, "r");
      const refLetters = ref ? /^([A-Z]+)/.exec(ref)?.[1] : undefined;
      colIndex = refLetters ? columnIndex(refLetters) : colIndex + 1;
      const body = cellMatch[2] ?? "";
      const raw = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body)?.[1];
      const type = attr(attributes, "t");

      let value = "";
      if (type === "s") value = shared[Number(raw)] ?? "";
      else if (type === "inlineStr") value = textOf(body);
      else if (type === "b") value = raw === "1" ? "TRUE" : "FALSE";
      else if (raw !== undefined) {
        value = decodeXml(raw);
        const style = Number(attr(attributes, "s") ?? -1);
        if (type !== "str" && type !== "e" && dates.has(style) && /^-?\d+(\.\d+)?$/.test(value)) {
          value = serialToText(Number(value));
        }
      }
      if (value === "") continue;
      if (colIndex >= SHEET_LIMITS.maxCols) throw new XlsxError("tooLarge");
      while (cells.length < colIndex) cells.push("");
      cells[colIndex] = value;
    }
  }
  for (let i = 0; i < rows.length; i++) rows[i] ??= [];
  return rows;
}

/**
 * Every worksheet in an `.xlsx`, in workbook order, as tidy grids.
 *
 * Throws `XlsxError` with a sentence fit to show the person who uploaded it.
 */
export function readXlsx(data: Uint8Array): SheetData[] {
  let files: Unzipped;
  try {
    files = unzipSync(data, {
      filter: (file) =>
        file.originalSize <= MAX_ENTRY_BYTES &&
        (file.name.startsWith("xl/") || file.name === "[Content_Types].xml"),
    });
  } catch {
    throw new XlsxError(
      "That does not look like an Excel (.xlsx) file. Old .xls files are not supported; save it as .xlsx or .csv.",
    );
  }

  const workbook = readEntry(files, "xl/workbook.xml");
  if (!workbook) {
    throw new XlsxError(
      "That does not look like an Excel (.xlsx) file. Old .xls files are not supported; save it as .xlsx or .csv.",
    );
  }
  const rels = readEntry(files, "xl/_rels/workbook.xml.rels") ?? "";
  const targets = new Map<string, string>();
  for (const match of rels.matchAll(/<Relationship\b([^>]*?)\/?>/g)) {
    const id = attr(match[1] ?? "", "Id");
    const target = attr(match[1] ?? "", "Target");
    if (id && target) targets.set(id, target.startsWith("/") ? target.slice(1) : `xl/${target}`);
  }

  const shared = readSharedStrings(files);
  const dates = dateStyles(files);
  const sheets: SheetData[] = [];

  for (const match of workbook.matchAll(/<sheet\b([^>]*?)\/?>/g)) {
    const attributes = match[1] ?? "";
    if (attr(attributes, "state") === "hidden" || attr(attributes, "state") === "veryHidden")
      continue;
    const name = attr(attributes, "name") ?? `Sheet ${sheets.length + 1}`;
    const relId = /\sr:id="([^"]*)"/.exec(attributes)?.[1];
    const path = relId ? targets.get(relId) : undefined;
    const xml = path ? readEntry(files, path) : undefined;
    if (xml === undefined) continue;

    let rows: string[][];
    try {
      rows = readSheet(xml, shared, dates);
    } catch (error) {
      if (error instanceof XlsxError && error.message === "tooLarge") {
        throw new XlsxError(
          `Sheet “${name}” is larger than ${SHEET_LIMITS.maxRows.toLocaleString("en")} rows by ${SHEET_LIMITS.maxCols} columns. Split it into smaller files.`,
        );
      }
      throw error;
    }
    const tidy = tidySheet(name, rows);
    if (!tidy.ok) throw new XlsxError(tidy.error);
    sheets.push(tidy.sheet);
  }

  if (sheets.length === 0) throw new XlsxError("That workbook has no sheets with data in it.");
  if (sheets.length > SHEET_LIMITS.maxSheets) {
    throw new XlsxError(
      `That workbook has ${sheets.length} sheets; the limit is ${SHEET_LIMITS.maxSheets}.`,
    );
  }
  return sheets;
}

/* ── writing ───────────────────────────────────────────────────────────── */

function escapeXml(text: string): string {
  return text

    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cellRef(row: number, col: number): string {
  let letters = "";
  let n = col;
  do {
    letters = String.fromCharCode(65 + (n % 26)) + letters;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return `${letters}${row + 1}`;
}

const PLAIN_NUMBER = /^-?(?:0|[1-9]\d{0,14})(?:\.\d{1,10})?$/;

function sheetXml(sheet: SheetData): string {
  const rows: string[] = [];
  sheet.rows.forEach((row, r) => {
    const cells: string[] = [];
    row.forEach((value, c) => {
      const mark = sheet.marks[`${r}:${c}`];
      const style = mark ? ` s="${mark}"` : "";
      if (value === "" && !mark) return;
      const ref = cellRef(r, c);
      if (value === "") cells.push(`<c r="${ref}"${style}/>`);
      // A plain number is written as one so Excel can sum it; everything else
      // as an inline string, which Excel never evaluates as a formula.
      else if (PLAIN_NUMBER.test(value)) cells.push(`<c r="${ref}"${style}><v>${value}</v></c>`);
      else
        cells.push(
          `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`,
        );
    });
    if (cells.length > 0) rows.push(`<row r="${r + 1}">${cells.join("")}</row>`);
  });
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetData>${rows.join("")}</sheetData></worksheet>`
  );
}

const STYLES_XML =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
  `<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>` +
  `<fills count="${2 + MARK_COLOURS.length}">` +
  `<fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>` +
  MARK_COLOURS.map(
    (colour) =>
      `<fill><patternFill patternType="solid"><fgColor rgb="${colour.argb}"/><bgColor indexed="64"/></patternFill></fill>`,
  ).join("") +
  `</fills>` +
  `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
  `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
  `<cellXfs count="${1 + MARK_COLOURS.length}">` +
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
  MARK_COLOURS.map(
    (_, index) =>
      `<xf numFmtId="0" fontId="0" fillId="${index + 2}" borderId="0" xfId="0" applyFill="1"/>`,
  ).join("") +
  `</cellXfs></styleSheet>`;

/** The sheets as an `.xlsx`, with each marked cell filled in its colour. */
export function writeXlsx(sheets: readonly SheetData[]): Uint8Array {
  // Excel refuses a workbook with two sheets of the same name (compared
  // without regard to case) or a name with any of `\ / ? * [ ] :`.
  const taken = new Set<string>();
  const used = sheets.map((sheet, index) => {
    const base = sheet.name.replace(/[\\/?*[\]:]/g, " ").trim() || `Sheet ${index + 1}`;
    let name = base;
    for (let n = 2; taken.has(name.toLowerCase()); n += 1) {
      name = `${base.slice(0, 28)} ${n}`;
    }
    taken.add(name.toLowerCase());
    return { sheet, index: index + 1, name };
  });
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
        used
          .map(
            ({ index }) =>
              `<Override PartName="/xl/worksheets/sheet${index}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
          )
          .join("") +
        `</Types>`,
    ),
    "_rels/.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
        `</Relationships>`,
    ),
    "xl/workbook.xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>` +
        used
          .map(
            ({ name, index }) =>
              `<sheet name="${escapeXml(name)}" sheetId="${index}" r:id="rId${index}"/>`,
          )
          .join("") +
        `</sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        used
          .map(
            ({ index }) =>
              `<Relationship Id="rId${index}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index}.xml"/>`,
          )
          .join("") +
        `<Relationship Id="rId${used.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        `</Relationships>`,
    ),
    "xl/styles.xml": strToU8(STYLES_XML),
  };
  for (const { sheet, index } of used) {
    files[`xl/worksheets/sheet${index}.xml`] = strToU8(sheetXml(sheet));
  }
  return zipSync(files, { level: 6 });
}
