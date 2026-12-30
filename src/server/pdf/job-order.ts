import "server-only";

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

import { env } from "@/env";

/**
 * The job order PDF — docs/10 section 5.
 *
 * Built with pdf-lib's standard (non-embedded) fonts on purpose: this is an
 * internal demand-letter attachment, not public marketing collateral, and
 * CLAUDE.md non-negotiable 3 rules out adding a font-subsetting step for a
 * document nobody will judge on typography. Standard fonts also means no
 * network fetch and no file bundled into the lambda/Passenger process — the
 * whole generator is this one module.
 *
 * There is no settings-driven branding yet (Phase 9), so the only identity on
 * the page is the plain company name and site URL in the footer — nothing
 * that risks being read as copying the reference site's own branding.
 */

export type JobOrderPdfManpowerItem = {
  readonly category: string;
  readonly profession: string;
  readonly quantity: number;
  readonly salary: string;
  readonly ageRequirement?: string | null;
  readonly visaProfession?: string | null;
  readonly projectReference?: string | null;
  readonly tradeTestCentre?: string | null;
  readonly experience?: string | null;
  readonly visaArrangement?: string | null;
  readonly deploymentPeriod?: string | null;
  readonly description?: string | null;
};

export type JobOrderPdfConditions = {
  readonly contractPeriod?: string | null;
  readonly workingHours?: string | null;
  readonly food?: string | null;
  readonly transportation?: string | null;
  readonly accommodation?: string | null;
  readonly insurance?: string | null;
  readonly joiningTicket?: string | null;
  readonly returnTicket?: string | null;
  readonly serviceCharges?: string | null;
  readonly recruitmentMode?: string | null;
  /** "Holidays/other benefits" free text. */
  readonly benefits?: string | null;
  /** "Visa sponsor details" free text. */
  readonly sponsorDetails?: string | null;
  /** "General description" free text. */
  readonly description?: string | null;
  /** "Additional terms" free text. */
  readonly notes?: string | null;
  readonly overtime?: string | null | undefined;
  readonly testCriteria?: string | null | undefined;
  readonly stagedDepartures?: string | null | undefined;
  readonly neededBy?: string | null | undefined;
};

/**
 * Everything the document needs, as a plain object rather than a Prisma
 * model — this is the exact shape the caller (the job-order service) builds
 * before handing it to `generateJobOrderPdf`.
 */
export type JobOrderPdfInput = {
  readonly referenceNumber: string;
  readonly date: Date;
  readonly companyName: string;
  /** The employer's own reference for this demand, if they gave one. */
  readonly clientReference?: string | null;
  readonly country: string;
  readonly city?: string | null;
  readonly contactPerson: string;
  readonly email: string;
  readonly phone: string;
  readonly items: readonly JobOrderPdfManpowerItem[];
  readonly conditions: JobOrderPdfConditions;
};

const AGENCY_NAME = "Mehman Global Services";

const PAGE_WIDTH = 595.28; // A4 at 72dpi
const PAGE_HEIGHT = 841.89;
const MARGIN = 50;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const FOOTER_RESERVED = 36;
const BOTTOM = MARGIN + FOOTER_RESERVED;

const INK = rgb(0.11, 0.11, 0.11);
const MUTED = rgb(0.4, 0.4, 0.4);
const RULE = rgb(0.82, 0.82, 0.82);

/**
 * `text` with what the standard fonts cannot draw replaced.
 *
 * They hold Western letters only, and pdf-lib throws on the first other one:
 * a demand written partly in Bangla got no PDF at all. Embedding a Bangla font
 * would need a shaping library this host's build leaves out, so the PDF says
 * where such words were and the dashboard shows them as they were typed.
 */
function printable(text: string, letters: ReadonlySet<number>): string {
  const drawable = (char: string) => /\s/.test(char) || letters.has(char.codePointAt(0) ?? 0);
  let out = "";
  let skipping = false;
  for (const char of text.normalize("NFC")) {
    if (drawable(char) && !(skipping && /\s/.test(char))) {
      out += (skipping && !/[\s.,;:)]/.test(char) ? " " : "") + char;
      skipping = false;
    } else if (!skipping && !drawable(char)) {
      out += "[text in another script]";
      skipping = true;
    }
  }
  return out;
}

/** The same for every piece of text in the order. */
function allPrintable<T>(value: T, letters: ReadonlySet<number>): T {
  if (typeof value === "string") return printable(value, letters) as T;
  if (Array.isArray(value)) return value.map((entry: unknown) => allPrintable(entry, letters)) as T;
  if (typeof value === "object" && value !== null && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, allPrintable(entry, letters)]),
    ) as T;
  }
  return value;
}

