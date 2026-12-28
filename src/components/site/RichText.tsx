import NextLink from "next/link";

import { cx } from "@/lib/cx";
import { isExternal, sanitizeUrl } from "@/lib/url";
import { mediaImgProps } from "@/lib/media-url";
import { ownMediaSrc } from "@/lib/rich-doc";
import { headingsOf } from "@/lib/rich-text-toc";
import { TEXT_ALIGN, TEXT_COLORS, textAlignOf, textColorOf } from "@/lib/rich-style";
import { readVideoRef, videoEmbedUrl } from "@/lib/video-link";

/**
 * Tiptap JSON, rendered through a whitelist — docs/04 section 6.
 *
 * Rich text is stored as JSON rather than HTML precisely so that rendering it
 * is not an injection decision: there is no `dangerouslySetInnerHTML` here and
 * there never will be. Anything this renderer does not recognise is dropped,
 * so a node added by a future editor plugin, or crafted by hand in the
 * database, cannot reach the page.
 *
 * Allowed: paragraph, heading (h2-h4), bold, italic, underline, a colour and
 * an alignment from the site's own list (`rich-style`), link, bulletList,
 * orderedList, listItem, blockquote, hardBreak, horizontalRule, table, image
 * (our own uploads only) and video (YouTube and Vimeo only). Links pass
 * `sanitizeUrl` and external ones get `rel="noopener noreferrer"`.
 */
type Mark = { type?: unknown; attrs?: Record<string, unknown> };
type Node = {
  type?: unknown;
  text?: unknown;
  attrs?: Record<string, unknown>;
  content?: unknown;
  marks?: unknown;
};

const HEADING_SIZE = { 2: "text-h2", 3: "text-h3", 4: "text-lg font-medium" } as const;

export function RichText({ doc, className }: { doc: unknown; className?: string }) {
  const nodes = childrenOf(doc);
  if (nodes.length === 0) return null;

  // Headings get the same ids the table of contents links to, derived from the
  // document rather than from the rendered output so both agree.
  const headingIds = new Map(headingsOf(doc).map((entry) => [entry.text, entry.id]));

  return (
    <div className={cx("rich flex flex-col gap-4", className)}>
      {nodes.map((node, index) => (
        <Block key={index} node={node} headingIds={headingIds} />
      ))}
    </div>
  );
}

function alignClass(node: Node): string | undefined {
  const align = textAlignOf(node.attrs?.["align"]);
  return align ? TEXT_ALIGN[align] : undefined;
}

function childrenOf(node: unknown): Node[] {
  if (!node || typeof node !== "object") return [];
  const content = (node as Node).content;
  return Array.isArray(content) ? (content.filter(Boolean) as Node[]) : [];
}

