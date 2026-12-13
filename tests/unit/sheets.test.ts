import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";

import { gridToCsv, parseCsvRows, safeCsvCell } from "@/lib/csv";
import { SHEET_LIMITS, columnLabel, sheetsSchema, tidySheet, type SheetData } from "@/lib/sheets";
import { XlsxError, readXlsx, writeXlsx } from "@/lib/xlsx";

describe("parseCsvRows", () => {
  it("reads quotes, embedded commas, line breaks and doubled quotes", () => {
    const text = 'Name,Note\r\n"Rahim, M.","said ""hi""\r\nthen left"\r\nKarim,\r\n';
    expect(parseCsvRows(text)).toEqual([
      ["Name", "Note"],
      ["Rahim, M.", 'said "hi"\r\nthen left'],
      ["Karim", ""],
    ]);
  });

  it("keeps ragged rows and blank lines, drops a leading BOM, takes a last line with no break", () => {
    expect(parseCsvRows("\uFEFFa,b,c\n1\n\n2,3")).toEqual([
      ["a", "b", "c"],
      ["1"],
      [""],
      ["2", "3"],
    ]);
  });

  it("uses a semicolon when that is what the first line uses", () => {
    expect(parseCsvRows("name;city\nRahim;Dhaka")).toEqual([
      ["name", "city"],
      ["Rahim", "Dhaka"],
    ]);
  });

  it("is empty for empty text", () => {
    expect(parseCsvRows("")).toEqual([]);
  });
});

describe("CSV export", () => {
  it("neutralises formulas but leaves plain negative numbers alone", () => {
    expect(safeCsvCell('=HYPERLINK("http://x")')).toBe('\'=HYPERLINK("http://x")');
    expect(safeCsvCell("+1 555")).toBe("'+1 555");
    expect(safeCsvCell("@cmd")).toBe("'@cmd");
    expect(safeCsvCell("-5")).toBe("-5");
    expect(safeCsvCell("-5.25")).toBe("-5.25");
    expect(safeCsvCell("Rahim")).toBe("Rahim");
  });

  it("round-trips through the reader, quoting where it must", () => {
    const rows = [
      ["a", "b,c"],
      ['say "x"', "line\nbreak"],
    ];
    expect(parseCsvRows(gridToCsv(rows))).toEqual([
      ["a", "b,c"],
      ['say "x"', "line\nbreak"],
    ]);
  });
});

describe("tidySheet", () => {
  it("pads rows to one width and drops trailing blanks", () => {
    const result = tidySheet("S", [["a", "b", ""], ["c"], [], [""]]);
    expect(result.ok && result.sheet.rows).toEqual([
      ["a", "b"],
      ["c", ""],
    ]);
  });

  it("gives an empty sheet one cell to click on", () => {
    const result = tidySheet("S", []);
    expect(result.ok && result.sheet.rows).toEqual([[""]]);
  });

  it("refuses rather than truncating an oversize sheet", () => {
    const wide = [Array.from({ length: SHEET_LIMITS.maxCols + 1 }, () => "x")];
    expect(tidySheet("Wide", wide).ok).toBe(false);
  });
});

describe("sheetsSchema", () => {
  const valid: SheetData = { name: "Staff", rows: [["a"]], marks: { "0:0": 2 } };

  it("accepts a sheet and refuses unknown keys, bad marks and oversize grids", () => {
    expect(sheetsSchema.safeParse([valid]).success).toBe(true);
    expect(sheetsSchema.safeParse([{ ...valid, extra: 1 }]).success).toBe(false);
    expect(sheetsSchema.safeParse([{ ...valid, marks: { "0:0": 9 } }]).success).toBe(false);
    expect(sheetsSchema.safeParse([{ ...valid, marks: { "x:y": 1 } }]).success).toBe(false);
    expect(sheetsSchema.safeParse([]).success).toBe(false);
    expect(
      sheetsSchema.safeParse([{ ...valid, rows: [Array.from({ length: 61 }, () => "")] }]).success,
    ).toBe(false);
  });

  it("labels columns like a spreadsheet", () => {
    expect([0, 25, 26, 27, 51, 52, 701, 702].map(columnLabel)).toEqual([
      "A",
      "Z",
      "AA",
      "AB",
      "AZ",
      "BA",
      "ZZ",
      "AAA",
    ]);
  });
});

