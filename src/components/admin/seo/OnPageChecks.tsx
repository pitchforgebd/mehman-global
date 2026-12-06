import { DataLabel } from "@/components/ui/DataLabel";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import type { CheckItem, CheckStatus } from "@/components/admin/seo/seoChecks";

/**
 * The SEO tab's live checks panel — docs/08 section B1. Pure presentation
 * over `seoChecks.ts`'s pure scoring, shared by both `pages/SeoTab.tsx` and
 * `posts/SeoTab.tsx` the way `MediaPicker` is shared rather than copied: the
 * list markup and the pass/warn/fail styling are identical either way, so
 * there is nothing a second copy would let one form do that this one cannot.
 */
const TONE: Record<CheckStatus, { icon: "checkCircle" | "warning"; className: string }> = {
  pass: { icon: "checkCircle", className: "text-success" },
  warn: { icon: "warning", className: "text-warning" },
  fail: { icon: "warning", className: "text-danger" },
};

export function OnPageChecks({ items }: { items: readonly CheckItem[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-md border border-rule p-4">
      <DataLabel>On-page checks</DataLabel>
      <ul className="flex flex-col gap-2.5">
        {items.map((item) => {
          const tone = TONE[item.status];
          return (
            <li key={item.id} className="flex items-start gap-2 text-sm">
              <Icon
                name={tone.icon}
                size="sm"
                decorative
                className={cx("mt-0.5 shrink-0", tone.className)}
              />
              <span className="text-ink-2">
                <span className="font-medium text-ink">{item.label}: </span>
                {item.detail}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
