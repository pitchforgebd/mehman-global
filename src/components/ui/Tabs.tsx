"use client";

import { useId, useRef, useState } from "react";

import { cx } from "@/lib/cx";

export type TabItem = { id: string; label: string; content: React.ReactNode };

/**
 * Hand-rolled tabs with a roving tabindex — D-022.
 *
 * Follows the APG pattern: arrow keys move between tabs, Home/End jump to the
 * ends, and only the selected tab is in the Tab order.
 */
export function Tabs({
  items,
  className,
  label,
}: {
  items: TabItem[];
  className?: string | undefined;
  label: string;
}) {
  const base = useId();
  const [active, setActive] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function focusTab(index: number) {
    const next = (index + items.length) % items.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const keys: Record<string, number> = {
      ArrowRight: active + 1,
      ArrowLeft: active - 1,
      Home: 0,
      End: items.length - 1,
    };
    const target = keys[event.key];
    if (target === undefined) return;
    event.preventDefault();
    focusTab(target);
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="flex gap-1 border-b border-rule"
      >
        {items.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${item.id}`}
            aria-selected={index === active}
            aria-controls={`${base}-panel-${item.id}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            className={cx(
              "-mb-px border-b-2 px-4 py-3 text-sm font-medium",
              "transition-colors duration-(--dur-fast)",
              index === active
                ? "border-brand text-ink"
                : "border-transparent text-ink-3 hover:text-ink",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {items.map((item, index) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${base}-panel-${item.id}`}
          aria-labelledby={`${base}-tab-${item.id}`}
          hidden={index !== active}
          tabIndex={0}
          className="py-6"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
