import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { OfferingDetailPage } from "@/components/site/ListingPages";
import { ListingSchema } from "../../listing-schema";
import { content, readOptions } from "@/content";
import { offeringCopy, offeringCrumbs } from "@/content/module-copy";
import { listingMetadata } from "@/lib/listing-metadata";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const opts = await readOptions();
  const [managed, settings] = await Promise.all([
    content.getManaged(opts),
    content.getSettings(opts),
  ]);
  const item = managed.jobCategories.find((entry) => entry.slug === slug);
  if (!item) notFound();
  return listingMetadata({
    path: `${offeringCopy["job-categories"].path}/${item.slug}`,
    title: item.seoTitle ?? item.title,
    description: item.seoDescription ?? item.shortDescription,
    image: item.image,
    settings,
    version: opts.version,
  });
}

export default async function CategoriesDetailPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const opts = await readOptions();
  const [managed, settings] = await Promise.all([
    content.getManaged(opts),
    content.getSettings(opts),
  ]);
  const item = managed.jobCategories.find((entry) => entry.slug === slug);
  if (!item) notFound();

  const others = managed.jobCategories.filter((entry) => entry.id !== item.id).slice(0, 4);
  return (
    <>
      <ListingSchema settings={settings} crumbs={offeringCrumbs("job-categories", item.title)} />
      <OfferingDetailPage list="job-categories" item={item} others={others} />
    </>
  );
}
