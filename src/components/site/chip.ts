import { cx } from "@/lib/cx";

/** A filter or jump link: bordered, petrol when it is the one in use. */
export function chip(active: boolean): string {
  return cx(
    "inline-flex min-h-[2.875rem] items-center gap-2 rounded-sm border-[1.5px] px-[1.125rem] py-2 font-semibold transition-colors duration-(--dur-fast)",
    active
      ? "border-brand-band bg-brand-band text-paper"
      : "border-field bg-paper text-ink hover:border-brand-band",
  );
}