type Fonts = { readonly regular: PDFFont; readonly bold: PDFFont };

type Cursor = { page: PDFPage; y: number };

function addPage(doc: PDFDocument): Cursor {
  const page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  return { page, y: PAGE_HEIGHT - MARGIN };
}

/** New page when `needed` points of vertical space would run past the footer. */
function ensureSpace(doc: PDFDocument, cursor: Cursor, needed: number): Cursor {
  if (cursor.y - needed < BOTTOM) return addPage(doc);
  return cursor;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(candidate, size) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawText(
  cursor: Cursor,
  text: string,
  options: { x?: number; size?: number; font: PDFFont; color?: ReturnType<typeof rgb> },
): void {
  cursor.page.drawText(text, {
    x: options.x ?? MARGIN,
    y: cursor.y,
    size: options.size ?? 10,
    font: options.font,
    color: options.color ?? INK,
  });
}

function drawRule(cursor: Cursor): void {
  cursor.page.drawLine({
    start: { x: MARGIN, y: cursor.y },
    end: { x: PAGE_WIDTH - MARGIN, y: cursor.y },
    thickness: 0.75,
    color: RULE,
  });
}

/** Label/value pairs, two per row, wrapped as needed — used for the employer block and the conditions grid. */
function drawFieldGrid(
  doc: PDFDocument,
  cursor: Cursor,
  fonts: Fonts,
  pairs: readonly (readonly [string, string])[],
): Cursor {
  const colWidth = CONTENT_WIDTH / 2;
  const labelSize = 8.5;
  const valueSize = 10;
  let working = cursor;

  for (let i = 0; i < pairs.length; i += 2) {
    const left = pairs[i];
    const right = pairs[i + 1];
    const leftLines = left ? wrapText(left[1], fonts.regular, valueSize, colWidth - 10) : [];
    const rightLines = right ? wrapText(right[1], fonts.regular, valueSize, colWidth - 10) : [];
    const rowLines = Math.max(leftLines.length, rightLines.length, 1);
    const rowHeight = 14 + rowLines * 13 + 6;

    working = ensureSpace(doc, working, rowHeight);

    if (left) {
      drawText(working, left[0], { x: MARGIN, size: labelSize, font: fonts.bold, color: MUTED });
      let ly = working.y - 13;
      for (const line of leftLines.length > 0 ? leftLines : [""]) {
        drawText({ page: working.page, y: ly }, line, {
          x: MARGIN,
          size: valueSize,
          font: fonts.regular,
        });
        ly -= 13;
      }
    }
    if (right) {
      const rx = MARGIN + colWidth;
      drawText(working, right[0], { x: rx, size: labelSize, font: fonts.bold, color: MUTED });
      let ry = working.y - 13;
      for (const line of rightLines.length > 0 ? rightLines : [""]) {
        drawText({ page: working.page, y: ry }, line, {
          x: rx,
          size: valueSize,
          font: fonts.regular,
        });
        ry -= 13;
      }
    }

    working = { page: working.page, y: working.y - rowHeight };
  }

  return working;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const TABLE_COLUMNS = [
  { label: "Category", x: MARGIN, width: 95 },
  { label: "Profession", x: MARGIN + 95, width: 150 },
  { label: "Qty", x: MARGIN + 245, width: 40 },
  { label: "Salary & allowances", x: MARGIN + 285, width: CONTENT_WIDTH - 285 },
] as const;

function drawTableHeader(cursor: Cursor, fonts: Fonts): Cursor {
  const headerY = cursor.y;
  for (const column of TABLE_COLUMNS) {
    drawText({ page: cursor.page, y: headerY }, column.label, {
      x: column.x,
      size: 9,
      font: fonts.bold,
      color: MUTED,
    });
  }
  const next = { page: cursor.page, y: headerY - 12 };
  drawRule(next);
  return { page: next.page, y: next.y - 10 };
}

const OPTIONAL_ITEM_FIELDS: readonly (readonly [string, keyof JobOrderPdfManpowerItem])[] = [
  ["Age requirement", "ageRequirement"],
  ["Visa profession", "visaProfession"],
  ["Project reference", "projectReference"],
  ["Trade test centre", "tradeTestCentre"],
  ["Experience", "experience"],
  ["Visa/work-permit arrangement", "visaArrangement"],
  ["Deployment period", "deploymentPeriod"],
];

function itemDetailLine(item: JobOrderPdfManpowerItem): string | null {
  const parts = OPTIONAL_ITEM_FIELDS.map(([label, key]) => {
    const value = item[key];
    return value ? `${label}: ${value}` : null;
  }).filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join("  ·  ") : null;
}

function drawRequirementsTable(
  doc: PDFDocument,
  cursor: Cursor,
  fonts: Fonts,
  items: readonly JobOrderPdfManpowerItem[],
): Cursor {
  let working = ensureSpace(doc, cursor, 40);
  working = drawTableHeader(working, fonts);

  for (const [index, item] of items.entries()) {
    const professionLines = wrapText(
      item.profession,
      fonts.regular,
      9.5,
      TABLE_COLUMNS[1].width - 6,
    );
    const salaryLines = wrapText(item.salary, fonts.regular, 9.5, TABLE_COLUMNS[3].width - 6);
    const categoryLines = wrapText(item.category, fonts.regular, 9.5, TABLE_COLUMNS[0].width - 6);
    const coreLines = Math.max(professionLines.length, salaryLines.length, categoryLines.length, 1);

    const detail = itemDetailLine(item);
    const detailLines = detail ? wrapText(detail, fonts.regular, 8, CONTENT_WIDTH - 10) : [];
    const descriptionLines = item.description
      ? wrapText(`Description: ${item.description}`, fonts.regular, 8, CONTENT_WIDTH - 10)
      : [];

    const rowHeight = coreLines * 12 + (detailLines.length + descriptionLines.length) * 10.5 + 10;

    // A fresh page re-draws the header row, so a row never starts right under a
    // page break with no column labels above it.
    if (working.y - rowHeight < BOTTOM) {
      working = addPage(doc);
      working = drawTableHeader(working, fonts);
    }

    const rowTop = working.y;
    const columns = [categoryLines, professionLines, [String(item.quantity)], salaryLines];
    for (const [colIndex, lines] of columns.entries()) {
      const column = TABLE_COLUMNS[colIndex]!;
      let ly = rowTop;
      for (const line of lines.length > 0 ? lines : [""]) {
        drawText({ page: working.page, y: ly }, line, {
          x: column.x,
          size: 9.5,
          font: fonts.regular,
        });
        ly -= 12;
      }
    }

    let detailY = rowTop - coreLines * 12 - 2;
    for (const line of detailLines) {
      drawText({ page: working.page, y: detailY }, line, {
        x: MARGIN,
        size: 8,
        font: fonts.regular,
        color: MUTED,
      });
      detailY -= 10.5;
    }
    for (const line of descriptionLines) {
      drawText({ page: working.page, y: detailY }, line, {
        x: MARGIN,
        size: 8,
        font: fonts.regular,
        color: MUTED,
      });
      detailY -= 10.5;
    }

    working = { page: working.page, y: detailY - 2 };
    if (index < items.length - 1) {
      drawRule(working);
      working = { page: working.page, y: working.y - 8 };
    }
  }

  return working;
}

const CONDITION_LABELS: readonly (readonly [string, keyof JobOrderPdfConditions])[] = [
  ["Contract period", "contractPeriod"],
  ["Working hours / weekly off", "workingHours"],
  ["Overtime basis", "overtime"],
  ["Food", "food"],
  ["Transportation", "transportation"],
  ["Accommodation", "accommodation"],
  ["Insurance / medical / Iqama", "insurance"],
  ["Joining air ticket", "joiningTicket"],
  ["Return air ticket", "returnTicket"],
  ["Service charges / fee terms", "serviceCharges"],
  ["Mode of recruitment", "recruitmentMode"],
  ["Staged departures", "stagedDepartures"],
  ["Needed on site by", "neededBy"],
];

export async function generateJobOrderPdf(order: JobOrderPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Job Order ${order.referenceNumber}`);
  doc.setProducer(AGENCY_NAME);

  const fonts: Fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
  };
  const input = allPrintable(order, new Set(fonts.regular.getCharacterSet()));

  let cursor = addPage(doc);

  // Header.
  drawText(cursor, AGENCY_NAME, { size: 14, font: fonts.bold });
  cursor = { page: cursor.page, y: cursor.y - 20 };
  drawText(cursor, "Job Order", { size: 11, font: fonts.regular, color: MUTED });
  cursor = { page: cursor.page, y: cursor.y - 16 };
  drawText(cursor, `Reference: ${input.referenceNumber}`, { size: 10, font: fonts.bold });
  cursor = { page: cursor.page, y: cursor.y - 13 };
  drawText(cursor, `Date: ${formatDate(input.date)}`, { size: 10, font: fonts.regular });
  cursor = { page: cursor.page, y: cursor.y - 18 };
  drawRule(cursor);
  cursor = { page: cursor.page, y: cursor.y - 20 };

  // Employer details.
  drawText(cursor, "Employer details", { size: 11, font: fonts.bold });
  cursor = { page: cursor.page, y: cursor.y - 16 };

  const employerPairs: (readonly [string, string])[] = [
    ["Company", input.companyName],
    ["Contact person", input.contactPerson],
    ["Email", input.email],
    ["Phone", input.phone],
    ["Country / deployment sector", input.country],
    ["City / project location", input.city ?? "—"],
  ];
  if (input.clientReference) {
    employerPairs.push(["Client job order reference", input.clientReference], ["", ""]);
  }
  cursor = drawFieldGrid(doc, cursor, fonts, employerPairs);
  cursor = { page: cursor.page, y: cursor.y - 10 };

  // Requirements.
  cursor = ensureSpace(doc, cursor, 40);
  const totalQuantity = input.items.reduce((sum, item) => sum + item.quantity, 0);
  drawText(cursor, `Manpower requirements (total requested: ${totalQuantity})`, {
    size: 11,
    font: fonts.bold,
  });
  cursor = { page: cursor.page, y: cursor.y - 16 };
  cursor = drawRequirementsTable(doc, cursor, fonts, input.items);
  cursor = { page: cursor.page, y: cursor.y - 6 };

  // Conditions.
  cursor = ensureSpace(doc, cursor, 40);
  drawText(cursor, "Employment conditions", { size: 11, font: fonts.bold });
  cursor = { page: cursor.page, y: cursor.y - 16 };

  const conditionPairs = CONDITION_LABELS.map(
    ([label, key]) => [label, input.conditions[key] || "—"] as const,
  );
  cursor = drawFieldGrid(doc, cursor, fonts, conditionPairs);

  const freeTextFields: (readonly [string, string | null | undefined])[] = [
    ["Test criteria accepted", input.conditions.testCriteria],
    ["Holidays / other benefits", input.conditions.benefits],
    ["Visa sponsor details", input.conditions.sponsorDetails],
    ["General description", input.conditions.description],
    ["Additional terms", input.conditions.notes],
  ];
  for (const [label, value] of freeTextFields) {
    if (!value) continue;
    const lines = wrapText(value, fonts.regular, 9.5, CONTENT_WIDTH);
    cursor = ensureSpace(doc, cursor, 14 + lines.length * 12);
    drawText(cursor, label, { size: 8.5, font: fonts.bold, color: MUTED });
    cursor = { page: cursor.page, y: cursor.y - 13 };
    for (const line of lines) {
      drawText(cursor, line, { size: 9.5, font: fonts.regular });
      cursor = { page: cursor.page, y: cursor.y - 12 };
    }
    cursor = { page: cursor.page, y: cursor.y - 4 };
  }

  // Declaration.
  cursor = ensureSpace(doc, cursor, 40);
  cursor = { page: cursor.page, y: cursor.y - 6 };
  drawRule(cursor);
  cursor = { page: cursor.page, y: cursor.y - 16 };
  const declaration =
    "This document is generated from the information submitted through the " +
    `${AGENCY_NAME} job order form and is provided for recruitment processing between the ` +
    "parties named above. It carries no guarantee of visa approval or deployment timing.";
  for (const line of wrapText(declaration, fonts.regular, 8.5, CONTENT_WIDTH)) {
    cursor = ensureSpace(doc, cursor, 12);
    drawText(cursor, line, { size: 8.5, font: fonts.regular, color: MUTED });
    cursor = { page: cursor.page, y: cursor.y - 11 };
  }

  // Footer — page numbers and the site, added last so the final page count is known.
  const pages = doc.getPages();
  for (const [index, page] of pages.entries()) {
    const footerY = MARGIN - 18;
    page.drawLine({
      start: { x: MARGIN, y: footerY + 14 },
      end: { x: PAGE_WIDTH - MARGIN, y: footerY + 14 },
      thickness: 0.5,
      color: RULE,
    });
    page.drawText(`${AGENCY_NAME} · ${env.APP_URL}`, {
      x: MARGIN,
      y: footerY,
      size: 8,
      font: fonts.regular,
      color: MUTED,
    });
    const pageLabel = `Page ${index + 1} of ${pages.length}`;
    const labelWidth = fonts.regular.widthOfTextAtSize(pageLabel, 8);
    page.drawText(pageLabel, {
      x: PAGE_WIDTH - MARGIN - labelWidth,
      y: footerY,
      size: 8,
      font: fonts.regular,
      color: MUTED,
    });
  }

  return await doc.save();
}
