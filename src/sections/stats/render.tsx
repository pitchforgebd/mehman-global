import type { z } from "zod";

import { Container } from "@/components/ui/Container";
import { CountUp } from "@/components/motion/CountUp";
import { DataBadge } from "@/components/ui/Badge";
import { GrowRule } from "@/components/motion/GrowRule";
import type { statsSchema } from "@/sections/schemas";

/**
 * The manifest strip — docs/09 section 5, rebuilt in D-051.
 *
 * It used to be four figures on paper with hairlines between them, which is
 * the same strip every agency site has. Now it is a band: an index code per
 * figure, the figure in the display face, a rule that draws itself as the
 * figure counts, and the licence closing the row — so the claims are signed
 * rather than floating.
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
    <section data-theme="inverse" className="bg-brand-band">
      <Container>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-10 py-14 md:grid-cols-4 md:gap-x-10 md:py-16">
          {data.items.map((item, index) => (
            /* dt and dd sit directly inside this one div, which is what `dl`
               allows — an extra wrapper breaks the dlitem role (axe caught
               exactly that in the contact panel). The visual order is handled
               by reversing the column instead. */
            <div key={item.label} className="flex flex-col-reverse">
              <dt className="mt-3 flex flex-wrap items-center gap-2 text-label text-paper/80">
                {item.label}
                {item.unconfirmed ? (
                  <span
                    title="Placeholder — awaiting confirmed figures from the client"
                    className="rounded-xs border border-warning-on-band/50 px-1.5 py-0.5 text-[10px] tracking-[0.06em] text-warning-on-band"
                  >
                    to confirm
                  </span>
                ) : null}
              </dt>

              <dd className="flex flex-col gap-3">
                <span aria-hidden="true" className="tabular text-code text-brand-on-band">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="tabular text-display-lg leading-none text-paper">
                  <CountUp value={item.value}>{item.display}</CountUp>
                </span>
                <GrowRule delay={index * 0.08} />
              </dd>
            </div>
          ))}
        </dl>

        {data.credentials.length > 0 || data.footnote ? (
          <div className="flex flex-col gap-4 border-t border-paper/15 py-6 md:flex-row md:items-center md:justify-between">
            {data.credentials.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {data.credentials.map((credential) => (
                  <DataBadge
                    key={credential.label}
                    label={credential.label}
                    value={credential.value}
                  />
                ))}
              </div>
            ) : null}
            {data.footnote ? <p className="text-sm text-paper/80">{data.footnote}</p> : null}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