function Block({ node, headingIds }: { node: Node; headingIds?: Map<string, string> | undefined }) {
  switch (node.type) {
    case "paragraph":
      return (
        <p
          className={cx(
            "measure text-ink-2 [[data-theme='inverse']_&]:text-paper/80",
            alignClass(node),
          )}
        >
          <Inline nodes={childrenOf(node)} />
        </p>
      );

    case "heading": {
      const raw = Number(node.attrs?.["level"] ?? 2);
      const level = raw === 3 || raw === 4 ? raw : 2;
      const Tag = `h${level}` as const;

      // The id comes from the stored document, via the same `uniqueSlugs` call
      // the table of contents uses, so a link and its target cannot disagree.
      const text = childrenOf(node)
        .map((child) => (typeof child.text === "string" ? child.text : ""))
        .join("")
        .trim();
      const id = headingIds?.get(text);

      return (
        <Tag
          {...(id ? { id } : {})}
          className={cx(
            HEADING_SIZE[level],
            "mt-2 scroll-mt-28 text-ink [[data-theme='inverse']_&]:text-paper",
            alignClass(node),
          )}
        >
          <Inline nodes={childrenOf(node)} />
        </Tag>
      );
    }

    case "bulletList":
      return (
        <ul className="flex measure list-disc flex-col gap-2 pl-5 text-ink-2 marker:text-brand [[data-theme='inverse']_&]:text-paper/80">
          <ListItems nodes={childrenOf(node)} />
        </ul>
      );

    case "orderedList":
      return (
        <ol className="flex measure list-decimal flex-col gap-2 pl-5 text-ink-2 marker:text-ink-3 [[data-theme='inverse']_&]:text-paper/80">
          <ListItems nodes={childrenOf(node)} />
        </ol>
      );

    case "blockquote":
      return (
        <blockquote className="measure border-l-2 border-brand pl-5 text-ink [[data-theme='inverse']_&]:text-paper">
          {childrenOf(node).map((child, index) => (
            <Block key={index} node={child} headingIds={headingIds} />
          ))}
        </blockquote>
      );

    case "horizontalRule":
      return (
        <hr className="my-2 border-t border-rule [[data-theme='inverse']_&]:border-paper/15" />
      );

    case "table":
      return (
        // Scrolls by itself on a phone, and by keyboard, so the page never does.
        <div className="max-w-full overflow-x-auto" tabIndex={0} role="group" aria-label="Table">
          <table>
            <tbody>
              {childrenOf(node)
                .filter((row) => row.type === "tableRow")
                .map((row, index) => (
                  <tr key={index}>
                    {childrenOf(row).map((cell, cellIndex) => (
                      <Cell key={cellIndex} cell={cell} />
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      );

    case "image": {
      const src = ownMediaSrc(node.attrs?.["src"]);
      if (!src) return null;
      const alt = node.attrs?.["alt"];
      const width = Number(node.attrs?.["width"]);
      const height = Number(node.attrs?.["height"]);
      return (
        // eslint-disable-next-line @next/next/no-img-element -- `mediaImgProps` is the loader here
        <img
          {...mediaImgProps(src)}
          {...(width > 0 && height > 0 ? { width, height } : {})}
          sizes="(min-width: 800px) 46rem, 100vw"
          alt={typeof alt === "string" ? alt : ""}
          loading="lazy"
        />
      );
    }

    case "video": {
      const video = readVideoRef(node.attrs?.["provider"], node.attrs?.["videoId"]);
      if (!video) return null;
      const title = node.attrs?.["title"];
      return (
        <iframe
          src={videoEmbedUrl(video)}
          title={typeof title === "string" && title ? title : "Video"}
          loading="lazy"
          allow="fullscreen; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      );
    }

    default:
      // Unknown node: dropped on purpose, silently. A warning here would be
      // noise in production and this is a whitelist, not an error path.
      return null;
  }
}

function Cell({ cell }: { cell: Node }) {
  if (cell.type !== "tableCell" && cell.type !== "tableHeader") return null;
  const Tag = cell.type === "tableHeader" ? "th" : "td";
  const span = (name: string) => Math.max(1, Number(cell.attrs?.[name]) || 1);
  return (
    <Tag colSpan={span("colspan")} rowSpan={span("rowspan")}>
      {childrenOf(cell).map((child, index) => (
        <Block key={index} node={child} />
      ))}
    </Tag>
  );
}

function ListItems({ nodes }: { nodes: Node[] }) {
  return (
    <>
      {nodes
        .filter((node) => node.type === "listItem")
        .map((node, index) => (
          <li key={index}>
            {childrenOf(node).map((child, childIndex) =>
              child.type === "paragraph" ? (
                alignClass(child) ? (
                  <span key={childIndex} className={cx("block", alignClass(child))}>
                    <Inline nodes={childrenOf(child)} />
                  </span>
                ) : (
                  <Inline key={childIndex} nodes={childrenOf(child)} />
                )
              ) : (
                <Block key={childIndex} node={child} />
              ),
            )}
          </li>
        ))}
    </>
  );
}

function Inline({ nodes }: { nodes: Node[] }) {
  return (
    <>
      {nodes.map((node, index) => {
        if (node.type === "hardBreak") return <br key={index} />;
        if (node.type !== "text" || typeof node.text !== "string") return null;

        const marks = Array.isArray(node.marks) ? (node.marks as Mark[]) : [];
        let element: React.ReactNode = node.text;

        for (const mark of marks) {
          if (mark?.type === "bold") element = <strong>{element}</strong>;
          if (mark?.type === "italic") element = <em>{element}</em>;
          if (mark?.type === "underline") element = <u>{element}</u>;
          const color = mark?.type === "color" ? textColorOf(mark.attrs?.["name"]) : null;
          if (color) element = <span className={TEXT_COLORS[color].className}>{element}</span>;
        }

        const linkMark = marks.find((mark) => mark?.type === "link");
        if (linkMark) {
          const raw = linkMark.attrs?.["href"];
          const href = typeof raw === "string" ? sanitizeUrl(raw) : null;
          // A link whose href we will not allow keeps its text and loses the
          // link, rather than disappearing from the sentence.
          if (href) {
            const external = isExternal(href);
            return (
              <NextLink
                key={index}
                href={href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="text-brand-deep underline underline-offset-4 hover:no-underline [[data-theme='inverse']_&]:text-brand-on-band"
              >
                {element}
              </NextLink>
            );
          }
        }

        return <span key={index}>{element}</span>;
      })}
    </>
  );
}
