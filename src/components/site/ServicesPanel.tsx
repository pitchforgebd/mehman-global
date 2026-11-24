import NextLink from "next/link";

import { MediaFrame } from "@/components/site/MediaFrame";

import { Icon } from "@/icons/Icon";
import type { NavItem } from "@/components/site/nav-data";

/**
 * The two-column services panel — docs/03 section 2.
 *
 * Each service gets an icon and a one-line description, so the panel tells you
 * what the service is rather than making you click to find out. The icons come
 * from the curated registry at one size and one weight.
 */
export function ServicesPanel({ items, onNavigate }: { items: NavItem[]; onNavigate: () => void }) {
  return (
    <div className="absolute top-full left-1/2 z-50 mt-1 w-[min(44rem,calc(100vw-3rem))] -translate-x-1/2 rounded-sm border border-rule bg-paper p-2 shadow-(--shadow-paper)">
      <ul className="grid gap-1 sm:grid-cols-2">
        {items.map((item, index) => (
          <li key={item.label} data-menu-item style={{ "--i": index } as React.CSSProperties}>
            <NextLink
              href={item.href ?? "/"}
              onClick={onNavigate}
              className="group/svc flex gap-3 rounded-md p-3 transition-colors duration-(--dur-fast) hover:bg-paper-2"
            >
              {item.thumb ? (
                <MediaFrame
                  brief={item.label}
                  ratio="4/3"
                  src={item.thumb}
                  alt=""
                  className="w-20 shrink-0 rounded-md"
                />
              ) : item.icon ? (
                <Icon
                  name={item.icon}
                  size="md"
                  decorative
                  className="mt-0.5 text-ink-3 transition-colors duration-(--dur-fast) group-hover/svc:text-brand"
                />
              ) : null}
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-ink">{item.label}</span>
                {item.description ? (
                  <span className="text-sm leading-snug text-ink-3">{item.description}</span>
                ) : null}
              </span>
            </NextLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
