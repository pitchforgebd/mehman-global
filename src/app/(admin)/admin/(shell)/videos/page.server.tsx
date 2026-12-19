import type { Metadata } from "next";

import { VideosManager } from "@/components/admin/managed/VideosManager";
import { ShownOn } from "@/components/admin/managed/ShownOn";
import { PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listVideos, pagesShowing } from "@/server/repositories/managed-admin";

export const instant = false;

export const metadata: Metadata = { title: "Videos" };

export default async function VideosPage() {
  const user = await requireScreen("videos:view");
  const videos = await listVideos();
  const shownOn = await pagesShowing("videos");

  return (
    <>
      <PageHeader
        title="Videos"
        description="YouTube videos for the website. Paste a link; the video plays on the site only after a visitor clicks it."
      />
      <ShownOn pages={shownOn} screen="Videos" sectionName="Videos" />
      <VideosManager
        videos={videos}
        canEdit={can(user, "videos:manage")}
        canUpload={can(user, "media:upload")}
      />
    </>
  );
}
