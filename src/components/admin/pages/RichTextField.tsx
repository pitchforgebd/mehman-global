"use client";

import { useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";

import { uploadMediaFile, acceptFor } from "@/components/admin/media/uploadMediaFile";
import { richMediaExtensions } from "@/components/admin/pages/rich-media";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import { sanitizeUrl } from "@/lib/url";
import { parseVideoLink } from "@/lib/video-link";

/**
 * The one Tiptap editor every `richtext` field uses — docs/04 sections 4 and
 * 6.
 *
 * The toolbar offers exactly what `src/components/site/RichText.tsx` reads:
 * bold, italic, link, heading 2-4, bullet list, numbered list, blockquote,
 * horizontal rule. Nothing more, because content this editor can create and
 * that renderer silently drops is a worse experience than a smaller toolbar —
 * `code`, `codeBlock`, `strike` and `underline` are turned off on `StarterKit`
 * itself so there is no button to wire up for them in the first place.
 *
 * `media` adds pictures, videos and tables, for the long descriptions of a
 * category, a solution and a client (D-169). Page sections and blog posts keep
 * the smaller set.
 *
 * `immediatelyRender: false` is not a performance knob, it is correctness:
 * this field renders inside `ContentTab`, which Next renders on the server
 * for the initial HTML like any other client component, and Tiptap's own
 * `useEditor` throws if it tries to touch `document` outside a browser. With
 * this set, the hook reports `editor: null` until the browser mounts it (also
 * why `tests/unit/section-editor.test.tsx` can render every section type with
 * `react-dom/server` and never need `jsdom`).
 */
export type RichTextDoc = JSONContent & { type: "doc" };

const EMPTY_DOC: RichTextDoc = { type: "doc", content: [{ type: "paragraph" }] };

function isDoc(value: unknown): value is RichTextDoc {
  return (
    typeof value === "object" && value !== null && (value as { type?: unknown }).type === "doc"
  );
}

export function RichTextField({
  id,
  value,
  onChange,
  media,
}: {
  id: string;
  value: unknown;
  onChange: (next: RichTextDoc) => void;
  media?: { readonly canUpload: boolean };
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        code: false,
        codeBlock: false,
        strike: false,
        underline: false,
      }),
      ...(media ? richMediaExtensions : []),
    ],
    content: isDoc(value) ? value : EMPTY_DOC,
    immediatelyRender: false,
    // Off by default in Tiptap 3, which leaves the toolbar showing the state of
    // wherever the cursor was at the last edit.
    shouldRerenderOnTransaction: true,
    // Copied through JSON because ProseMirror's `attrs` have no prototype, and
    // React sends such an object to a Server Action as nothing at all: a link
    // lost its address, a heading its level and a picture its file.
    onUpdate: ({ editor: instance }) =>
      onChange(JSON.parse(JSON.stringify(instance.getJSON())) as RichTextDoc),
    editorProps: {
      attributes: {
        id,
        class: cx(
          "min-h-32 rounded-b-sm border border-t-0 border-ink/20 bg-paper px-3 py-3",
          "text-base text-ink focus:outline-none",
          "prose-headings:font-medium prose-headings:text-ink",
          "rich-editor",
        ),
      },
    },
  });

  if (!editor) {
    return (
      <div className="flex min-h-40 items-center justify-center rounded-sm border border-ink/20 bg-paper-2 text-sm text-ink-3">
        Loading editor…
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <Toolbar editor={editor} media={media} />
      <EditorContent editor={editor} />
    </div>
  );
}

const HEADING_LEVELS = [2, 3, 4] as const;

function Toolbar({
  editor,
  media,
}: {
  editor: Editor;
  media: { readonly canUpload: boolean } | undefined;
}) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [videoOpen, setVideoOpen] = useState(false);

  function openLink() {
    const attributes: Record<string, unknown> = editor.getAttributes("link");
    const current = attributes["href"];
    setLinkUrl(typeof current === "string" ? current : "");
    setLinkOpen(true);
  }

  function applyLink() {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const safe = sanitizeUrl(trimmed);
      if (safe) {
        editor.chain().focus().extendMarkRange("link").setLink({ href: safe }).run();
      }
    }
    setLinkOpen(false);
  }

  return (
    <div className="flex flex-col gap-2 rounded-t-sm border border-ink/20 bg-paper-2 p-2">
      <div className="flex flex-wrap items-center gap-1">
        <ToolbarButton
          label="Bold"
          glyph="B"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <ToolbarButton
          label="Italic"
          glyph="I"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <ToolbarButton
          label="Link"
          icon="link"
          active={editor.isActive("link") || linkOpen}
          onClick={openLink}
        />
        <Divider />
        {HEADING_LEVELS.map((level) => (
          <ToolbarButton
            key={level}
            label={`Heading ${level}`}
            glyph={`H${level}`}
            active={editor.isActive("heading", { level })}
            onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
          />
        ))}
        <Divider />
        <ToolbarButton
          label="Bullet list"
          icon="menu"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <ToolbarButton
          label="Numbered list"
          glyph="1."
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
        <ToolbarButton
          label="Quote"
          glyph="”"
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        />
        <ToolbarButton
          label="Horizontal rule"
          icon="minus"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        />
        {media ? (
          <>
            <Divider />
            {media.canUpload ? <PictureButton editor={editor} /> : null}
            <ToolbarButton
              label="Video"
              icon="play"
              active={videoOpen}
              onClick={() => setVideoOpen(true)}
            />
            <ToolbarButton
              label="Table"
              glyph="Table"
              active={editor.isActive("table")}
              onClick={() =>
                editor.chain().focus().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()
              }
            />
          </>
        ) : null}
      </div>

      {media && editor.isActive("table") ? <TableButtons editor={editor} /> : null}
      {media && editor.isActive("image") ? <PictureText editor={editor} /> : null}
      {videoOpen ? <VideoForm editor={editor} close={() => setVideoOpen(false)} /> : null}

      {linkOpen ? (
        <div className="flex items-center gap-2">
          <input
            autoFocus
            type="text"
            value={linkUrl}
            placeholder="https://"
            onChange={(event) => setLinkUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              }
              if (event.key === "Escape") setLinkOpen(false);
            }}
            className="h-9 flex-1 rounded-sm border border-ink/20 bg-paper px-2 text-sm text-ink"
          />
          <Button type="button" size="sm" onClick={applyLink}>
            Apply
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setLinkOpen(false)}>
            Cancel
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Adds after a selected picture or video. `insertContent` would put the new one
 * in its place, and one is still selected right after it was added.
 */
