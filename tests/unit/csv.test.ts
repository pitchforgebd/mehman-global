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

  it("never lets a visitor's words run as a formula, and keeps phone numbers as text", () => {
    const typed = ["=1+1", "=cmd|' /C calc'!A0", "@SUM(A1)", "+880 1712 345678", "-5"];
    const csv = toCsv(
      typed.map((value) => ({ value })),
      [{ header: "Value", value: (row) => row.value }],
    );
    expect(csv.split("\r\n").slice(1, -1)).toEqual([
      "'=1+1",
      "'=cmd|' /C calc'!A0",
      "'@SUM(A1)",
      "'+880 1712 345678",
      "-5",
    ]);
  });
});
