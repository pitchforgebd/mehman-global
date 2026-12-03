import { describe, expect, it } from "vitest";

import { toCsv } from "@/lib/csv";

describe("toCsv", () => {
  it("writes a header row and one row per input, CRLF-terminated", () => {
    const csv = toCsv(
      [{ id: "1", name: "Shahidul Islam" }],
      [
        { header: "ID", value: (row) => row.id },
        { header: "Name", value: (row) => row.name },
      ],
    );

    expect(csv).toBe("ID,Name\r\n1,Shahidul Islam\r\n");
  });

  it("quotes a field containing a comma, quote or newline, doubling embedded quotes", () => {
    const csv = toCsv(
      [{ note: 'Said "hello", then left\nnext line' }],
      [{ header: "Note", value: (row) => row.note }],
    );

    expect(csv).toBe('Note\r\n"Said ""hello"", then left\nnext line"\r\n');
  });

  it("renders null/undefined values as an empty field", () => {
    const csv = toCsv(
      [{ value: null }, { value: undefined }],
      [{ header: "Value", value: (row) => row.value }],
    );

    expect(csv).toBe("Value\r\n\r\n\r\n");
  });
});
