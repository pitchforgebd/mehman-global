"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";

import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import { isCurrent, type NavGroup } from "@/components/admin/nav";

/**
 * The sidebar's links — docs/06 sections 1 and 4, docs/09 section 10.
 *
 * A client component for one reason: it needs `usePathname` to mark the
 * current item. The groups arrive already filtered by permission from the
 * server, so nothing a user may not open is ever sent to their browser —
 * which is a smaller page as well as one less thing to leak.
 *
 * Dense by design. 36px rows against the 48px of a form field: a sidebar is
 * read at a glance and scrolled past, and docs/09 section 10 asks for a
 * precise tool rather than a template dashboard. The sidebar is the deep-green
 * band (`data-theme="inverse"` on its `<aside>`); the current item is white on a
 * lifted green with a light-green marker, because the light green alone measures
 * 3.84:1 on that lifted fill and text needs 4.5:1.
 */
export function AdminNav({ groups }: { groups: readonly NavGroup[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin sections" className="flex flex-col gap-6">
      {groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-2">
          {/* Closer to its own items than to the group above — the spacing is
              what makes a list read as sections rather than as one column. */}
          <p className="px-3 text-label text-paper/70">{group.label}</p>

          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const current = isCurrent(item, pathname);
              return (
                <li key={item.href}>
                  <NextLink
                    href={item.href}
                    // `aria-current="page"` and not only a colour: the current
                    // item has to be announced, not merely seen (docs/09 §9).
                    {...(current ? { "aria-current": "page" as const } : {})}
                    className={cx(
                      "flex h-9 items-center gap-3 rounded-sm px-3 text-sm transition-colors duration-(--dur-fast)",
                      current
                        ? "bg-paper/10 font-medium text-paper shadow-[inset_3px_0_0_var(--color-brand-on-band)]"
                        : "text-paper/80 hover:bg-paper/10 hover:text-paper",
                    )}
                  >
                    <Icon
                      name={item.icon}
                      size="sm"
                      decorative
                      className={current ? "text-brand-on-band" : "text-paper/70"}
                    />
                    {item.label}
                  </NextLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
