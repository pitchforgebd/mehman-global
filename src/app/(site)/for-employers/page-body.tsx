import type { Metadata } from "next";

import { OfferingListPage } from "@/components/site/ListingPages";
import { ListingSchema } from "../listing-schema";
import { content, readOptions } from "@/content";
import { offeringCopy, offeringCrumbs } from "@/content/module-copy";
import { listingMetadata } from "@/lib/listing-metadata";

const copy = offeringCopy["for-employers"];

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

export default async function SolutionsPage() {
  const opts = await readOptions();
  const [managed, settings] = await Promise.all([
    content.getManaged(opts),
    content.getSettings(opts),
  ]);
  return (
    <>
      <ListingSchema settings={settings} crumbs={offeringCrumbs("for-employers")} />
      <OfferingListPage list="for-employers" items={managed.employerSolutions} />
    </>
  );
}
