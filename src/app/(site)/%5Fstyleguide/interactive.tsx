"use client";

import { useState } from "react";

import { Section } from "@/components/ui/Section";
import { Heading } from "@/components/ui/Heading";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Drawer } from "@/components/ui/Drawer";
import { Lightbox } from "@/components/ui/Lightbox";
import { Tabs } from "@/components/ui/Tabs";
import { Card } from "@/components/ui/Card";
import { DataLabel } from "@/components/ui/DataLabel";
import { Reveal } from "@/components/motion/Reveal";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { CountUp } from "@/components/motion/CountUp";
import { Marquee } from "@/components/motion/Marquee";

/**
 * The parts of the styleguide that need state. Split out so the page itself
 * stays a server component and only this island ships as JavaScript.
 */
const LIGHTBOX_ITEMS = [
  {
    src:
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#f1ede5"/><text x="600" y="400" font-family="monospace" font-size="28" fill="#5f676c" text-anchor="middle">Photo: trade test, welding bay</text></svg>',
      ),
    alt: "Placeholder for a photograph of a welding trade test",
    caption: "Trade test, welding bay — Dhaka assessment centre",
  },
  {
    src:
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#e8e2d7"/><text x="600" y="400" font-family="monospace" font-size="28" fill="#5f676c" text-anchor="middle">Photo: pre-departure briefing</text></svg>',
      ),
    alt: "Placeholder for a photograph of a pre-departure briefing",
    caption: "Pre-departure briefing — batch bound for Riyadh",
  },
];

export function StyleguideInteractive() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  return (
    <>
      <Section>
        <Heading
          title="Overlays"
          subtitle="Dialog, drawer and lightbox are built on the native dialog element, so the focus trap, Esc handling and top layer come from the browser rather than from us."
        />
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Button onClick={() => setDialogOpen(true)}>Open dialog</Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Open drawer
          </Button>
          <Button variant="secondary" onClick={() => setLightboxIndex(0)}>
            Open lightbox
          </Button>
        </div>

        <div className="mt-10">
          <Tabs
            label="Deployment regions"
            items={[
              {
                id: "gulf",
                label: "Gulf",
                content: (
                  <p className="measure text-ink-2">
                    Saudi Arabia, United Arab Emirates, Qatar, Kuwait, Oman and Bahrain. Trade tests
                    are run in Dhaka against the employer&rsquo;s own criteria.
                  </p>
                ),
              },
              {
                id: "malaysia",
                label: "Malaysia",
                content: (
                  <p className="measure text-ink-2">
                    Plantation, manufacturing and construction placements under the current
                    government-to-government arrangement.
                  </p>
                ),
              },
              {
                id: "local",
                label: "Bangladesh",
                content: (
                  <p className="measure text-ink-2">
                    Permanent and contract hiring for employers operating inside Bangladesh.
                  </p>
                ),
              },
            ]}
          />
        </div>

        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Submit a job demand"
          description="Tell us the trades and headcount; we respond within one working day."
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button icon="arrowRight">Send</Button>
            </div>
          }
        >
          <p className="text-ink-2">
            The real form arrives in Phase 3. This shell exists so the focus trap, Esc handling and
            focus return can be tested now.
          </p>
        </Dialog>

        <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Drawer">
          <p className="text-sm text-ink-2">
            The mobile navigation uses this shell. Tab stays inside while it is open, Esc closes it,
            and focus returns to the button that opened it.
          </p>
        </Drawer>

        <Lightbox
          items={LIGHTBOX_ITEMS}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      </Section>

      <Section theme="muted">
        <Heading
          title="Motion"
          subtitle="Transform and opacity only, one easing curve, nothing loops. Every animation here stops under prefers-reduced-motion."
        />

        <div className="mt-10 flex flex-col gap-10">
          <div>
            <DataLabel className="mb-3 block">Reveal — fade and 16px rise, once</DataLabel>
            <Reveal>
              <Card>
                <p className="text-ink-2">
                  This card rises once when it first enters the viewport.
                </p>
              </Card>
            </Reveal>
          </div>

          <div>
            <DataLabel className="mb-3 block">Stagger — 50ms, capped at six items</DataLabel>
            <Stagger as="ul" className="grid gap-3 sm:grid-cols-3">
              {["Sourcing", "Trade test", "Documentation", "Medical", "Visa", "Departure"].map(
                (step, index) => (
                  <StaggerItem as="li" key={step} index={index}>
                    <Card padding="sm">
                      <DataLabel>{`Step ${String(index + 1).padStart(2, "0")}`}</DataLabel>
                      <p className="mt-1 text-sm font-medium text-ink">{step}</p>
                    </Card>
                  </StaggerItem>
                ),
              )}
            </Stagger>
          </div>

          <div>
            <DataLabel className="mb-3 block">
              Count up — the real figure is in the HTML, this only animates it
            </DataLabel>
            <p className="text-display-lg">
              <CountUp value={12400}>12,400</CountUp>
            </p>
          </div>

          <div>
            <DataLabel className="mb-3 block">
              Marquee — CSS keyframes, pauses on hover and focus
            </DataLabel>
            <Marquee
              className="border-y border-rule"
              rows={["one", "two"].map((id) => {
                const cities = ["Riyadh", "Doha", "Dubai", "Kuwait City", "Muscat", "Kuala Lumpur"];
                const items = [...cities, ...cities, ...cities].map((city, index) => (
                  <span key={index} className="text-label whitespace-nowrap text-ink-3">
                    {city}
                  </span>
                ));
                return { id, seconds: 60, items, copy: items };
              })}
            />
          </div>
        </div>
      </Section>
    </>
  );
}
