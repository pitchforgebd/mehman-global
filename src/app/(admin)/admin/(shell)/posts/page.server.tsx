import type { Metadata } from "next";
import NextLink from "next/link";

import { NewPostForm } from "@/components/admin/posts/NewPostForm";
import { PostRowActions } from "@/components/admin/posts/PostRowActions";
import { ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { Field, Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { can } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import {
  listPostCategories,
  listPostTags,
  listPosts,
  type PostRow,
} from "@/server/repositories/posts";
import type { PostStatus } from "@/generated/prisma/client";

export const instant = false;

export const metadata: Metadata = { title: "Posts" };

/**
 * Every post, in one list — Phase 7b Stage 1, the blog's own version of
 * `pages/page.server.tsx`: filters as a plain GET form, paging as links, a
 * "New post" dialog, and plain links to the categories and tags screens from
 * the header — `nav.ts` already points at `/admin/posts` and is not this
 * stage's to touch, and those two screens have no sidebar entries of their
 * own on purpose (the task brief's own call).
 */
const PER_PAGE = 25;
const STATUSES: readonly PostStatus[] = ["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"];

type Search = {
  page?: string;
  q?: string;
  status?: string;
  categoryId?: string;
  tagId?: string;
};

export default async function PostsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const actor = await requireScreen("posts:view");
  const params = await searchParams;

  const canCreate = can(actor, "posts:create");
  const canDelete = can(actor, "posts:delete");
  const page = Number.parseInt(params.page ?? "1", 10);
  const status = STATUSES.find((candidate) => candidate === params.status);
  const q = params.q?.trim();

  const [result, categories, tags] = await Promise.all([
    listPosts({
      page: Number.isNaN(page) ? 1 : page,
      perPage: PER_PAGE,
      ...(q ? { q } : {}),
      ...(status ? { status } : {}),
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.tagId ? { tagId: params.tagId } : {}),
    }),
    listPostCategories(),
    listPostTags(),
  ]);

  const columns: Column<PostRow>[] = [
    {
      id: "title",
      header: "Title",
      cell: (row) => (
        <NextLink href={`/admin/posts/${row.id}`} className="font-medium text-ink hover:text-brand">
          {row.title}
        </NextLink>
      ),
    },
    {
      id: "categories",
      header: "Categories",
      secondary: true,
      cell: (row) =>
        row.categories.length > 0 ? (
          <span className="text-ink-2">
            {row.categories.map((category) => category.name).join(", ")}
          </span>
        ) : (
          <span className="text-ink-3">—</span>
        ),
    },
    {
      id: "author",
      header: "Author",
      width: "10rem",
      secondary: true,
      cell: (row) => <span className="text-ink-2">{row.author?.name ?? "—"}</span>,
    },
    {
      id: "status",
      header: "Status",
      width: "10rem",
      cell: (row) =>
        row.status === "PUBLISHED" ? (
          <StatusPill tone="success">Published</StatusPill>
        ) : row.status === "SCHEDULED" ? (
          <StatusPill tone="warning">Scheduled</StatusPill>
        ) : row.status === "ARCHIVED" ? (
          <StatusPill tone="neutral">Archived</StatusPill>
        ) : (
          <StatusPill tone="neutral">Draft</StatusPill>
        ),
    },
    {
      id: "updatedAt",
      header: "Updated",
      width: "10rem",
      secondary: true,
      cell: (row) => <RelativeTime value={row.updatedAt} className="text-ink-2" />,
    },
  ];

  if (canDelete) {
    columns.push({
      id: "actions",
      header: "",
      width: "3rem",
      align: "end",
      cell: (row) => <PostRowActions id={row.id} title={row.title} />,
    });
  }

  const query = (next: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, ...next })) {
      if (value) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/admin/posts?${text}` : "/admin/posts";
  };

  return (
    <>
      <PageHeader
        title="Posts"
        description={`${result.total.toLocaleString("en-GB")} ${result.total === 1 ? "post" : "posts"}.`}
        actions={
          <div className="flex items-center gap-3">
            <ButtonLink href="/admin/posts/categories" variant="secondary" size="sm">
              Categories
            </ButtonLink>
            <ButtonLink href="/admin/posts/tags" variant="secondary" size="sm">
              Tags
            </ButtonLink>
            {canCreate ? <NewPostForm /> : null}
          </div>
        }
      />

      <form method="get" className="mb-6 flex flex-wrap items-end gap-4">
        <Field id="q" label="Search" className="w-60">
          {(props) => (
            <Input
              {...props}
              name="q"
              type="search"
              placeholder="Title"
              defaultValue={params.q ?? ""}
            />
          )}
        </Field>

        <Field id="status" label="Status" className="w-40">
          {(props) => (
            <Select {...props} name="status" defaultValue={params.status ?? ""}>
              <option value="">Any status</option>
              <option value="DRAFT">Draft</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </Select>
          )}
        </Field>

        <Field id="categoryId" label="Category" className="w-48">
          {(props) => (
            <Select {...props} name="categoryId" defaultValue={params.categoryId ?? ""}>
              <option value="">Any category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="tagId" label="Tag" className="w-48">
          {(props) => (
            <Select {...props} name="tagId" defaultValue={params.tagId ?? ""}>
              <option value="">Any tag</option>
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <ButtonLink href="/admin/posts" variant="ghost" size="sm">
          Clear
        </ButtonLink>
      </form>

      <DataTable
        columns={columns}
        rows={result.rows}
        rowKey={(row) => row.id}
        caption="Posts, most recently updated first"
        empty={{
          title: "No post matches that",
          description: "Clear the filters, or create a new post.",
          action: (
            <ButtonLink href="/admin/posts" variant="secondary">
              Clear filters
            </ButtonLink>
          ),
        }}
      />

      {result.totalPages > 1 ? (
        <div className="mt-6">
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            hrefFor={(next) => query({ page: String(next) })}
          />
        </div>
      ) : null}
    </>
  );
}
