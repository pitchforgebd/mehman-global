import type { Metadata } from "next";

import { GalleryAlbums } from "@/components/admin/managed/GalleryAlbums";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listAlbums } from "@/server/repositories/managed-admin";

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

  return (
    <>
      <PageHeader
        title="Gallery"
        description="Photograph albums for the website. Each album is a heading on the gallery page, with its photographs underneath."
      />
      <GalleryAlbums albums={albums} canEdit={can(user, "gallery:manage")} />
    </>
  );
}
