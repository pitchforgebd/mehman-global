/**
 * Builders for Tiptap JSON, so fixture copy reads as prose rather than as a
 * tree of node objects.
 *
 * Rich text is stored as JSON and rendered through a whitelist (docs/04
 * section 6), never as HTML — which is why these produce the same node shapes
 * the editor will, and why a fixture written here is valid CMS content in
 * Phase 7 without conversion.
 */
export type RichNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
};

export type RichDoc = { type: "doc"; content: RichNode[] };

export const doc = (...content: RichNode[]): RichDoc => ({ type: "doc", content });

/** Inline text. `bold`/`italic` take the marks; `link` takes an href. */
export const t = (text: string, marks?: ("bold" | "italic")[]): RichNode => ({
  type: "text",
  text,
  ...(marks?.length ? { marks: marks.map((type) => ({ type })) } : {}),
});

export const link = (text: string, href: string): RichNode => ({
  type: "text",
  text,
  marks: [{ type: "link", attrs: { href } }],
});

export const p = (...content: (RichNode | string)[]): RichNode => ({
  type: "paragraph",
  content: content.map((node) => (typeof node === "string" ? t(node) : node)),
});

export const h = (level: 2 | 3 | 4, text: string): RichNode => ({
  type: "heading",
  attrs: { level },
  content: [t(text)],
});

export const li = (...content: (RichNode | string)[]): RichNode => ({
  type: "listItem",
  content: [p(...content)],
});

export const ul = (...items: RichNode[]): RichNode => ({ type: "bulletList", content: items });
export const ol = (...items: RichNode[]): RichNode => ({ type: "orderedList", content: items });

export const quote = (text: string): RichNode => ({
  type: "blockquote",
  content: [p(text)],
});

export const rule = (): RichNode => ({ type: "horizontalRule" });