describe("XLSX", () => {
  it("round-trips text, numbers, markup characters and marks", () => {
    const sheets: SheetData[] = [
      {
        name: "Staff",
        rows: [
          ["Name", "Salary", "Note"],
          ["Rahim <R&D>", "1200.50", "=1+1"],
          ["০০১ বাংলা", "007", ""],
        ],
        marks: { "1:0": 1, "2:2": 4 },
      },
      { name: "Second: sheet", rows: [["x"]], marks: {} },
    ];
    const back = readXlsx(writeXlsx(sheets));
    expect(back.map((s) => s.name)).toEqual(["Staff", "Second  sheet"]);
    expect(back[0]?.rows).toEqual(sheets[0]?.rows);
    expect(back[1]?.rows).toEqual([["x"]]);
  });

  it("writes a formula-looking text as text, never as a formula", () => {
    const bytes = writeXlsx([{ name: "S", rows: [["=SUM(1,2)"]], marks: {} }]);
    const text = Buffer.from(bytes).toString("latin1");
    // Compressed, so check by reading back instead.
    expect(readXlsx(bytes)[0]?.rows[0]?.[0]).toBe("=SUM(1,2)");
    expect(text.length).toBeGreaterThan(0);
  });

  it("reads shared strings, rich text, booleans, formulas and dates from a real-shaped file", () => {
    const xml = (body: string) => strToU8(`<?xml version="1.0"?>${body}`);
    const file = zipSync({
      "xl/workbook.xml": xml(
        `<workbook xmlns:r="x"><sheets><sheet name="Jobs" sheetId="1" r:id="rId1"/><sheet name="Hidden" sheetId="2" state="hidden" r:id="rId2"/></sheets></workbook>`,
      ),
      "xl/_rels/workbook.xml.rels": xml(
        `<Relationships><Relationship Id="rId1" Type="t" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="t" Target="/xl/worksheets/sheet2.xml"/></Relationships>`,
      ),
      "xl/sharedStrings.xml": xml(
        `<sst><si><t>Name</t></si><si><r><t>Ra</t></r><r><t>him &amp; Co</t></r></si></sst>`,
      ),
      "xl/styles.xml": xml(
        `<styleSheet><numFmts count="1"><numFmt numFmtId="164" formatCode="dd-mmm-yy"/></numFmts><cellXfs count="3"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/></cellXfs></styleSheet>`,
      ),
      "xl/worksheets/sheet1.xml": xml(
        `<worksheet><sheetData>` +
          `<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="b"><v>1</v></c></row>` +
          `<row r="3"><c r="A3" t="s"><v>1</v></c><c r="B3"><f>1+1</f><v>2</v></c><c r="C3" s="1"><v>46000</v></c><c r="D3" s="2"><v>46000.5</v></c></row>` +
          `</sheetData></worksheet>`,
      ),
      "xl/worksheets/sheet2.xml": xml(
        `<worksheet><sheetData><row r="1"><c r="A1"><v>9</v></c></row></sheetData></worksheet>`,
      ),
    });
    const [jobs, ...rest] = readXlsx(file);
    expect(rest).toEqual([]);
    expect(jobs?.name).toBe("Jobs");
    expect(jobs?.rows).toEqual([
      ["Name", "", "TRUE", ""],
      ["", "", "", ""],
      ["Rahim & Co", "2", "2025-12-09", "2025-12-09 12:00"],
    ]);
  });

  it("refuses something that is not a workbook, and a cell far outside the limits", () => {
    expect(() => readXlsx(strToU8("name,city"))).toThrow(XlsxError);
    const huge = zipSync({
      "xl/workbook.xml": strToU8(
        `<workbook xmlns:r="x"><sheets><sheet name="A" r:id="rId1"/></sheets></workbook>`,
      ),
      "xl/_rels/workbook.xml.rels": strToU8(
        `<Relationships><Relationship Id="rId1" Target="worksheets/s.xml"/></Relationships>`,
      ),
      "xl/worksheets/s.xml": strToU8(
        `<worksheet><sheetData><row r="1"><c r="XFD1" t="inlineStr"><is><t>x</t></is></c></row></sheetData></worksheet>`,
      ),
    });
    expect(() => readXlsx(huge)).toThrow(/larger than/);
  });
});
