import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/** Points with a round tick: green on light, yellow on petrol. */
export function Ticks({ items, className }: { items: readonly string[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <ul className={cx("grid gap-[0.8125rem]", className)}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-[0.8125rem] font-[550]">
          <span className="grid size-[1.5625rem] shrink-0 place-items-center rounded-full bg-brand text-brand-ink [[data-theme='inverse']_&]:bg-sun [[data-theme='inverse']_&]:text-ink">
            <Icon name="check" size="sm" decorative />
          </span>
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}
