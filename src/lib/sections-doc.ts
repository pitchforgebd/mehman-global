import type { Section } from "@/sections/section";
import type { RichDoc } from "@/lib/rich-doc";

/**
 * A page's sections, rewritten as one long description (D-170).
 *
 * Used when a service moves to the simple form, so none of its text has to be
 * typed again. What is only layout or a form (the hero, buttons, contact
 * panels, other services) is left out; the sections themselves are not touched.
 */
type Json = Record<string, unknown>;

const text = (value: string, marks?: Json[]): Json => ({
  type: "text",
  text: value,
  ...(marks ? { marks } : {}),
});
const paragraph = (...content: Json[]): Json => ({ type: "paragraph", content });
const heading = (level: 2 | 3, value: string): Json => ({
  type: "heading",
  attrs: { level },
  content: [text(value)],
});

/** Entries of a title with a line under it. */
function list(
  type: "bulletList" | "orderedList",
  items: readonly { title: string; text?: string | undefined }[],
): Json {
  return {
    type,
    ...(type === "orderedList" ? { attrs: { start: 1 } } : {}),
    content: items.map((item) => ({
      type: "listItem",
      content: [
        item.text
          ? paragraph(text(item.title, [{ type: "bold" }]), { type: "hardBreak" }, text(item.text))
          : paragraph(text(item.title)),
      ],
    })),
  };
}

function bodyOf(section: Section): Json[] {
  switch (section.type) {
    case "page-hero":
      return section.data.intro ? [paragraph(text(section.data.intro))] : [];
    case "rich-text":
      return section.data.blocks.flatMap((block) => [
        ...(block.title ? [heading(section.heading?.title ? 3 : 2, block.title)] : []),
        ...(Array.isArray(block.body["content"]) ? (block.body["content"] as Json[]) : []),
      ]);
    case "rich-split":
      return [
        ...section.data.body.map((line) => paragraph(text(line))),
        ...(section.data.bullets.length > 0
          ? [
              list(
                "bulletList",
                section.data.bullets.map((title) => ({ title })),
              ),
            ]
          : []),
      ];
    case "card-grid":
      // Cards that come from a dashboard screen are not this page's own text.
      if (section.data.source !== "manual") return [];
      return [
        list(section.variant === "numbered" ? "orderedList" : "bulletList", section.data.cards),
      ];
    case "feature-list":
      return [list("bulletList", section.data.items)];
    case "process-steps":
      return [list("orderedList", section.data.steps)];
    case "faq":
      return section.data.items.flatMap((item) => [
        heading(3, item.question),
        paragraph(text(item.answer)),
      ]);
    case "pull-quote":
      return [
        {
          type: "blockquote",
          content: [
            paragraph(text(section.data.quote)),
            ...(section.data.attribution ? [paragraph(text(section.data.attribution))] : []),
          ],
        },
      ];
    case "route-network":
      return [
        list(
          "bulletList",
          section.data.corridors.map((corridor) => ({
            title: corridor.country,
            text: [corridor.cities.join(", "), corridor.trades, corridor.note]
              .filter(Boolean)
              .join(". "),
          })),
        ),
      ];
    case "stats": {
      // A figure nobody has confirmed is not carried into the new text.
      const known = section.data.items.filter((item) => !item.unconfirmed);
      return known.length > 0
        ? [
            list(
              "bulletList",
              known.map((item) => ({ title: `${item.display} ${item.label}`, text: item.note })),
            ),
          ]
        : [];
    }
    default:
      return [];
  }
}

export function sectionsToDoc(sections: readonly Section[]): RichDoc {
  const content = sections
    .filter((section) => section.isVisible)
    .flatMap((section) => {
      const body = bodyOf(section);
      if (body.length === 0 || section.type === "page-hero") return body;
      const { title, subtitle } = section.heading ?? {};
      return [
        ...(title ? [heading(2, title)] : []),
        ...(subtitle ? [paragraph(text(subtitle))] : []),
        ...body,
      ];
    });
  return content.length > 0 ? { type: "doc", content } : null;
}
