import { Icon } from "@/icons/Icon";
import { whatsappNumber } from "@/lib/whatsapp";

/**
 * The WhatsApp button in the bottom-right corner — D-081, D-166.
 *
 * A plain anchor in a server component, so it ships no JavaScript. The white
 * ring keeps it readable where it crosses the green band.
 *
 * Its label is "Chat on WhatsApp", not "Message us on WhatsApp": the latter
 * matched the contact form's Message field in every accessible-name query,
 * which is a real ambiguity for a screen-reader user too, not just for a test.
 */
export function FloatingActions({ whatsapp }: { whatsapp?: string | undefined }) {
  // `wa.me` wants the international number as digits (src/lib/whatsapp.ts).
  const number = whatsappNumber(whatsapp);
  if (!number) return null;

  return (
    <div data-floating-actions className="fixed right-5 bottom-5 z-30">
      <a
        data-floating-whatsapp
        href={`https://wa.me/${number}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex size-[3.625rem] items-center justify-center rounded-full border-[3px] border-paper bg-brand text-brand-ink shadow-(--shadow-lift) transition-colors duration-(--dur-fast) hover:bg-brand-deep"
      >
        <Icon name="whatsapp" size="lg" label="Chat on WhatsApp" />
      </a>
    </div>
  );
}
