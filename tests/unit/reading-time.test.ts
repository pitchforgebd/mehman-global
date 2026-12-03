import { describe, expect, it } from "vitest";

import { readingMinutesOf } from "@/lib/reading-time";

function doc(...paragraphs: string[]) {
  return {
    type: "doc",
    content: paragraphs.map((text) => ({
      type: "paragraph",
      content: [{ type: "text", text }],
    })),
  };
}

describe("readingMinutesOf", () => {
  it("is never less than one minute", () => {
    expect(readingMinutesOf(doc("One short sentence."))).toBe(1);
    expect(readingMinutesOf({ type: "doc", content: [] })).toBe(1);
  });

  it("rounds up to the next whole minute", () => {
    const words = Array.from({ length: 201 }, () => "word").join(" ");
    expect(readingMinutesOf(doc(words))).toBe(2);
  });

  it("counts text nested inside list items and blockquotes", () => {
    const nested = {
      type: "doc",
      content: [
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                { type: "paragraph", content: [{ type: "text", text: "word ".repeat(250) }] },
              ],
            },
          ],
        },
      ],
    };
    expect(readingMinutesOf(nested)).toBe(2);
  });

  it("ignores nodes with no text, such as a horizontal rule", () => {
    expect(readingMinutesOf({ type: "doc", content: [{ type: "horizontalRule" }] })).toBe(1);
  });
});
