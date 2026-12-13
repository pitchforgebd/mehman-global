import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";

import { AlbumImages } from "@/components/admin/managed/AlbumImages";
import { PageHeader, StatusPill } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { getAlbum } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Album" };

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireScreen("gallery:view");
  const { id } = await params;

  const album = await getAlbum(id);
  if (!album) notFound();

  return (
    <div className="flex flex-col gap-2">
      <NextLink
        href="/admin/gallery"
        className="w-fit text-sm text-ink-2 underline-offset-2 hover:underline"
      >
        ← All albums
      </NextLink>
      <PageHeader
        title={album.title}
        description={`${album.images.length} ${album.images.length === 1 ? "photograph" : "photographs"}. Its address on the website sections is “${album.slug}”.`}
        actions={
          album.isVisible ? null : <StatusPill tone="neutral">Hidden on the site</StatusPill>
        }
      />
      <AlbumImages
        albumId={album.id}
        images={album.images}
        canEdit={can(user, "gallery:manage")}
        canUpload={can(user, "media:upload")}
      />
    </div>
  );
}
