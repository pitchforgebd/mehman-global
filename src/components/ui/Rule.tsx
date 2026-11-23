import { cx } from "@/lib/cx";

/**
 * A hairline. The system uses rules and grids instead of drop shadows and
 * floating cards (docs/09 section 1), so this is load-bearing, not decoration.
 */
export function Rule({
  className,
  orientation = "horizontal",
  dashed = false,
}: {
  className?: string;
  orientation?: "horizontal" | "vertical";
  dashed?: boolean;
}) {
  return (
    <span
      role="presentation"
      className={cx(
        "block shrink-0 border-rule",
        orientation === "horizontal" ? "h-px w-full border-t" : "h-full w-px border-l",
        dashed && "border-dashed",
        className,
      )}
    />
  );
}
