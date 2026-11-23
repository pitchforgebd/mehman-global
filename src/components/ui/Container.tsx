import { cx } from "@/lib/cx";

/** docs/09 section 3 — max 1280, gutters 24 (16 on mobile). */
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
    <Tag className={cx("mx-auto w-full max-w-(--container-site) px-4 md:px-6", className)}>
      {children}
    </Tag>
  );
}
