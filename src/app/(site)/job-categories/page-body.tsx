import type { Metadata } from "next";

import { OfferingListPage } from "@/components/site/ListingPages";
import { ListingSchema } from "../listing-schema";
import { content, readOptions } from "@/content";
import { offeringCopy, offeringCrumbs } from "@/content/module-copy";
import { listingMetadata } from "@/lib/listing-metadata";

const copy = offeringCopy["job-categories"];

export async function generateMetadata(): Promise<Metadata> {
  const opts = await readOptions();
  return listingMetadata({
    path: copy.path,
    title: copy.title,
    description: copy.metaDescription,
    settings: await content.getSettings(opts),
    version: opts.version,
  });
}

export default async function CategoriesPage() {
  const opts = await readOptions();
  const [managed, settings] = await Promise.all([
    content.getManaged(opts),
    content.getSettings(opts),
  ]);
  return (
    <>
      <ListingSchema settings={settings} crumbs={offeringCrumbs("job-categories")} />
      <OfferingListPage list="job-categories" items={managed.jobCategories} />
    </>
  );
}
