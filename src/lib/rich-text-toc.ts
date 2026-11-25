import { uniqueSlugs } from "@/lib/slug";

/**
 * The headings in a Tiptap document, for a table of contents.
 *
 * Read from the stored JSON, not scraped from the rendered page: it has to
 * work during a server render, where there is no DOM to walk. `RichText`
 * derives its heading ids from the same `uniqueSlugs` call, which is what
 * keeps the links and the targets in step.
 */
export type TocEntry = { id: string; text: string; level: 2 | 3 };

type Node = { type?: unknown; attrs?: Record<string, unknown>; content?: unknown; text?: unknown };

export function headingsOf(doc: unknown): TocEntry[] {
  const nodes = Array.isArray((doc as Node)?.content) ? ((doc as Node).content as Node[]) : [];

  const found = nodes
    .filter((node) => node.type === "heading")
    .map((node) => {
      const raw = Number(node.attrs?.["level"] ?? 2);
      return {
        level: raw === 3 ? (3 as const) : (2 as const),
        text: textOf(node),
      };
    })
    .filter((entry) => entry.text.length > 0);

  const ids = uniqueSlugs(found.map((entry) => entry.text));
  return found.map((entry, index) => ({ ...entry, id: ids[index] ?? `section-${index}` }));
}

function textOf(node: Node): string {
  const content = Array.isArray(node.content) ? (node.content as Node[]) : [];
  return content
    .map((child) => (typeof child.text === "string" ? child.text : ""))
    .join("")
    .trim();
}
