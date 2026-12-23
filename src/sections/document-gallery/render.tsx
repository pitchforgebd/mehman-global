import { Heading } from "@/components/ui/Heading";
import { Lightbox } from "@/sections/image-gallery/Lightbox";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";
import { mediaImgProps } from "@/lib/media-url";
import type { ManagedDocument } from "@/content/contract";
import type { DocumentGalleryData } from "@/sections/document-gallery/schema";

/**
 * Licences, certificates and demand letters — docs/03 sections 3.4 to 3.6.
 *
 * Grouped, because that is how they are asked about: an employer wants the
 * licence, not page four of a folder. Each document names its issuer and
 * reference, so the page is verifiable rather than a wall of scans.
 *
 * Editors are told on the field itself to redact personal data before upload;
 * this renders what it is given and cannot check that for them.
 */
export function DocumentGallerySection({
  section,
  ctx,
  headingId,
}: SectionProps<"document-gallery">) {
  const { data, variant } = section;
  const stacked = variant === "stacked";

  // `dashboard` reads the Company documents screen, grouped by each
  // document's group name in the order the groups first appear.
  const groups: DocumentGalleryData["groups"] =
    data.source === "dashboard" ? groupManaged(ctx.managed.documents) : data.groups;

  if (groups.length === 0) return null;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <div className="mt-12 flex flex-col gap-12">
        {groups.map((group) => (
          <section key={group.title} className="flex flex-col gap-5">
            <h3 className="text-h3 text-ink">{group.title}</h3>

            <ul
              className={cx("grid gap-5", stacked ? "max-w-3xl" : "sm:grid-cols-2 lg:grid-cols-3")}
            >
              {group.items.map((item, index) => (
                <Reveal
                  as="li"
                  key={item.title}
                  delay={revealDelay(index)}
                  className="flex h-full flex-col overflow-hidden rounded-lg border border-rule bg-paper shadow-(--shadow-card)"
                >
                  {item.pages[0] ? (
                    // Every page can be opened, not just the first: a
                    // multi-page licence showed page one and "3 pages" with no
                    // way to see the rest (D-162). The cover and a strip of the
                    // other pages share one lightbox.
                    <Lightbox images={item.pages} className="flex flex-col gap-0">
                      {/* eslint-disable-next-line @next/next/no-img-element -- variants are built by the media pipeline, so the loader is bypassed on purpose */}
                      <img
                        {...mediaImgProps(item.pages[0].src)}
                        alt={item.pages[0].alt}
                        loading="lazy"
                        className={cx(
                          "w-full border-b border-rule object-cover",
                          stacked ? "aspect-16/9" : "aspect-3/4",
                        )}
                      />
                      {item.pages.length > 1 ? (
                        <div className="flex gap-2 border-b border-rule bg-paper-2 p-3">
                          {item.pages.slice(1, 6).map((page, pageIndex) => (
                            // eslint-disable-next-line @next/next/no-img-element -- variants are built by the media pipeline, so the loader is bypassed on purpose
                            <img
                              key={page.src + pageIndex}
                              {...mediaImgProps(page.src)}
                              sizes="56px"
                              alt={page.alt}
                              loading="lazy"
                              className="aspect-3/4 w-14 rounded-xs border border-rule object-cover"
                            />
                          ))}
                        </div>
                      ) : null}
                    </Lightbox>
                  ) : null}

                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <h4 className="font-medium text-ink">{item.title}</h4>

                    <dl className="flex flex-col gap-1 text-sm text-ink-2">
                      {item.issuer ? (
                        <div className="flex gap-2">
                          <dt className="text-ink-3">Issued by</dt>
                          <dd>{item.issuer}</dd>
                        </div>
                      ) : null}
                      {item.number ? (
                        <div className="flex gap-2">
                          <dt className="text-ink-3">Reference</dt>
                          <dd className="tabular text-code">{item.number}</dd>
                        </div>
                      ) : null}
                      {item.year ? (
                        <div className="flex gap-2">
                          <dt className="text-ink-3">Year</dt>
                          <dd className="tabular">{item.year}</dd>
                        </div>
                      ) : null}
                    </dl>

                    {item.pages.length > 1 ? (
                      <p className="text-xs text-ink-3">
                        {item.pages.length} pages, open any to read it full size
                      </p>
                    ) : null}

                    {item.note ? <p className="text-xs text-ink-3">{item.note}</p> : null}

                    {item.pdf ? (
                      <a
                        href={item.pdf}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-auto inline-flex w-fit items-center gap-2 pt-3 text-sm font-medium text-brand-deep hover:underline"
                      >
                        <Icon name="pdf" size="sm" decorative />
                        Open the PDF
                      </a>
                    ) : null}
                  </div>
                </Reveal>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Section>
  );
}

function groupManaged(documents: readonly ManagedDocument[]): DocumentGalleryData["groups"] {
  const groups = new Map<string, DocumentGalleryData["groups"][number]["items"]>();
  for (const doc of documents) {
    const items = groups.get(doc.groupName) ?? [];
    items.push({
      title: doc.title,
      pages: doc.pages.map((page) => ({ src: page.src, alt: page.alt })),
      ...(doc.issuer ? { issuer: doc.issuer } : {}),
      ...(doc.number ? { number: doc.number } : {}),
      ...(doc.year ? { year: doc.year } : {}),
      ...(doc.note ? { note: doc.note } : {}),
      ...(doc.pdf ? { pdf: doc.pdf } : {}),
    });
    groups.set(doc.groupName, items);
  }
  return [...groups].map(([title, items]) => ({ title, items }));
}
