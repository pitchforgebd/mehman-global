import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * Native <details>/<summary> — D-022.
 *
 * Zero JavaScript, and the answers are present in the HTML, which is what
 * docs/08 section A1 requires and what makes the FAQPage JSON-LD in Phase 2
 * truthful. Keyboard support and the open/closed state come from the browser.
 *
 * `name` makes a group behave as an exclusive accordion natively.
 */
export function Accordion({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string | undefined;
}) {
  return (
    <div className={cx("divide-y divide-rule border-y border-rule", className)}>{children}</div>
  );
}

export function AccordionItem({
  question,
  children,
  name,
  defaultOpen = false,
  className,
}: {
  question: string;
  children: React.ReactNode;
  /** Shared across a group to make opening one close the others. */
  name?: string;
  defaultOpen?: boolean;
  className?: string | undefined;
}) {
  return (
    <details
      {...(name ? { name } : {})}
      {...(defaultOpen ? { open: true } : {})}
      className={cx("group/acc", className)}
    >
      <summary
        className={cx(
          "flex w-full cursor-pointer list-none items-start justify-between gap-4 py-5",
          "text-h3 text-ink transition-colors duration-(--dur-fast) hover:text-brand",
          "[&::-webkit-details-marker]:hidden",
        )}
      >
        <span className="text-balance">{question}</span>
        <Icon
          name="caretDown"
          size="md"
          decorative
          className="mt-1 text-ink-3 transition-transform duration-(--dur-fast) ease-(--ease-out-soft) group-open/acc:rotate-180"
        />
      </summary>
      <div className="measure pb-5 text-ink-2">{children}</div>
    </details>
  );
}
