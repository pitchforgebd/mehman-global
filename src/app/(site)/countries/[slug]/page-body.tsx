import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { CountryDetailPage } from "@/components/site/ListingPages";
import { ListingSchema } from "../../listing-schema";
import { content, readOptions } from "@/content";
import { countryCopy, countryCrumbs } from "@/content/module-copy";
import { listingMetadata } from "@/lib/listing-metadata";

type Params = { slug: string };

/** One row of the grid. */
const OTHERS = 6;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const opts = await readOptions();
  const [managed, settings] = await Promise.all([
    content.getManaged(opts),
    content.getSettings(opts),
  ]);
  const country = managed.countries.find((entry) => entry.slug === slug);
  if (!country) notFound();
  return listingMetadata({
    path: `${countryCopy.path}/${country.slug}`,
    title: country.seoTitle ?? country.name,
    description:
      country.seoDescription ??
      country.shortDescription ??
      countryCopy.description(country.name, settings.siteName),
    image: country.image,
    settings,
    version: opts.version,
  });
}

export default async function CountryPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const opts = await readOptions();
  const [managed, settings] = await Promise.all([
    content.getManaged(opts),
    content.getSettings(opts),
  ]);
  const country = managed.countries.find((entry) => entry.slug === slug);
  if (!country) notFound();

  const others = managed.countries.filter((entry) => entry.id !== country.id).slice(0, OTHERS);
  return (
    <>
      <ListingSchema settings={settings} crumbs={countryCrumbs(country.name)} />
      <CountryDetailPage country={country} others={others} />
    </>
  );
}
