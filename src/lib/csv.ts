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
