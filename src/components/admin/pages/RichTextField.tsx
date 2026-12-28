"use client";

import { useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import {
  ArrowUUpLeft,
  ArrowUUpRight,
  Eraser,
  Image as ImageIcon,
  LinkSimple,
  ListBullets,
  ListNumbers,
  Minus,
  PlayCircle,
  Quotes,
  Table,
  TextAlignCenter,
  TextAlignLeft,
  TextAlignRight,
  TextB,
  TextItalic,
  TextUnderline,
  type Icon as ToolbarIcon,
} from "@phosphor-icons/react";

import { uploadMediaFile, acceptFor } from "@/components/admin/media/uploadMediaFile";
import { richMediaExtensions } from "@/components/admin/pages/rich-media";
import { richStyleExtensions } from "@/components/admin/pages/rich-style";
import { Button } from "@/components/ui/Button";
import { cx } from "@/lib/cx";
import { TEXT_COLORS, textColorOf, type TextAlign } from "@/lib/rich-style";
import { sanitizeUrl } from "@/lib/url";
import { parseVideoLink } from "@/lib/video-link";

/**
 * The one Tiptap editor every `richtext` field uses — docs/04 sections 4 and
 * 6.
 *
 * The toolbar offers exactly what `src/components/site/RichText.tsx` reads.
 * Nothing more, because content this editor can create and that renderer
 * silently drops is a worse experience than a smaller toolbar — `code`,
 * `codeBlock` and `strike` are turned off on `StarterKit` itself so there is no
 * button to wire up for them in the first place.
 *
 * `media` adds underline, colour, alignment, pictures, videos and tables, for
 * the long descriptions (D-169, D-170). Page sections and blog posts keep the
 * smaller set.
 *
 * The icons come straight from Phosphor: the registry is the list an editor
 * picks a card's icon from, and a toolbar's icons have no place in it.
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
  label = "Text",
  value,
  onChange,
  media,
}: {
  id: string;
  /** What a screen reader calls the box; a `<label>` cannot name it. */
  label?: string;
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
        // Offered with `media` only: a page section's text has its own styles.
        ...(media ? {} : { underline: false as const }),
      }),
      ...(media ? [...richMediaExtensions, ...richStyleExtensions] : []),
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
        "aria-label": label,
        class: cx(
          "min-h-32 rounded-b-sm border border-t-0 border-ink/20 bg-paper px-3 py-3",
          "text-base text-ink focus:outline-none",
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

const BLOCK_STYLES = [
  { value: "0", label: "Normal text" },
  { value: "2", label: "Heading" },
  { value: "3", label: "Subheading" },
  { value: "4", label: "Small heading" },
] as const;

const BLOCK_LEVELS = [2, 3, 4] as const;

const COLOR_OPTIONS = [
  { value: "", label: "Normal colour" },
  ...Object.entries(TEXT_COLORS).map(([value, { label }]) => ({ value, label })),
];

const ALIGNMENTS: readonly { label: string; icon: ToolbarIcon; align: TextAlign | null }[] = [
  { label: "Align left", icon: TextAlignLeft, align: null },
  { label: "Align centre", icon: TextAlignCenter, align: "center" },
  { label: "Align right", icon: TextAlignRight, align: "right" },
];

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
    <div
      className={cx(
        "flex flex-col gap-2 rounded-t-sm border border-ink/20 bg-paper-2 p-2",
        // Stays in view over a long text; the offsets are the dialog's padding.
        media && "z-10 sm:sticky sm:-top-5 md:-top-6",
      )}
    >
      <div className="flex flex-wrap items-center gap-1">
        <ToolbarSelect
          label="Text style"
          value={String(BLOCK_LEVELS.find((level) => editor.isActive("heading", { level })) ?? 0)}
          options={BLOCK_STYLES}
          onChange={(value) => {
            const level = BLOCK_LEVELS.find((known) => String(known) === value);
            const chain = editor.chain().focus();
            if (level) chain.setHeading({ level }).run();
            else chain.setParagraph().run();
          }}
        />
        <Divider />
        <ToolbarButton
          label="Bold"
          icon={TextB}
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        {media ? (
          <ToolbarButton
            label="Underline"
            icon={TextUnderline}
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          />
        ) : null}
        <ToolbarButton
          label="Italic"
          icon={TextItalic}
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        {media ? (
          <ToolbarSelect
            label="Text colour"
            value={textColorOf(editor.getAttributes("color")["name"]) ?? ""}
            options={COLOR_OPTIONS}
            onChange={(name) => {
              const chain = editor.chain().focus();
              if (name) chain.setMark("color", { name }).run();
              else chain.unsetMark("color").run();
            }}
          />
        ) : null}
        <ToolbarButton
          label="Clear formatting"
          icon={Eraser}
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
        />
        <Divider />
        <ToolbarButton
          label="Bullet list"
          icon={ListBullets}
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <ToolbarButton
          label="Numbered list"
          icon={ListNumbers}
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
        {media
          ? ALIGNMENTS.map(({ label, icon, align }) => (
              <ToolbarButton
                key={label}
                label={label}
                icon={icon}
                active={align ? editor.isActive({ align }) : false}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("paragraph", { align })
                    .updateAttributes("heading", { align })
                    .run()
                }
              />
            ))
          : null}
        <Divider />
        <ToolbarButton
          label="Link"
          icon={LinkSimple}
          active={editor.isActive("link") || linkOpen}
          onClick={openLink}
        />
        {media ? (
          <>
            {media.canUpload ? <PictureButton editor={editor} /> : null}
            <ToolbarButton
              label="Video"
              icon={PlayCircle}
              active={videoOpen}
              onClick={() => setVideoOpen(true)}
            />
            <ToolbarButton
              label="Table"
              icon={Table}
              active={editor.isActive("table")}
              onClick={() =>
                editor.chain().focus().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()
              }
            />
          </>
        ) : null}
        <ToolbarButton
          label="Quote"
          icon={Quotes}
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        />
        <ToolbarButton
          label="Horizontal rule"
          icon={Minus}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        />
        <Divider />
        <ToolbarButton
          label="Undo"
          icon={ArrowUUpLeft}
          disabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
        />
        <ToolbarButton
          label="Redo"
          icon={ArrowUUpRight}
          disabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
        />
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
        icon={ImageIcon}
        disabled={busy}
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
  icon: Glyph,
  active,
  disabled = false,
  onClick,
}: {
  label: string;
  icon: ToolbarIcon;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      aria-pressed={!!active}
      onClick={onClick}
      className={cx(
        "flex h-8 min-w-8 items-center justify-center rounded-xs px-1.5 text-sm font-medium",
        "transition-colors duration-(--dur-fast) disabled:opacity-40",
        active ? "bg-paper text-ink" : "text-ink-2 hover:bg-paper hover:text-ink",
      )}
    >
      <Glyph size={18} aria-hidden="true" />
    </button>
  );
}

function ToolbarSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { readonly value: string; readonly label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <select
      aria-label={label}
      title={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-8 rounded-xs border border-ink/20 bg-paper px-2 text-sm text-ink"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
