import { Icon } from "@/icons/Icon";
import { whatsappNumber } from "@/lib/whatsapp";

/**
 * The column of round buttons in the bottom-right corner — D-081.
 *
 * WhatsApp sits at the bottom, nearest the thumb, because it is the action;
 * back to the top sits above it, because it is a convenience. Both are plain
 * anchors in a server component, so none of this ships as JavaScript and both
 * work with scripts disabled — the smooth scroll comes from `scroll-behavior`
 * in `globals.css`, which already turns itself off under reduced motion.
 *
 * The column clears the mobile sticky CTA bar rather than sitting under it,
 * which is the only reason its offset differs by width. Back-to-top, and on a
 * hero page WhatsApp too, wait until the visitor has scrolled (globals.css,
 * D-162), so they never sit on the hero's own buttons.
 *
 * Its label is "Chat on WhatsApp", not "Message us on WhatsApp": the latter
 * matched the contact form's Message field in every accessible-name query,
 * which is a real ambiguity for a screen-reader user too, not just for a test.
 *
 * The WhatsApp button is **brand green, not WhatsApp green**. A second
 * saturated green on a page that already has one would read as a mistake, and
 * the glyph is what makes the button recognisable. White on brand measures
 * 4.9:1 and is asserted in tests/unit/contrast.test.ts.
 */
export function FloatingActions({ whatsapp }: { whatsapp?: string | undefined }) {
  // `wa.me` wants the international number as digits (src/lib/whatsapp.ts).
  const number = whatsappNumber(whatsapp);

  return (
    <div
      data-floating-actions
      className="fixed right-4 bottom-24 z-30 flex flex-col-reverse items-center gap-3 md:right-6 lg:bottom-6"
    >
      {number ? (
        <a
          data-floating-whatsapp
          href={`https://wa.me/${number}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex size-14 items-center justify-center rounded-full bg-brand text-brand-ink shadow-(--shadow-card-hover) transition-colors duration-(--dur-fast) hover:bg-brand-deep"
        >
          <Icon name="whatsapp" size="lg" label="Chat on WhatsApp" />
        </a>
      ) : null}

      <a
        data-back-to-top
        href="#main"
        className="flex size-11 items-center justify-center rounded-full border border-rule bg-paper/95 text-ink-2 shadow-(--shadow-card) backdrop-blur-[2px] transition-colors duration-(--dur-fast) hover:border-brand hover:text-brand-deep"
      >
        <Icon name="caretUp" size="md" label="Back to the top" />
      </a>
    </div>
  );
}
