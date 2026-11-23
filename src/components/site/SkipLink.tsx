/** docs/09 section 9 — first focusable element on every page. */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only rounded-sm bg-brand px-4 py-2 text-sm font-medium text-brand-ink focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
    >
      Skip to main content
    </a>
  );
}
