import type { Metadata } from "next";

import { CategoryRowActions } from "@/components/admin/posts/CategoryRowActions";
import { NewCategoryForm } from "@/components/admin/posts/NewCategoryForm";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader } from "@/components/admin/Shell";
import { ButtonLink } from "@/components/ui/Button";
import { can } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import { listPostCategories, type CategoryOption } from "@/server/repositories/posts";

export const instant = false;

export const metadata: Metadata = { title: "Post categories" };

/**
 * Categories — a plain list, no tree, no drag (the task brief's own call):
 * name, address, how many posts use it, and an order number edited through
 * the row's own Edit dialog rather than a drag handle. Gated by
 * `taxonomy:manage` — see `src/actions/post-taxonomy.ts`'s own comment on why
 * that key and not `posts:edit`.
 */
export default async function PostCategoriesPage() {
  const actor = await requireScreen("taxonomy:manage");
  const canManage = can(actor, "taxonomy:manage");

  const categories = await listPostCategories();

  const columns: Column<CategoryOption>[] = [
    { id: "name", header: "Name", cell: (row) => <span className="text-ink">{row.name}</span> },
    {
      id: "slug",
      header: "Address",
      cell: (row) => <span className="text-ink-2">/{row.slug}</span>,
    },
    {
      id: "sortOrder",
      header: "Order",
      width: "6rem",
      align: "end",
      secondary: true,
      cell: (row) => <span className="text-ink-2">{row.sortOrder}</span>,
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
      cell: (row) => <CategoryRowActions category={row} canDelete={canManage} />,
    });
  }

  return (
    <>
      <PageHeader
        title="Post categories"
        description={`${categories.length.toLocaleString("en-GB")} ${categories.length === 1 ? "category" : "categories"}.`}
        actions={
          <div className="flex items-center gap-3">
            <ButtonLink href="/admin/posts" variant="ghost" size="sm">
              Back to posts
            </ButtonLink>
            {canManage ? <NewCategoryForm /> : null}
          </div>
        }
      />

      <DataTable
        columns={columns}
        rows={categories}
        rowKey={(row) => row.id}
        caption="Post categories"
        empty={{
          title: "No categories yet",
          description: "Create one to start sorting posts into it.",
        }}
      />
    </>
  );
}
