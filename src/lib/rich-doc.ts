import { z } from "zod";

import { textAlignOf, textColorOf } from "@/lib/rich-style";
import { sanitizeUrl } from "@/lib/url";
import { readVideoRef } from "@/lib/video-link";

/**
 * A stored rich text document, rebuilt from an allow list as it is saved
 * (D-169).
 *
 * Nothing is removed from what arrived; a new document is written from the
 * parts named here. So a script, an event attribute, a `javascript:` link or an
 * iframe to another site is not filtered out, it is never copied. `RichText`
 * applies its own list again when it draws.
 */
const MAX_DOC_CHARS = 200_000;
const MAX_DEPTH = 20;

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A picture from our own uploads, never an address somewhere else or `data:`. */
export function ownMediaSrc(value: unknown): string | null {
  return typeof value === "string" &&
    /^\/media\/[A-Za-z0-9][A-Za-z0-9/_.-]*$/.test(value) &&
    !value.includes("..")
    ? value
    : null;
}

function whole(value: unknown, min: number, max: number, fallback: number): number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max
    ? (value as number)
    : fallback;
}

function cleanMarks(value: unknown): Json[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((mark: unknown): Json[] => {
    if (!isObject(mark)) return [];
    if (mark["type"] === "bold" || mark["type"] === "italic" || mark["type"] === "underline")
      return [{ type: mark["type"] }];
    if (mark["type"] === "color") {
      const name = isObject(mark["attrs"]) ? textColorOf(mark["attrs"]["name"]) : null;
      return name ? [{ type: "color", attrs: { name } }] : [];
    }
    if (mark["type"] === "link") {
      const href = isObject(mark["attrs"]) ? mark["attrs"]["href"] : null;
      const safe = typeof href === "string" ? sanitizeUrl(href) : null;
      return safe ? [{ type: "link", attrs: { href: safe } }] : [];
    }
    return [];
  });
}

const CONTAINERS = new Set([
  "paragraph",
  "bulletList",
  "listItem",
  "blockquote",
  "table",
  "tableRow",
]);
/** Containers the editor cannot open when they hold nothing. */
const NEVER_EMPTY = new Set([
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "table",
  "tableRow",
]);

function cleanNode(node: unknown, depth: number): Json | null {
  if (!isObject(node) || depth > MAX_DEPTH) return null;
  const type = node["type"];
  const attrs = isObject(node["attrs"]) ? node["attrs"] : {};

  if (type === "text") {
    const text = node["text"];
    if (typeof text !== "string" || text === "") return null;
    const marks = cleanMarks(node["marks"]);
    return marks.length > 0 ? { type, text, marks } : { type, text };
  }
  if (type === "hardBreak" || type === "horizontalRule") return { type };

  if (type === "image") {
    const src = ownMediaSrc(attrs["src"]);
    if (!src) return null;
    const alt = typeof attrs["alt"] === "string" ? attrs["alt"].trim().slice(0, 300) : "";
    const mediaId = attrs["mediaId"];
    return {
      type,
      attrs: {
        src,
        alt,
        mediaId: typeof mediaId === "string" ? mediaId.slice(0, 30) : null,
        width: whole(attrs["width"], 1, 20_000, 0) || null,
        height: whole(attrs["height"], 1, 20_000, 0) || null,
      },
    };
  }
  if (type === "video") {
    const video = readVideoRef(attrs["provider"], attrs["videoId"]);
    if (!video) return null;
    const title = typeof attrs["title"] === "string" ? attrs["title"].trim().slice(0, 200) : "";
    return { type, attrs: { ...video, title } };
  }

  const raw = Array.isArray(node["content"]) ? (node["content"] as unknown[]) : [];
  const content = raw.flatMap((child): Json[] => {
    const clean = cleanNode(child, depth + 1);
    return clean ? [clean] : [];
  });
  const held = content.length > 0 ? { content } : {};
  if (content.length === 0 && NEVER_EMPTY.has(String(type))) return null;

  const align = textAlignOf(attrs["align"]);
  if (type === "heading") {
    return {
      type,
      attrs: { level: whole(attrs["level"], 2, 4, 2), ...(align ? { align } : {}) },
      ...held,
    };
  }
  if (type === "paragraph" && align) return { type, attrs: { align }, ...held };
  if (type === "orderedList") {
    return { type, attrs: { start: whole(attrs["start"], 1, 9999, 1) }, ...held };
  }
  if (type === "tableCell" || type === "tableHeader") {
    return {
      type,
      attrs: {
        colspan: whole(attrs["colspan"], 1, 20, 1),
        rowspan: whole(attrs["rowspan"], 1, 100, 1),
      },
      content: content.length > 0 ? content : [{ type: "paragraph" }],
    };
  }
  return typeof type === "string" && CONTAINERS.has(type) ? { type, ...held } : null;
}

function hasContent(node: Json): boolean {
  if (typeof node["text"] === "string") return node["text"].trim() !== "";
  if (node["type"] === "image" || node["type"] === "video") return true;
  return Array.isArray(node["content"]) && (node["content"] as Json[]).some(hasContent);
}

/** An optional document; one with nothing in it is stored as nothing. */
export const richDocSchema = z
  .strictObject({ type: z.literal("doc"), content: z.array(z.unknown()).default([]) })
  .nullable()
  .refine((doc) => JSON.stringify(doc).length <= MAX_DOC_CHARS, "That text is too long")
  .transform((doc) => {
    const content = (doc?.content ?? []).flatMap((node): Json[] => {
      const clean = cleanNode(node, 1);
      return clean ? [clean] : [];
    });
    return content.some((node) => hasContent(node)) ? { type: "doc" as const, content } : null;
  });

export type RichDoc = z.output<typeof richDocSchema>;

/** Whether a stored document shows the upload with this id. */
export function docUsesMedia(doc: unknown, mediaId: string): boolean {
  if (!isObject(doc)) return false;
  if (doc["type"] === "image" && isObject(doc["attrs"]) && doc["attrs"]["mediaId"] === mediaId) {
    return true;
  }
  return Array.isArray(doc["content"]) && doc["content"].some((n) => docUsesMedia(n, mediaId));
}
