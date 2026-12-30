import { Heading } from "@/components/ui/Heading";
import { Lightbox } from "@/sections/image-gallery/Lightbox";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { CERTIFICATE } from "@/components/site/certificate";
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

  // `dashboard` reads the Licences screen: one run of cards in the order they
  // were dragged into, four to a row. Under a heading each, as before D-177,
  // documents that are one of a kind stood one below the other.
  const fromScreen = data.source === "dashboard";
  const groups: (Omit<DocumentGalleryData["groups"][number], "title"> & {
    readonly title: string | null;
  })[] = fromScreen ? oneRun(ctx.managed.documents) : data.groups;

  if (groups.length === 0) return null;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <div className="mt-[clamp(1.75rem,4vw,3.25rem)] flex flex-col gap-14">
        {groups.map((group) => (
          <div key={group.title ?? "all"} className="flex flex-col gap-5">
            {group.title ? <h3 className="text-h3">{group.title}</h3> : null}

            <ul
              className={cx(
                "grid gap-[1.375rem]",
                stacked && !fromScreen
                  ? "md:grid-cols-2"
                  : "grid-cols-2 max-[420px]:grid-cols-1 md:grid-cols-3 lg:grid-cols-4",
              )}
            >
              {group.items.map((item, index) => (
                <Reveal
                  as="li"
                  key={`${index}-${item.title}`}
                  delay={revealDelay(index)}
                  className={CERTIFICATE}
                >
                  {item.pages[0] ? (
                    // Every page can be opened, not just the first: a
                    // multi-page licence showed page one and "3 pages" with no
                    // way to see the rest (D-162). The cover and a strip of the
                    // other pages share one viewer.
                    <Lightbox images={item.pages} className="relative mb-5 flex flex-col gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element -- variants are built by the media pipeline, so the loader is bypassed on purpose */}
                      <img
                        {...mediaImgProps(item.pages[0].src)}
                        sizes="(min-width: 1024px) 17rem, (min-width: 420px) 50vw, 100vw"
                        alt={item.pages[0].alt}
                        loading="lazy"
                        className={cx(
                          "w-full border border-rule object-cover object-top",
                          stacked && !fromScreen ? "aspect-4/3" : "aspect-3/4",
                        )}
                      />
                      {item.pages.length > 1 ? (
                        <div className="flex gap-2">
                          {item.pages.slice(1, 6).map((page, pageIndex) => (
                            // eslint-disable-next-line @next/next/no-img-element -- variants are built by the media pipeline, so the loader is bypassed on purpose
                            <img
                              key={page.src + pageIndex}
                              {...mediaImgProps(page.src)}
                              sizes="56px"
                              alt={page.alt}
                              loading="lazy"
                              className="aspect-3/4 w-12 border border-rule object-cover"
                            />
                          ))}
                        </div>
                      ) : null}
                    </Lightbox>
                  ) : (
                    <Icon name="certificate" size="xl" decorative className="mb-4 text-brand" />
                  )}

                  {group.title ? (
                    <h4 className="text-h3">{item.title}</h4>
                  ) : (
                    <>
                      {"filedUnder" in item ? (
                        <p className="mb-1 text-sm text-ink-2">{item.filedUnder as string}</p>
                      ) : null}
                      <h3 className="text-h3">{item.title}</h3>
                    </>
                  )}

                  <dl className="mt-2 flex flex-col gap-1 text-base text-ink-2">
                    {item.issuer ? (
                      <div>
                        <dt className="inline">Issued by </dt>
                        <dd className="inline">{item.issuer}</dd>
                      </div>
                    ) : null}
                    {item.year ? (
                      <div>
                        <dt className="inline">Year </dt>
                        <dd className="tabular inline">{item.year}</dd>
                      </div>
                    ) : null}
                    {item.number ? (
                      <div className="mt-2 text-[1.1rem] text-ink">
                        <dt className="sr-only">Reference</dt>
                        <dd className="tabular font-bold wrap-anywhere">{item.number}</dd>
                      </div>
                    ) : null}
                  </dl>

                  {item.pages.length > 1 ? (
                    <p className="mt-2 text-sm text-ink-2">
                      {item.pages.length} pages, open any to read it full size
                    </p>
                  ) : null}
                  {item.note ? <p className="mt-2 text-sm text-ink-2">{item.note}</p> : null}

                  {item.pdf ? (
                    <a
                      href={item.pdf}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative mt-auto inline-flex w-fit items-center gap-2 pt-4 font-semibold text-brand-deep hover:underline"
                    >
                      <Icon name="pdf" size="sm" decorative />
                      Open the PDF
                    </a>
                  ) : null}
                </Reveal>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}

function oneRun(documents: readonly ManagedDocument[]) {
  if (documents.length === 0) return [];
  const items = documents.map((doc) => ({
    ...(doc.groupName.trim().toLowerCase() === doc.title.trim().toLowerCase()
      ? {}
      : { filedUnder: doc.groupName }),
    title: doc.title,
    pages: doc.pages.map((page) => ({ src: page.src, alt: page.alt })),
    ...(doc.issuer ? { issuer: doc.issuer } : {}),
    ...(doc.number ? { number: doc.number } : {}),
    ...(doc.year ? { year: doc.year } : {}),
    ...(doc.note ? { note: doc.note } : {}),
    ...(doc.pdf ? { pdf: doc.pdf } : {}),
  }));
  return [{ title: null, items }];
}
