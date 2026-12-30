import { cx } from "@/lib/cx";

/**
 * Rows of logos running without end, each the other way from the one above —
 * docs/12 section 3 requires CSS keyframes, not JS.
 *
 * A server component: there is no state and no event handler, so none of this
 * ships as JavaScript. Pointing at either row, or tabbing into one, stops them
 * all. The global reduced-motion rule stops the animation entirely, and the
 * rows can then be scrolled by hand.
 */
export function Marquee({
  rows,
  className,
}: {
  rows: readonly {
    readonly id: string;
    /** One full turn. */
    readonly seconds: number;
    /** Wide enough to fill the page by itself; it is drawn twice for the loop. */
    readonly items: React.ReactNode;
    /** The same, out of the keyboard's way: a visitor meets each logo once. */
    readonly copy: React.ReactNode;
  }[];
  className?: string | undefined;
}) {
  return (
    <div className={cx("group/marquee flex flex-col", className)}>
      {rows.map((row, index) => (
        <div
          key={row.id}
          className="-mb-7 overflow-hidden pt-3 pb-11 motion-reduce:overflow-x-auto"
          style={{ "--marquee-duration": `${row.seconds}s` } as React.CSSProperties}
        >
          <div
            className={cx(
              "flex w-max animate-marquee group-focus-within/marquee:[animation-play-state:paused] group-hover/marquee:[animation-play-state:paused]",
              // To the right on the first row, to the left on the second.
              index % 2 === 0 && "[animation-direction:reverse]",
            )}
          >
            {/* Each half carries its last gap, so half the width is exactly one
                turn and the loop has no jump in it. */}
            <div className="flex gap-4 pe-4">{row.items}</div>
            <div aria-hidden="true" className="flex gap-4 pe-4">
              {row.copy}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** From here each row has items of its own; below it both rows carry them all. */
const TWO_SETS_MIN = 8;
/** Cards needed to fill the widest page once. */
const ROW_CARDS = 8;

/**
 * A list of cards as two such rows: client logos and country flags (D-177).
 *
 * The first turn of a row is the real one. The rest only fill the width, and a
 * second row that repeats the first is a repeat from the start, so a screen
 * reader and the Tab key meet each card once. `card` gets `copy` for those.
 */
export function TwoRows<T>({
  items,
  card,
  secondsPerCard,
  className,
}: {
  items: readonly T[];
  /** Gives each card its own width and `shrink-0`. */
  card: (item: T, copy: boolean, key: string) => React.ReactNode;
  secondsPerCard: number;
  className?: string | undefined;
}) {
  const split = items.length >= TWO_SETS_MIN;
  const rows = split
    ? [items.filter((_, n) => n % 2 === 0), items.filter((_, n) => n % 2 === 1)]
    : [items, [...items].reverse()];

  return (
    <Marquee
      className={className}
      rows={rows.map((row, n) => {
        const turns = Math.ceil(ROW_CARDS / row.length);
        const repeats = n === 1 && !split;
        const cards = (copy: boolean, from: number, to: number) =>
          Array.from({ length: to - from }, (_, turn) =>
            row.map((item, at) => card(item, copy, `${from + turn}-${at}`)),
          );
        return {
          id: `${n}`,
          seconds: row.length * turns * secondsPerCard,
          items: (
            <>
              {repeats ? null : cards(false, 0, 1)}
              <div aria-hidden="true" className="contents">
                {cards(true, repeats ? 0 : 1, turns)}
              </div>
            </>
          ),
          copy: cards(true, 0, turns),
        };
      })}
    />
  );
}
