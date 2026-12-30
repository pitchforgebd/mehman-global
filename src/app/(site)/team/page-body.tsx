import type { Metadata } from "next";

import { TeamListPage, teamCrumbs } from "@/components/site/TeamPage";
import { ListingSchema } from "../listing-schema";
import { content, readOptions } from "@/content";
import { teamCopy } from "@/content/team";
import { listingMetadata } from "@/lib/listing-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const opts = await readOptions();
  const [managed, settings] = await Promise.all([
    content.getManaged(opts),
    content.getSettings(opts),
  ]);
  return listingMetadata({
    path: teamCopy.path,
    title: managed.teamHeading.title,
    description: managed.teamHeading.intro || teamCopy.metaDescription(settings.siteName),
    settings,
    version: opts.version,
  });
}

export default async function TeamPage() {
  const opts = await readOptions();
  const [managed, settings] = await Promise.all([
    content.getManaged(opts),
    content.getSettings(opts),
  ]);
  return (
    <>
      <ListingSchema settings={settings} crumbs={teamCrumbs(managed.teamHeading)} />
      <TeamListPage team={managed.team} heading={managed.teamHeading} />
    </>
  );
}
