import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RichText } from "@/components/site/RichText";
import { docUsesMedia, richDocSchema } from "@/lib/rich-doc";
import { parseVideoLink } from "@/lib/video-link";

/** Saving rebuilds a long description from an allow list; drawing checks again (D-169). */
const text = (value: string, marks?: unknown[]) => ({
  type: "text",
  text: value,
  ...(marks ? { marks } : {}),
});
const p = (...content: unknown[]) => ({ type: "paragraph", content });
const save = (...content: unknown[]) => richDocSchema.parse({ type: "doc", content });
const draw = (doc: unknown) => renderToStaticMarkup(<RichText doc={doc} />);

const picture = {
  type: "image",
  attrs: { src: "/media/2026/12/abc-crew", alt: "A crew", mediaId: "m1", width: 1200, height: 800 },
};
const cell = (type: string, value: string, attrs = {}) => ({
  type,
  attrs,
  content: [p(text(value))],
});

describe("what is kept", () => {
  it("pictures, videos and tables survive saving and are drawn", () => {
    const doc = save(
      picture,
      { type: "video", attrs: { provider: "vimeo", videoId: "123456789" } },
      {
        type: "table",
        content: [
          { type: "tableRow", content: [cell("tableHeader", "Trade"), cell("tableHeader", "Pay")] },
          {
            type: "tableRow",
            content: [cell("tableCell", "Welder", { colspan: 2, onclick: "x" })],
          },
        ],
      },
    );
    const html = draw(doc);
    expect(html).toContain('src="/media/2026/12/abc-crew-1280.webp"');
    expect(html).toContain('alt="A crew"');
    expect(html).toContain('src="https://player.vimeo.com/video/123456789?dnt=1"');
    expect(html).toMatch(/<th[^>]*>.*Trade/);
    expect(html).toContain('colSpan="2"');
    expect(html).not.toContain("onclick");
    expect(docUsesMedia(doc, "m1")).toBe(true);
    expect(docUsesMedia(doc, "m2")).toBe(false);
  });
});

describe("what is not", () => {
  it.each([
    ["a script", { type: "script", content: [text("alert(1)")] }],
    ["raw html", { type: "html", attrs: { html: "<script>alert(1)</script>" } }],
    ["a base64 picture", { type: "image", attrs: { src: "data:image/png;base64,AAAA" } }],
    ["a picture on another site", { type: "image", attrs: { src: "https://evil.example/a.png" } }],
    ["a path that climbs out", { type: "image", attrs: { src: "/media/../private/cv.pdf" } }],
    ["another site's player", { type: "video", attrs: { provider: "evil", videoId: "123456789" } }],
    [
      "an id that is not one",
      { type: "video", attrs: { provider: "vimeo", videoId: '1" onload="x' } },
    ],
  ])("%s is never stored, nor drawn if it was", (_name, node) => {
    expect(save(node)).toBeNull();
    expect(JSON.stringify(save(p(text("Kept")), node))).toBe(
      JSON.stringify({ type: "doc", content: [p(text("Kept"))] }),
    );
    expect(draw({ type: "doc", content: [node] })).not.toMatch(/script|img|iframe/);
  });

  it("a javascript link keeps its words and loses the link", () => {
    const doc = save(
      p(text("Click", [{ type: "link", attrs: { href: "javascript:alert(1)", onclick: "x" } }])),
    );
    expect(JSON.stringify(doc)).toBe(JSON.stringify({ type: "doc", content: [p(text("Click"))] }));
  });

  it("script tags typed as words stay words", () => {
    expect(draw(save(p(text("<script>alert(1)</script>"))))).toContain("&lt;script&gt;");
  });

  it("nesting without end is cut off", () => {
    let node: unknown = p(text("deep"));
    for (let i = 0; i < 100; i += 1) node = { type: "blockquote", content: [node] };
    expect(save(node)).toBeNull();
  });
});

describe("a pasted video link", () => {
  it.each([
    ["https://youtu.be/dQw4w9WgXcQ", "youtube"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0", "youtube"],
    ["https://vimeo.com/123456789", "vimeo"],
    ["https://player.vimeo.com/video/123456789", "vimeo"],
  ])("%s is %s", (url, provider) => {
    expect(parseVideoLink(url)?.provider).toBe(provider);
  });

  it.each(["https://vimeo.com.evil.example/123456789", "https://example.com/123456789", "hello"])(
    "%s is refused",
    (url) => {
      expect(parseVideoLink(url)).toBeNull();
    },
  );
});

describe("the toolbar's styles", () => {
  it("underline, a palette colour and alignment are kept and drawn", () => {
    const doc = save(
      {
        type: "paragraph",
        attrs: { align: "center" },
        content: [
          text("Tested", [{ type: "underline" }, { type: "color", attrs: { name: "green" } }]),
        ],
      },
      { type: "heading", attrs: { level: 3, align: "right" }, content: [text("Pay")] },
    );
    const html = draw(doc);
    expect(html).toMatch(/<p class="[^"]*text-center/);
    expect(html).toMatch(/<h3 [^>]*text-right/);
    expect(html).toContain("text-brand-deep");
    expect(html).toContain("<u>");
  });

  it("a colour or alignment of its own is dropped, not drawn", () => {
    const html = draw(
      save({
        type: "paragraph",
        attrs: { align: "center;position:fixed" },
        content: [
          text("Plain", [
            { type: "color", attrs: { name: "url(javascript:1)" } },
            { type: "color", attrs: { name: "constructor" } },
          ]),
        ],
      }),
    );
    expect(html).toContain("Plain");
    expect(html).not.toMatch(/position|javascript|style=|text-center|<span class/);
  });
});
