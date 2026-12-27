import { cx } from "@/lib/cx";

/** docs/09 section 3 — max 1240, gutters 5vw and never under 20px. */
export function Container({
  children,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section" | "header" | "footer" | "nav" | "main";
}) {
  return (
    <Tag
      className={cx(
        "mx-auto w-[calc(100%-2*max(5vw,1.25rem))] max-w-(--container-site)",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
