import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import type { EnvelopeData } from "@/sections/types";
import type { routeNetworkSchema } from "@/sections/schemas";

/**
 * The corridors as a departures board — docs/09 section 5, list variant.
 *
 * Deliberately a different *kind* of thing from the hero map rather than a
 * second map: the map shows where, this shows what and since when. A real
 * table, because it is tabular data, which also means it reads correctly to a
 * screen reader and stays legible when the layout gets narrow.
 */
export function RouteNetworkSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof routeNetworkSchema>;
  envelope: EnvelopeData;
  headingId: string;
}) {
  return (
    <Section theme={envelope.theme} spacing={envelope.spacing} labelledBy={headingId}>
      <Heading
        id={headingId}
        {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
        {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
        {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
      />

      {/* tabIndex makes the horizontal scroll reachable by keyboard on narrow
          viewports, which axe flags as scrollable-region-focusable. */}
      <div className="mt-12 overflow-x-auto" tabIndex={0} role="region" aria-labelledby={headingId}>
        <table className="w-full min-w-[40rem] border-collapse text-left">
          <caption className="sr-only">
            Deployment corridors from {data.origin.city}, with the trades placed on each and the
            year the corridor opened
          </caption>
          <thead>
            <tr className="border-b border-rule [[data-theme='inverse']_&]:border-paper/20">
              <th
                scope="col"
                className="py-3 pr-6 text-label font-medium text-ink-3 [[data-theme='inverse']_&]:text-paper/70"
              >
                Route
              </th>
              <th
                scope="col"
                className="py-3 pr-6 text-label font-medium text-ink-3 [[data-theme='inverse']_&]:text-paper/70"
              >
                Destination
              </th>
              <th
                scope="col"
                className="py-3 pr-6 text-label font-medium text-ink-3 [[data-theme='inverse']_&]:text-paper/70"
              >
                Trades placed
              </th>
              <th
                scope="col"
                className="py-3 text-right text-label font-medium text-ink-3 [[data-theme='inverse']_&]:text-paper/70"
              >
                Since
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule [[data-theme='inverse']_&]:divide-paper/15">
            {data.corridors.map((corridor) => (
              <tr
                key={corridor.code}
                className="transition-colors duration-(--dur-fast) hover:bg-ink/5 [[data-theme='inverse']_&]:hover:bg-paper/8"
              >
                <td className="py-5 pr-6 align-top">
                  <span className="inline-flex items-center gap-1.5 text-code text-ink [[data-theme='inverse']_&]:text-brand-on-band">
                    <span>{data.origin.code}</span>
                    <span aria-hidden="true">&rarr;</span>
                    <span className="sr-only">to</span>
                    <span>{corridor.code}</span>
                  </span>
                </td>
                <td className="py-5 pr-6 align-top">
                  <span className="block font-medium text-ink [[data-theme='inverse']_&]:text-paper">
                    {corridor.country}
                  </span>
                  <span className="block text-sm text-ink-3 [[data-theme='inverse']_&]:text-paper/70">
                    {corridor.cities.join(", ")}
                  </span>
                </td>
                <td className="py-5 pr-6 align-top text-sm text-ink-2 [[data-theme='inverse']_&]:text-paper/75">
                  {corridor.trades}
                </td>
                <td className="tabular py-5 text-right align-top text-sm text-ink-3 [[data-theme='inverse']_&]:text-paper/70">
                  {corridor.since ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
