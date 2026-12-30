"use client";

import { useEffect, useId, useState } from "react";

import { searchMediaForLink, searchPagesForLink, searchPostsForLink } from "@/actions/link-search";
import { Field, Input, Select } from "@/components/ui/Field";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import { POPUP_KINDS, type LinkValue, type PopupKind } from "@/sections/link";
import type { MediaRow } from "@/server/repositories/media";
import type { PageOption } from "@/server/repositories/pages";
import type { PostOption } from "@/server/repositories/link-search";

/**
 * One control for every `LinkValue` kind — docs/04 sections 3 and 4.
 *
 * Built once here rather than per field: the section editor's `link` field
 * type and Phase 7b's menu items both need exactly this, and a link is one
 * of six shapes with two fields (`label`, `style`) in common — building it
 * twice would be building the kind switch twice.
 *
 * Each kind keeps its own last-known field values in local state as the kind
 * changes, so flipping from "A page" to "A web address" and back does not
 * lose which page was chosen. Only the active kind's fields are sent up
 * through `onChange`.
 */
const KIND_LABELS: Record<LinkValue["kind"], string> = {
  page: "A page",
  post: "A blog post",
  url: "A web address",
  anchor: "A spot on this page",
  popup: "A popup form",
  file: "A file",
};

const POPUP_LABELS: Record<PopupKind, string> = {
  "job-order": "Submit a job demand",
  cv: "Submit a CV",
  consultation: "Book a consultation",
};

function emptyFor(kind: LinkValue["kind"], label: string, style: LinkValue["style"]): LinkValue {
  switch (kind) {
    case "page":
      return { kind, pageId: "", label, style };
    case "post":
      return { kind, postId: "", label, style };
    case "url":
      return { kind, href: "", newTab: false, label, style };
    case "anchor":
      return { kind, anchor: "", label, style };
    case "popup":
      return { kind, popup: POPUP_KINDS[0], label, style };
    case "file":
      return { kind, mediaId: "", label, style };
  }
}

