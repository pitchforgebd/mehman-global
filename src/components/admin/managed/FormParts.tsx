"use client";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/icons/Icon";
import type { IconName } from "@/icons/registry";
import { thumbSrc } from "@/lib/media-url";
import type { FieldErrors } from "@/lib/result";

/** Pieces the dashboard-content forms share. */

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-sm border-l-2 border-danger bg-paper-2 px-4 py-3 text-sm text-ink"
    >
      {message}
    </p>
  );
}

export function firstError(errors: FieldErrors | undefined, name: string): string | undefined {
  // A field with parts reports them by path: `buttons.0.href` belongs to `buttons`.
  const nested = Object.keys(errors ?? {}).find((key) => key.startsWith(`${name}.`));
  return errors?.[name]?.[0] ?? (nested ? errors?.[nested]?.[0] : undefined);
}

export function FormButtons({
  pending,
  submitLabel,
  onCancel,
}: {
  pending: boolean;
  submitLabel: string;
  onCancel?: (() => void) | undefined;
}) {
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </Button>
      {onCancel ? (
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      ) : null}
    </div>
  );
}

/**
 * A small stored-image tile for list rows; an icon box when there is none.
 *
 * Only ever a file from this site's own media library. The admin's CSP allows
 * no third-party images, so a YouTube thumbnail is deliberately not previewed
 * here — a video without a poster shows the play icon instead.
 */
export function Thumb({
  src,
  alt = "",
  icon = "media",
}: {
  src: string | null;
  alt?: string;
  icon?: IconName;
}) {
  if (!src) {
    return (
      <span className="flex size-14 shrink-0 items-center justify-center rounded-xs bg-paper-2 text-ink-3">
        <Icon name={icon} size="md" decorative />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small stored variant in an admin list
    <img
      src={thumbSrc(src)}
      alt={alt}
      loading="lazy"
      className="size-14 shrink-0 rounded-xs bg-paper-2 object-contain"
    />
  );
}

export function HiddenPill() {
  return (
    <span className="shrink-0 rounded-sm border border-rule bg-paper-2 px-2 py-0.5 text-xs text-ink-2">
      Hidden on the site
    </span>
  );
}
