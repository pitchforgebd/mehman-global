import { DataLabel } from "@/components/ui/DataLabel";
import { truncateForPreview } from "@/components/admin/seo/seoChecks";

/**
 * SERP + social-share previews — docs/08 section B1. Pure, client-safe, and
 * shared by both SEO tabs (see `OnPageChecks.tsx`'s own comment on why a
 * shared file rather than two copies here).
 *
 * Both previews mimic an *external* surface (a Google result, a shared
 * link's card), not this admin's own UI, which is why they borrow that
 * surface's real colours instead of the design system's tokens — the same
 * reason a shipping label mock would use the courier's own ink, not this
 * site's.
 */
export function SerpPreview({
  title,
  description,
  url,
}: {
  title: string;
  description: string;
  url: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-md border border-rule bg-paper p-4">
      <DataLabel>Google preview</DataLabel>
      <div
        className="flex max-w-xl flex-col gap-1 pt-1"
        style={{ fontFamily: "arial, sans-serif" }}
      >
        <p className="truncate text-sm text-[#4d5156]">{url}</p>
        <p className="truncate text-xl text-[#1a0dab]">
          {truncateForPreview(title, 60) || "Untitled"}
        </p>
        <p className="text-sm leading-snug text-[#4d5156]">
          {truncateForPreview(description, 155) || "No description set — nothing will show here."}
        </p>
      </div>
    </div>
  );
}

export function SocialPreview({
  title,
  description,
  domain,
  imageSrc,
  imageAlt,
}: {
  title: string;
  description: string;
  domain: string;
  imageSrc: string | null;
  imageAlt: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-md border border-rule p-4">
      <DataLabel>Social share preview</DataLabel>
      <div className="max-w-sm overflow-hidden rounded-md border border-rule">
        <div className="flex aspect-[1.91/1] w-full items-center justify-center bg-paper-2">
          {imageSrc ? (
            // A plain <img>, not next/image — a fixed-size thumbnail behind a
            // permission check, same call `MediaGrid`/`MediaDetailPanel` make.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageSrc} alt={imageAlt} className="h-full w-full object-cover" />
          ) : (
            <p className="px-4 text-center text-xs text-ink-3">No image set</p>
          )}
        </div>
        <div className="flex flex-col gap-1 border-t border-rule bg-paper-2 px-3 py-2.5">
          <p className="truncate text-xs text-ink-3 uppercase">{domain}</p>
          <p className="truncate text-sm font-semibold text-ink">
            {truncateForPreview(title, 70) || "Untitled"}
          </p>
          <p className="line-clamp-2 text-xs text-ink-3">
            {truncateForPreview(description, 200) || "No description set."}
          </p>
        </div>
      </div>
    </div>
  );
}
