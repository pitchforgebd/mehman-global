import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { ClientDetailPage } from "@/components/site/ListingPages";
import { ListingSchema } from "../../listing-schema";
import { content, readOptions } from "@/content";
import { clientCopy, clientCrumbs } from "@/content/module-copy";
import { listingMetadata } from "@/lib/listing-metadata";

type Params = { slug: string };

async function load(params: Promise<Params>) {
  const { slug } = await params;
  const opts = await readOptions();
  const [managed, settings] = await Promise.all([
    content.getManaged(opts),
    content.getSettings(opts),
  ]);
  const client = managed.clients.find((entry) => entry.slug === slug);
  if (!client) notFound();
  return { client, settings, slug, version: opts.version };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { client, settings, slug, version } = await load(params);
  return listingMetadata({
    path: `/clients/${slug}`,
    title: client.seoTitle ?? client.name,
    description:
      client.seoDescription ??
      client.shortDescription ??
      clientCopy.description(client.name, settings.siteName),
    settings,
    version,
  });
}

export default async function ClientPage({ params }: { params: Promise<Params> }) {
  const { client, settings } = await load(params);
  return (
    <>
      <ListingSchema settings={settings} crumbs={clientCrumbs(client.name)} />
      <ClientDetailPage client={client} />
    </>
  );
}
