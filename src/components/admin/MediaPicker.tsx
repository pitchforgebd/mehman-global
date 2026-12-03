"use client";

import { useEffect, useState } from "react";

import { getMediaByIdAction } from "@/actions/page-publish";
import { searchMediaForLink } from "@/actions/link-search";
import { Field, Input } from "@/components/ui/Field";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import type { MediaRow } from "@/server/repositories/media";

/**
 * Search the media library and pick one file — Phase 7b.
 *
 * The third copy of this exact shape (`LinkValuePicker`'s private
 * `ReferenceField`, `SeoTab`'s private `OgImagePicker` were the first two),
 * which is the signal to build it once rather than write a fourth copy for a
 * post's cover image. `getMediaByIdAction` is Phase 7a's, kept where it is
 * rather than moved, since relocating a working, committed action for a
 * cosmetic reason is a risk this extraction does not need to take.
 */
export function MediaPicker({
  id,
  label,
  help,
  value,
  onChange,
  canEdit = true,
}: {
  id: string;
  label: string;
  help?: string;
  value: string | null;
  onChange: (id: string | null) => void;
  canEdit?: boolean;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<MediaRow[]>([]);
  const [chosen, setChosen] = useState<MediaRow | null>(null);

  // The field starts with only an id; this looks up its name once so the
  // input shows something better than "Chosen (id: …)" from the first paint.
  // `value` only ever becomes null through the "Clear" button below, which
  // sets `chosen` to null itself in the same click — so there is nothing for
  // this effect to do when it is already empty.
  useEffect(() => {
    if (!value) return;
    let active = true;
    void getMediaByIdAction({ id: value }).then((result) => {
      if (active && result.ok && result.data) setChosen(result.data);
    });
    return () => {
      active = false;
    };
  }, [value]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void searchMediaForLink({ q: q.trim() || undefined }).then((result) => {
        if (result.ok && result.data) setResults(result.data);
      });
    }, 250);
    return () => clearTimeout(handle);
  }, [q]);

  return (
    <div className="relative flex flex-col gap-2">
      <Field id={id} label={label} {...(help ? { help } : {})}>
        {(props) => (
          <Input
            {...props}
            value={open ? q : (chosen?.originalName ?? q)}
            placeholder="Search media by name…"
            disabled={!canEdit}
            onFocus={() => {
              setOpen(true);
              setQ("");
            }}
            onChange={(event) => setQ(event.target.value)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
        )}
      </Field>

      {value && !open ? (
        <div className="flex items-center gap-3">
          <p className="text-xs text-ink-3">
            {chosen ? chosen.originalName : `Chosen (id: ${value})`} — type to search for a
            different file.
          </p>
          {canEdit ? (
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setChosen(null);
              }}
              className="shrink-0 text-xs text-brand underline underline-offset-2 hover:no-underline"
            >
              Clear
            </button>
          ) : null}
        </div>
      ) : null}

      {open && results.length > 0 ? (
        <ul className="absolute top-full z-10 mt-1 w-full rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)">
          {results.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(option.id);
                  setChosen(option);
                  setOpen(false);
                }}
                className={cx(
                  "flex w-full items-center gap-2 rounded-sm px-3 py-2 text-start text-sm text-ink-2",
                  "transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink",
                  option.id === value && "bg-paper-2 text-ink",
                )}
              >
                {option.id === value ? <Icon name="check" size="sm" decorative /> : null}
                {option.originalName}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
