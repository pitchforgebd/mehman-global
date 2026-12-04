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
  for (const row of rows) {
    lines.push(columns.map((column) => cell(column.value(row))).join(","));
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
