import type { Metadata } from "next";

import { GalleryAlbums } from "@/components/admin/managed/GalleryAlbums";
import { ShownOn } from "@/components/admin/managed/ShownOn";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listAlbums, pagesShowing } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Gallery" };

/**
 * `/admin/gallery` — the photograph albums behind the public gallery.
 *
 * A page shows them by adding a Gallery section and choosing "the Gallery
 * screen" as its source; from then on adding a photograph here is the only
 * edit needed.
 */
export default async function GalleryPage() {
  const user = await requireScreen("gallery:view");
  const albums = await listAlbums();
  const shownOn = await pagesShowing("gallery");

  return (
    <>
      <PageHeader
        title="Gallery"
        description="Photograph albums for the website. Each album is a heading on the gallery page, with its photographs underneath."
      />
      <ShownOn pages={shownOn} screen="Gallery" sectionName="Image gallery" />
      <GalleryAlbums albums={albums} canEdit={can(user, "gallery:manage")} />
    </>
  );
}