function insertBlock(editor: Editor, block: JSONContent) {
  const { selection } = editor.state;
  const chain = editor.chain().focus();
  if ("node" in selection) chain.insertContentAt(selection.to, block).run();
  else chain.insertContent(block).run();
}

/** Sends a picture through the same upload as every other one in the dashboard. */
function PictureButton({ editor }: { editor: Editor }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    const result = await uploadMediaFile(file, { kind: "image", folder: "descriptions" });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const { id: mediaId, src, width, height, alt } = result.data;
    insertBlock(editor, {
      type: "image",
      attrs: { src, mediaId, width, height, alt: alt ?? "" },
    });
  }

  return (
    <>
      <ToolbarButton
        label={busy ? "Sending the picture" : "Picture"}
        glyph={busy ? "Sending…" : "Picture"}
        onClick={() => input.current?.click()}
      />
      <input
        ref={input}
        type="file"
        hidden
        data-rich-picture
        accept={acceptFor({ kind: "image" })}
        onChange={(event) => {
          void send(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {error ? (
        <span role="alert" className="text-sm text-danger">
          {error}
        </span>
      ) : null}
    </>
  );
}

/** The description of the picture that is selected, for people who cannot see it. */
function PictureText({ editor }: { editor: Editor }) {
  const alt: unknown = editor.getAttributes("image")["alt"];
  return (
    <label className="flex items-center gap-2 text-sm text-ink-2">
      Describe this picture
      <input
        type="text"
        maxLength={300}
        value={typeof alt === "string" ? alt : ""}
        onChange={(event) => editor.commands.updateAttributes("image", { alt: event.target.value })}
        className="h-9 flex-1 rounded-sm border border-ink/20 bg-paper px-2 text-sm text-ink"
      />
    </label>
  );
}

function VideoForm({ editor, close }: { editor: Editor; close: () => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState(false);

  function add() {
    const video = parseVideoLink(url);
    if (!video) {
      setError(true);
      return;
    }
    insertBlock(editor, { type: "video", attrs: video });
    close();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        autoFocus
        type="text"
        value={url}
        aria-label="YouTube or Vimeo link"
        aria-invalid={error}
        placeholder="YouTube or Vimeo link"
        onChange={(event) => setUrl(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            add();
          }
          if (event.key === "Escape") {
            event.stopPropagation();
            close();
          }
        }}
        className="h-9 flex-1 rounded-sm border border-ink/20 bg-paper px-2 text-sm text-ink"
      />
      <Button type="button" size="sm" onClick={add}>
        Add video
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={close}>
        Cancel
      </Button>
      {error ? (
        <p role="alert" className="w-full text-sm text-danger">
          That is not a YouTube or Vimeo link.
        </p>
      ) : null}
    </div>
  );
}

function TableButtons({ editor }: { editor: Editor }) {
  const actions = [
    ["Add row", () => editor.chain().focus().addRowAfter().run()],
    ["Add column", () => editor.chain().focus().addColumnAfter().run()],
    ["Delete row", () => editor.chain().focus().deleteRow().run()],
    ["Delete column", () => editor.chain().focus().deleteColumn().run()],
    ["Delete table", () => editor.chain().focus().deleteTable().run()],
  ] as const;
  return (
    <div className="flex flex-wrap gap-1">
      {actions.map(([label, run]) => (
        <Button key={label} type="button" size="sm" variant="ghost" onClick={() => run()}>
          {label}
        </Button>
      ))}
    </div>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-ink/15" />;
}

function ToolbarButton({
  label,
  icon,
  glyph,
  active,
  onClick,
}: {
  label: string;
  icon?: Parameters<typeof Icon>[0]["name"];
  glyph?: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={!!active}
      onClick={onClick}
      className={cx(
        "flex h-8 min-w-8 items-center justify-center rounded-xs px-1.5 text-sm font-medium",
        "transition-colors duration-(--dur-fast)",
        active ? "bg-paper text-ink" : "text-ink-2 hover:bg-paper hover:text-ink",
      )}
    >
      {icon ? <Icon name={icon} size="sm" decorative /> : glyph}
    </button>
  );
}
