import type { z } from "zod";

import { Container } from "@/components/ui/Container";
import { CountUp } from "@/components/motion/CountUp";
import type { statsSchema } from "@/sections/schemas";

/**
 * The manifest strip — docs/09 section 5.
 *
 * Figures in the display face, labels in mono, separated by vertical hairlines,
 * like a line on a printed manifest. Paper rather than ink: the hero's map
 * panel is already the dark surface above the fold, and two dark blocks in a
 * row would fight each other.
 *
 * The numbers are rendered server-side (docs/08 section A1). `CountUp` only
 * animates a figure that is already in the HTML — the reference site's counters
 * rendered "0+" to crawlers, which docs/00 section 6 tells us not to repeat.
 *
 * An unconfirmed figure is marked on screen. These are material claims for a
 * licensed agency, so they must not be mistaken for verified data.
 */
export function StatsSection({ data }: { data: z.infer<typeof statsSchema> }) {
  return (
    <section className="border-b border-rule">
      <Container>
        <dl className="grid grid-cols-2 divide-y divide-rule border-rule md:grid-cols-4 md:divide-x md:divide-y-0">
          {data.items.map((item) => (
            <div
              key={item.label}
              className="flex flex-col-reverse gap-2 px-0 py-8 md:px-6 md:first:pl-0 md:last:pr-0"
            >
              <dt className="flex items-center gap-2 text-label text-ink-3">
                {item.label}
                {item.unconfirmed ? (
                  <span
                    title="Placeholder — awaiting confirmed figures from the client"
                    className="rounded-xs border border-warning/40 px-1.5 py-0.5 text-[10px] tracking-[0.06em] text-warning"
                  >
                    to confirm
                  </span>
                ) : null}
              </dt>
              <dd className="tabular text-display-lg text-ink">
                <CountUp value={item.value}>{item.display}</CountUp>
              </dd>
            </div>
          ))}
        </dl>

        {data.footnote ? <p className="pb-8 text-sm text-ink-3">{data.footnote}</p> : null}
      </Container>
    </section>
  );
}