export function LinkValuePicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: LinkValue;
  onChange: (next: LinkValue) => void;
}) {
  const baseId = useId();

  return (
    <div className="flex flex-col gap-4 rounded-md border border-rule p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${id}-kind`} label="Links to">
          {(props) => (
            <Select
              {...props}
              value={value.kind}
              onChange={(event) =>
                onChange(
                  emptyFor(event.target.value as LinkValue["kind"], value.label, value.style),
                )
              }
            >
              {Object.entries(KIND_LABELS).map(([kind, label]) => (
                <option key={kind} value={kind}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id={`${id}-style`} label="Looks like">
          {(props) => (
            <Select
              {...props}
              value={value.style}
              onChange={(event) =>
                onChange({ ...value, style: event.target.value as LinkValue["style"] })
              }
            >
              <option value="primary">A filled button</option>
              <option value="secondary">An outlined button</option>
              <option value="link">A plain text link</option>
            </Select>
          )}
        </Field>
      </div>

      <Field id={`${id}-label`} label="Button text" required>
        {(props) => (
          <Input
            {...props}
            value={value.label}
            maxLength={60}
            onChange={(event) => onChange({ ...value, label: event.target.value })}
          />
        )}
      </Field>

      {value.kind === "page" ? (
        <ReferenceField
          idBase={`${baseId}-page`}
          kind="page"
          chosenId={value.pageId}
          search={searchPagesForLink}
          labelFor={(option: PageOption) => `${option.title} (/${option.slug || ""})`}
          onPick={(optionId) => onChange({ ...value, pageId: optionId })}
        />
      ) : null}

      {value.kind === "post" ? (
        <ReferenceField
          idBase={`${baseId}-post`}
          kind="post"
          chosenId={value.postId}
          search={searchPostsForLink}
          labelFor={(option: PostOption) => `${option.title} (/blog/${option.slug})`}
          onPick={(optionId) => onChange({ ...value, postId: optionId })}
        />
      ) : null}

      {value.kind === "file" ? (
        <ReferenceField
          idBase={`${baseId}-file`}
          kind="file"
          chosenId={value.mediaId}
          search={searchMediaForLink}
          labelFor={(option: MediaRow) => option.originalName}
          onPick={(optionId) => onChange({ ...value, mediaId: optionId })}
        />
      ) : null}

      {value.kind === "url" ? (
        <div className="flex flex-col gap-4">
          <Field
            id={`${id}-href`}
            label="Address"
            required
            help="A page on this site such as /contact-us, or an https://, mailto: or tel: address"
          >
            {(props) => (
              <Input
                {...props}
                type="text"
                value={value.href}
                onChange={(event) => onChange({ ...value, href: event.target.value })}
                placeholder="https://"
              />
            )}
          </Field>
          <label className="flex items-center gap-2 text-sm text-ink-2">
            <input
              type="checkbox"
              checked={value.newTab}
              onChange={(event) => onChange({ ...value, newTab: event.target.checked })}
              className="size-4 rounded-xs border border-ink/25 accent-brand"
            />
            Open in a new tab
          </label>
        </div>
      ) : null}

      {value.kind === "anchor" ? (
        <Field
          id={`${id}-anchor`}
          label="Anchor"
          required
          help="The id of a 'Jump links' section on this page, without the #"
        >
          {(props) => (
            <Input
              {...props}
              value={value.anchor}
              onChange={(event) => onChange({ ...value, anchor: event.target.value })}
            />
          )}
        </Field>
      ) : null}

      {value.kind === "popup" ? (
        <Field id={`${id}-popup`} label="Popup">
          {(props) => (
            <Select
              {...props}
              value={value.popup}
              onChange={(event) => onChange({ ...value, popup: event.target.value as PopupKind })}
            >
              {POPUP_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {POPUP_LABELS[kind]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      ) : null}
    </div>
  );
}

/**
 * The search box shared by the `page`, `post` and `file` kinds.
 *
 * Debounced by 250ms in the browser — a per-keystroke action call would spend
 * a database query on every letter typed, and 250ms is short enough that it
 * still reads as instant. Not the server-side timer CLAUDE.md non-negotiable
 * 3 forbids: that rule is about the Node process, and this one is cleared on
 * every render and never outlives the component.
 */
function ReferenceField<Option extends { id: string }>({
  idBase,
  kind,
  chosenId,
  search,
  labelFor,
  onPick,
}: {
  idBase: string;
  kind: "page" | "post" | "file";
  chosenId: string;
  search: (input: {
    q?: string | undefined;
  }) => Promise<{ ok: boolean; data?: Option[] | undefined }>;
  labelFor: (option: Option) => string;
  onPick: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Option[]>([]);
  const [chosenLabel, setChosenLabel] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handle = setTimeout(() => {
      void search({ q: q.trim() || undefined }).then((result) => {
        if (result.ok && result.data) setResults(result.data);
      });
    }, 250);
    return () => clearTimeout(handle);
  }, [q, search]);

  // The chosen option's label comes from the click that picked it
  // (`setChosenLabel` below); this is only the fallback for a value that
  // arrived already set — editing a section that already links somewhere —
  // read off whatever page of results happens to contain it. Derived at
  // render rather than copied into state with an effect: there is nothing
  // to synchronise, only a value to compute.
  const matched = chosenId ? results.find((option) => option.id === chosenId) : undefined;
  const displayLabel = chosenLabel ?? (matched ? labelFor(matched) : null);

  const noun = kind === "page" ? "page" : kind === "post" ? "post" : "file";

  return (
    <div className="relative flex flex-col gap-2">
      <Field id={idBase} label={`Choose a ${noun}`} required>
        {(props) => (
          <Input
            {...props}
            value={open ? q : (displayLabel ?? q)}
            placeholder={`Search ${noun}s by name…`}
            onFocus={() => {
              setOpen(true);
              setQ("");
            }}
            onChange={(event) => setQ(event.target.value)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
        )}
      </Field>

      {chosenId && !open ? (
        <p className="text-xs text-ink-3">
          {displayLabel ?? `Chosen (id: ${chosenId})`} — type to search for a different {noun}.
        </p>
      ) : null}

      {open && results.length > 0 ? (
        <ul className="absolute top-full z-10 mt-1 w-full rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)">
          {results.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(option.id);
                  setChosenLabel(labelFor(option));
                  setOpen(false);
                }}
                className={cx(
                  "flex w-full items-center gap-2 rounded-sm px-3 py-2 text-start text-sm text-ink-2",
                  "transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink",
                  option.id === chosenId && "bg-paper-2 text-ink",
                )}
              >
                {option.id === chosenId ? <Icon name="check" size="sm" decorative /> : null}
                {labelFor(option)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
