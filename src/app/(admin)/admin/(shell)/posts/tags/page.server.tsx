import type { Metadata } from "next";

import { NewTagForm } from "@/components/admin/posts/NewTagForm";
import { TagRowActions } from "@/components/admin/posts/TagRowActions";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader } from "@/components/admin/Shell";
import { ButtonLink } from "@/components/ui/Button";
import { can } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import { listPostTags, type TagOption } from "@/server/repositories/posts";

export const instant = false;

export const metadata: Metadata = { title: "Post tags" };

/**
 * Tags — the same plain-list shape as the categories screen. Gated by
 * `taxonomy:manage`, same reasoning as categories; the post editor's own
 * inline "add a tag" field goes through a separate, `posts:edit`-gated
 * action instead (`findOrCreateTagAction`), so a writer does not need this
 * screen's permission just to tag their own post with a new word.
 */
export default async function PostTagsPage() {
  const actor = await requireScreen("taxonomy:manage");
  const canManage = can(actor, "taxonomy:manage");

  const tags = await listPostTags();

  const columns: Column<TagOption>[] = [
    { id: "name", header: "Name", cell: (row) => <span className="text-ink">{row.name}</span> },
    {
      id: "slug",
      header: "Address",
      cell: (row) => <span className="text-ink-2">/{row.slug}</span>,
    },
    {
      id: "postCount",
      header: "Posts",
      width: "6rem",
      align: "end",
      cell: (row) => <span className="text-ink-2">{row.postCount}</span>,
    },
  ];

  if (canManage) {
    columns.push({
      id: "actions",
      header: "",
      width: "3rem",
      align: "end",
      cell: (row) => <TagRowActions tag={row} canDelete={canManage} />,
    });
  }

  return (
    <>
      <PageHeader
        title="Post tags"
        description={`${tags.length.toLocaleString("en-GB")} ${tags.length === 1 ? "tag" : "tags"}.`}
        actions={
          <div className="flex items-center gap-3">
            <ButtonLink href="/admin/posts" variant="ghost" size="sm">
              Back to posts
            </ButtonLink>
            {canManage ? <NewTagForm /> : null}
          </div>
        }
      />

      <DataTable
        columns={columns}
        rows={tags}
        rowKey={(row) => row.id}
        caption="Post tags"
        empty={{
          title: "No tags yet",
          description: "Tags can also be created inline from a post's editor.",
        }}
      />
    </>
  );
}
