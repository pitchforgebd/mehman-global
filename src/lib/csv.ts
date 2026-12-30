export type CsvColumn<T> = {
  readonly header: string;
  readonly value: (row: T) => string | number | null | undefined;
};

/**
 * RFC 4180-ish: quote a field only when it needs it, double any embedded
 * quote, `\r\n` line endings throughout (the format's own convention, not
 * the platform's).
 */
function cell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCsv<T>(rows: readonly T[], columns: readonly CsvColumn<T>[]): string {
  const lines = [columns.map((column) => cell(column.header)).join(",")];
  // What visitors typed is in here, so nothing may run as a formula.
  for (const row of rows) {
    lines.push(
      columns
        .map((column) => {
          const value = column.value(row);
          return cell(typeof value === "string" ? safeCsvCell(value) : value);
        })
        .join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}

/**
 * The read half of `toCsv`'s own RFC-4180-ish shape (Phase 9b-1, the
 * redirects manager's CSV import) — not a new dependency, since this is one
 * file's worth of parsing for a format this project already writes.
 *
 * A quoted field may contain a comma, `\r`/`\n`, or an escaped `""`; an
 * unquoted field may not contain a quote at all. Line endings are accepted
 * as `\r\n` or bare `\n`, since a file re-exported by a spreadsheet tool
 * will not always keep `toCsv`'s own `\r\n`.
 */
function parseLine(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      fields.push(field);
      field = "";
    } else {
      field += char;
    }
  }
  fields.push(field);
  return fields;
}

/**
 * Returns one object per data row, keyed by the header row's own column
 * names — a row with the wrong number of fields throws, naming its own
 * (1-indexed, header excluded) row number, rather than silently shifting
 * every later column.
 */
export function parseCsv(text: string): Record<string, string>[] {
  const rows = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => line.length > 0)
    .map(parseLine);
  const [header, ...dataRows] = rows;
  if (!header) return [];

  return dataRows.map((row, index) => {
    if (row.length !== header.length) {
      throw new Error(`CSV row ${index + 1} has ${row.length} fields, expected ${header.length}`);
    }
    return Object.fromEntries(header.map((name, column) => [name, row[column] ?? ""]));
  });
}

/**
 * Every row of a CSV as a plain grid of text, header included.
 *
 * `parseCsv` above is for files this project writes (one header, strict
 * column count). An office sheet is neither: ragged rows, blank lines that
 * matter, a quoted field with a line break in it, a leading byte-order mark
 * from Excel, and sometimes `;` instead of `,` (Excel in a Bangladeshi or
 * European locale). So this reads the whole text as one stream rather than
 * line by line, and keeps every row it finds.
 */
export function parseCsvRows(text: string): string[][] {
  const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  // The delimiter is whichever of the two appears more in the first line,
  // outside quotes. Ties go to the comma.
  let commas = 0;
  let semicolons = 0;
  let quoted = false;
  for (const char of source) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && (char === "\n" || char === "\r")) break;
    else if (!quoted && char === ",") commas += 1;
    else if (!quoted && char === ";") semicolons += 1;
  }
  const delimiter = semicolons > commas ? ";" : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let touched = false;

  const endField = () => {
    row.push(field);
    field = "";
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
    touched = false;
  };

  for (let i = 0; i < source.length; i++) {
    const char = source.charAt(i);
    if (inQuotes) {
      if (char === '"') {
        if (source.charAt(i + 1) === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"' && field === "") {
      inQuotes = true;
      touched = true;
    } else if (char === delimiter) {
      endField();
      touched = true;
    } else if (char === "\r") {
      if (source.charAt(i + 1) === "\n") i += 1;
      endRow();
    } else if (char === "\n") {
      endRow();
    } else {
      field += char;
      touched = true;
    }
  }
  // A final line with no line break after it.
  if (touched || field !== "" || row.length > 0) endRow();

  return rows;
}

/**
 * One cell as it should be written into a CSV that someone will open in a
 * spreadsheet.
 *
 * A cell that starts with `=`, `+`, `-` or `@` is run as a formula by Excel
 * and Sheets, which is how a pasted `=HYPERLINK(...)` becomes an attack on
 * whoever downloads the file. A leading apostrophe makes the program treat it
 * as text. A plain number such as `-5` is left alone, because that one is
 * data, not a formula. A phone number such as `+880 1712 345678` is not: Excel
 * would drop the plus and the spaces.
 */
export function safeCsvCell(value: string): string {
  if (/^[=+\-@\t\r]/.test(value) && !/^-?\d+(\.\d+)?$/.test(value)) return `'${value}`;
  return value;
}

/** A grid of text as CSV, with `safeCsvCell` applied to every cell. */
export function gridToCsv(rows: readonly (readonly string[])[]): string {
  return (
    rows.map((row) => row.map((value) => cell(safeCsvCell(value))).join(",")).join("\r\n") + "\r\n"
  );
}
