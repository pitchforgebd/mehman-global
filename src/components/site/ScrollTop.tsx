import { Icon } from "@/icons/Icon";

/**
 * Back to the top — the round button both reference captures carry in the
 * bottom-right corner (D-078).
 *
 * A real anchor, not a button with a scroll handler: it works with no
 * JavaScript, it is reachable by keyboard like any link, and the smooth scroll
 * comes from `scroll-behavior` in `globals.css`, which already turns itself
 * off under reduced motion. A server component — none of it ships as JS.
 *
 * It sits above the mobile sticky bar rather than under it, which is the only
 * reason its offset is not the same at every width.
 */
export function ScrollTop() {
  return (
    <a
      href="#main"
      className="fixed right-4 bottom-24 z-30 flex size-11 items-center justify-center rounded-full border border-rule bg-paper/95 text-ink-2 shadow-(--shadow-card) backdrop-blur-[2px] transition-colors duration-(--dur-fast) hover:border-brand hover:text-brand-deep md:right-6 lg:bottom-6"
    >
      <Icon name="caretUp" size="md" label="Back to the top" />
    </a>
  );
}
