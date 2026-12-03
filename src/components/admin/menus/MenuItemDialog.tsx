"use client";

import { useId, useState } from "react";

import { LinkValuePicker } from "@/components/admin/LinkValuePicker";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select } from "@/components/ui/Field";
import { Dialog } from "@/components/ui/Dialog";
import { iconNames } from "@/icons/registry";
import type { Result } from "@/lib/result";
import type { LinkValue } from "@/sections/link";
import type { MenuLink } from "@/server/repositories/menus";

export type MenuItemFormValues = {
  readonly label: string;
  readonly link: MenuLink;
  readonly description: string | null;
  readonly icon: string | null;
  readonly isVisible: boolean;
};

export type MenuItemDialogInitial = {
  readonly label: string;
  readonly link: MenuLink;
  readonly description: string | null;
  readonly icon: string | null;
  readonly isVisible: boolean;
};

function defaultLink(label: string): LinkValue {
  return { kind: "page", pageId: "", label, style: "primary" };
}

/** Whether the picked `LinkValue` is missing the one thing it needs to resolve — checked client-side so a half-filled link is caught before the round trip. */
function linkIncomplete(link: LinkValue): boolean {
  switch (link.kind) {
    case "page":
      return !link.pageId;
    case "post":
      return !link.postId;
    case "file":
      return !link.mediaId;
    case "url":
      return !link.href.trim();
    case "anchor":
      return !link.anchor.trim();
    case "popup":
      return false;
  }
}

/**
 * Add or edit a menu item — docs/06 §3's field list: "label + LinkValue +
 * optional icon + description", one dialog for both.
 *
 * `{ kind: "none" }` — a parent that only opens a panel — is a checkbox above
 * `LinkValuePicker`, not a 7th kind inside it. `LinkValuePicker` is shared
 * with the section editor and already covers the six real kinds; "no link at
 * all" is a menu-only concept, so it stays outside the shared component
 * rather than teaching it a case nothing else needs.
 *
 * `LinkValue.label` ("Button text" in the picker) is part of every `LinkValue`
 * but, for a menu item, never read: `nav-data.ts`'s own `toNavItem` takes the
 * item's *own* `label` for display and only the resolved `href`/`popup` off
 * the link. It still has to be non-empty to pass `linkValueSchema`, so this
 * quietly fills it from the item's label on save rather than asking for the
 * same word twice.
 */
export function MenuItemDialog({
  title,
  initial,
  onSubmit,
  onSaved,
  onClose,
}: {
  title: string;
  initial: MenuItemDialogInitial | null;
  onSubmit: (values: MenuItemFormValues) => Promise<Result<unknown>>;
  onSaved: () => void;
  onClose: () => void;
}) {
  const id = useId();
  const [label, setLabel] = useState(initial?.label ?? "");
  const [noLink, setNoLink] = useState(initial ? initial.link.kind === "none" : false);
  const [link, setLink] = useState<LinkValue>(
    initial && initial.link.kind !== "none" ? initial.link : defaultLink(initial?.label ?? ""),
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "");
  const [isVisible, setIsVisible] = useState(initial?.isVisible ?? true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setError(null);

    if (!label.trim()) {
      setError("Give the item a label.");
      return;
    }
    if (!noLink && linkIncomplete(link)) {
      setError('Choose a destination, or tick "Opens a panel, does not link anywhere" below.');
      return;
    }

    const finalLink: MenuLink = noLink
      ? { kind: "none" }
      : { ...link, label: link.label.trim() || label.trim() };

    setPending(true);
    const result = await onSubmit({
      label: label.trim(),
      link: finalLink,
      description: description.trim() || null,
      icon: icon || null,
      isVisible,
    });
    setPending(false);

    if (result.ok) onSaved();
    else setError(result.error);
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <div className="flex items-center gap-3">
          <Button type="button" onClick={() => void handleSave()} disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {error ? (
          <p
            role="alert"
            className="rounded-sm border-l-2 border-danger bg-paper-2 px-4 py-3 text-sm text-ink"
          >
            {error}
          </p>
        ) : null}

        <Field id={`${id}-label`} label="Label" required help="Shown in the menu.">
          {(props) => (
            <Input
              {...props}
              value={label}
              maxLength={80}
              onChange={(event) => setLabel(event.target.value)}
            />
          )}
        </Field>

        <label className="flex items-start gap-3 rounded-md border border-rule p-4 text-sm text-ink-2">
          <input
            type="checkbox"
            checked={noLink}
            onChange={(event) => setNoLink(event.target.checked)}
            className="mt-0.5 size-5 shrink-0 rounded-xs border border-ink/25 accent-brand"
          />
          <span>
            <span className="font-medium text-ink">Opens a panel, does not link anywhere</span>
            <br />
            For a top-level item that only reveals its children, with nothing to navigate to itself.
          </span>
        </label>

        {!noLink ? <LinkValuePicker id={`${id}-link`} value={link} onChange={setLink} /> : null}

        <Field
          id={`${id}-description`}
          label="Description"
          help="Optional — shown under the label in a panel."
        >
          {(props) => (
            <Input
              {...props}
              value={description}
              maxLength={140}
              onChange={(event) => setDescription(event.target.value)}
            />
          )}
        </Field>

        <Field id={`${id}-icon`} label="Icon" help="Optional.">
          {(props) => (
            <Select {...props} value={icon} onChange={(event) => setIcon(event.target.value)}>
              <option value="">No icon</option>
              {iconNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Checkbox
          id={`${id}-visible`}
          label="Visible on the public site"
          checked={isVisible}
          onChange={(event) => setIsVisible(event.target.checked)}
        />
      </div>
    </Dialog>
  );
}
