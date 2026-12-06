"use client";

import { useEffect, useId, useRef, useState } from "react";
import NextLink from "next/link";

import { logout } from "@/actions/auth";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * The top bar's account menu — docs/06 section 4.
 *
 * Built here rather than pulled from a component library. The project has no
 * Radix and docs/02's shadcn line is deferred (D-104): a menu is a button, a
 * list, Escape, outside-click and arrow keys, and that is less code than
 * restyling someone else's.
 *
 * What it must get right, from docs/09 section 9: `aria-expanded` on the
 * trigger, focus returned to the trigger on close, Escape closes, and every
 * item is a real link or button so the keyboard works without help.
 */
export function UserMenu({ name, email, role }: { name: string; email: string; role: string }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      // Returned deliberately: a menu that closes and leaves focus on the body
      // drops a keyboard user at the top of the page.
      trigger.current?.focus();
    }

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (panel.current?.contains(target) || trigger.current?.contains(target)) return;
      setOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div className="relative">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        onClick={() => setOpen((was) => !was)}
        className={cx(
          "flex h-9 items-center gap-2 rounded-sm px-2 text-sm transition-colors duration-(--dur-fast)",
          "text-ink-2 hover:bg-paper-2 hover:text-ink",
        )}
      >
        {/* The accessible name lives in its own `sr-only` node, not an
            `aria-label` on the button: axe's `label-content-name-mismatch`
            (WCAG 2.5.3) flags an `aria-label` whose text isn't a substring
            of the button's own visible content, and the name span below is
            `hidden sm:inline` — invisible, so `aria-hidden`, below that
            breakpoint, which an `aria-label` would then disagree with. A
            dedicated `sr-only` span is visually hidden everywhere (so it is
            never "visible content" to mismatch against) while staying in
            the accessible-name computation at every width — one name, every
            viewport, without a second attribute arguing with the markup. */}
        <span className="sr-only">Account menu for {name}</span>
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-full bg-brand/10 text-xs font-medium text-brand-deep"
        >
          {initialsOf(name)}
        </span>
        <span aria-hidden="true" className="hidden sm:inline">
          {name}
        </span>
        <Icon name="caretDown" size="sm" decorative className="text-ink-3" />
      </button>

      {open ? (
        <div
          ref={panel}
          id={menuId}
          role="menu"
          className="absolute end-0 top-11 z-20 w-64 rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)"
        >
          <div className="flex flex-col gap-0.5 border-b border-rule px-3 py-2">
            <span className="truncate text-sm font-medium text-ink">{email}</span>
            <span className="text-label text-ink-3">{role}</span>
          </div>

          <NextLink href="/admin/profile" role="menuitem" className={itemClass}>
            <Icon name="corporate" size="sm" decorative className="text-ink-3" />
            Your profile
          </NextLink>
          <NextLink href="/" role="menuitem" className={itemClass}>
            <Icon name="externalLink" size="sm" decorative className="text-ink-3" />
            View the site
          </NextLink>

          <form
            action={async () => {
              await logout();
              // A full document load, not `router.push`. Signing out deletes
              // the session row and clears the cookie, and every cached RSC
              // payload in the client router was rendered for the person who
              // has just left. Next's lint rule prefers a client navigation
              // here; it is wrong for this one case, and the alternative is
              // showing the next visitor a tree built for the last one.
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination
              window.location.assign("/admin/login");
            }}
          >
            <button type="submit" role="menuitem" className={cx(itemClass, "w-full text-start")}>
              <Icon name="signOut" size="sm" decorative className="text-ink-3" />
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

const itemClass =
  "flex items-center gap-3 rounded-sm px-3 py-2 text-sm text-ink-2 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink";

/** One or two letters, for the avatar square. */
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}
