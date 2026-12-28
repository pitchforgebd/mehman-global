import type { Metadata } from "next";

import { CountryListPage } from "@/components/site/ListingPages";
import { ListingSchema } from "../listing-schema";
import { content, readOptions } from "@/content";
import { countryCopy, countryCrumbs } from "@/content/module-copy";
import { listingMetadata } from "@/lib/listing-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const opts = await readOptions();
  const settings = await content.getSettings(opts);
  return listingMetadata({
    path: countryCopy.path,
    title: countryCopy.title,
    description: countryCopy.metaDescription(settings.siteName),
    settings,
    version: opts.version,
  });
}

export default async function CountriesPage() {
  const opts = await readOptions();
  const [managed, settings] = await Promise.all([
    content.getManaged(opts),
    content.getSettings(opts),
  ]);
  return (
    <>
      <ListingSchema settings={settings} crumbs={countryCrumbs()} />
      <CountryListPage countries={managed.countries} />
    </>
  );
}
