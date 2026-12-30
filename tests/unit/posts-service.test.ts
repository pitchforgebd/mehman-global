import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The posts service — Phase 7b Stage 1, docs/04 section 7.
 *
 * Same shape as `tests/unit/menus-service.test.ts`: `db` and `publishContent`
 * are replaced wholesale, because the subject is `updatePost`'s own rules,
 * not Prisma or MySQL. The one that matters most is the revision count —
 * saving while the resulting status is `PUBLISHED` must create exactly one
 * `PostRevision`, and saving while it stays `DRAFT`/`SCHEDULED` must create
 * none — so most of this file is built around proving that in both
 * directions, plus the slug, join-table and reading-time rules the same
 * function also owns.
 */
const { db, publishContent } = vi.hoisted(() => ({
  db: {
    post: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    redirect: { upsert: vi.fn(), updateMany: vi.fn() },
    postCategoryOnPost: { deleteMany: vi.fn(), createMany: vi.fn() },
    postTagOnPost: { deleteMany: vi.fn(), createMany: vi.fn() },
    postRevision: { create: vi.fn(), findUnique: vi.fn() },
    $transaction: vi.fn(),
  },
  publishContent: vi.fn(),
}));

vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/cache/publish", () => ({ publishContent }));

let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterEach(() => {
  vi.clearAllMocks();
  process.env = previousEnv;
});

const service = () => import("@/server/services/posts");

/**
 * The transaction callback the real `updatePost`/`restorePostRevision` pass
 * to `db.$transaction` — a function, not an array of operations (unlike
 * `menus.ts`'s). The fake runs it against this same `db`, since none of the
 * sub-calls inside it (`tx.post.update`, …) need a separate identity from the
 * top-level mocks above for what these tests assert.
 */
function runTransactions() {
  db.$transaction.mockImplementation(async (callback: (tx: typeof db) => Promise<unknown>) =>
    callback(db),
  );
}

const DOC = (words: number) => ({
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: Array(words).fill("word").join(" ") }] },
  ],
});

const BASE_INPUT = {
  id: "post_1",
  title: "A welding update",
  slug: "a-welding-update",
  excerpt: null,
  coverId: null,
  body: DOC(10),
  categoryIds: ["cat_1"],
  tagIds: ["tag_1"],
  authorId: null,
  bylineName: null,
  bylineRole: null,
  actorId: "usr_1",
} as const;

/* ── create ─────────────────────────────────────────────────────────────── */

describe("createPost", () => {
  it("suggests a slug from the title and makes it unique", async () => {
    const { createPost } = await service();

    // "a-welding-update" is taken; "-2" is free.
    db.post.findUnique.mockResolvedValueOnce({ id: "post_other" }).mockResolvedValueOnce(null);
    db.post.create.mockResolvedValue({ id: "post_new", slug: "a-welding-update-2" });

    const result = await createPost({ title: "A Welding Update" });

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.slug).toBe("a-welding-update-2");
    expect(db.post.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ slug: "a-welding-update-2" }),
      }),
    );
  });

  it("refuses an empty title without touching the database", async () => {
    const { createPost } = await service();

    const result = await createPost({ title: "   " });

    expect(result.ok).toBe(false);
    expect(db.post.create).not.toHaveBeenCalled();
  });
});

/* ── the save that doubles as publish ──────────────────────────────────── */

describe("updatePost", () => {
  it("switches off a redirect away from the address a post takes back", async () => {
    const { updatePost } = await service();
    runTransactions();
    db.post.findUnique
      .mockResolvedValueOnce({ slug: "moved", status: "PUBLISHED", publishedAt: new Date() })
      .mockResolvedValueOnce(null);

    await updatePost({ ...BASE_INPUT, slug: "home-again", status: "PUBLISHED", publishedAt: null });

    expect(db.redirect.updateMany).toHaveBeenCalledWith({
      where: { fromPath: "/blog/home-again" },
      data: { isActive: false },
    });
    expect(db.redirect.upsert).toHaveBeenCalled();
  });

  it("tells the site when a scheduled post that is already showing changes", async () => {
    const { updatePost } = await service();
    runTransactions();
    const live = { slug: BASE_INPUT.slug, status: "SCHEDULED", publishedAt: new Date(0) };
    db.post.findUnique.mockResolvedValue(live);

    await updatePost({ ...BASE_INPUT, status: "DRAFT", publishedAt: null });

    expect(publishContent).toHaveBeenCalledWith(["posts"]);
  });

  it("refuses a slug already used by another post, before any write", async () => {
    const { updatePost } = await service();
    db.post.findUnique
      .mockResolvedValueOnce({ slug: "old-slug", status: "DRAFT", publishedAt: null }) // current
      .mockResolvedValueOnce({ id: "post_other" }); // slug taken

    const result = await updatePost({
      ...BASE_INPUT,
      slug: "someone-elses-slug",
      status: "DRAFT",
      publishedAt: null,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("already in use");
    expect(db.$transaction).not.toHaveBeenCalled();
    expect(publishContent).not.toHaveBeenCalled();
  });

  it("refuses SCHEDULED with no publish date", async () => {
    const { updatePost } = await service();
    db.post.findUnique.mockResolvedValueOnce({
      slug: BASE_INPUT.slug,
      status: "DRAFT",
      publishedAt: null,
    });

    const result = await updatePost({ ...BASE_INPUT, status: "SCHEDULED", publishedAt: null });

    expect(result.ok).toBe(false);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("recomputes reading time from the body on every save", async () => {
    const { updatePost } = await service();
    runTransactions();
    db.post.findUnique.mockResolvedValueOnce({
      slug: BASE_INPUT.slug,
      status: "DRAFT",
      publishedAt: null,
    });

    // 450 words at 200 wpm rounds up to 3 minutes.
    await updatePost({ ...BASE_INPUT, body: DOC(450), status: "DRAFT", publishedAt: null });

    expect(db.post.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ readingMins: 3 }) }),
    );
  });

  it("replaces the category and tag join rows wholesale", async () => {
    const { updatePost } = await service();
    runTransactions();
    db.post.findUnique.mockResolvedValueOnce({
      slug: BASE_INPUT.slug,
      status: "DRAFT",
      publishedAt: null,
    });

    await updatePost({
      ...BASE_INPUT,
      categoryIds: ["cat_1", "cat_2"],
      tagIds: ["tag_1"],
      status: "DRAFT",
      publishedAt: null,
    });

    expect(db.postCategoryOnPost.deleteMany).toHaveBeenCalledWith({
      where: { postId: BASE_INPUT.id },
    });
    expect(db.postCategoryOnPost.createMany).toHaveBeenCalledWith({
      data: [
        { postId: BASE_INPUT.id, categoryId: "cat_1" },
        { postId: BASE_INPUT.id, categoryId: "cat_2" },
      ],
    });
    expect(db.postTagOnPost.deleteMany).toHaveBeenCalledWith({ where: { postId: BASE_INPUT.id } });
    expect(db.postTagOnPost.createMany).toHaveBeenCalledWith({
      data: [{ postId: BASE_INPUT.id, tagId: "tag_1" }],
    });
  });

  it("skips createMany entirely when every category and tag was removed", async () => {
    const { updatePost } = await service();
    runTransactions();
    db.post.findUnique.mockResolvedValueOnce({
      slug: BASE_INPUT.slug,
      status: "DRAFT",
      publishedAt: null,
    });

    await updatePost({
      ...BASE_INPUT,
      categoryIds: [],
      tagIds: [],
      status: "DRAFT",
      publishedAt: null,
    });

    expect(db.postCategoryOnPost.deleteMany).toHaveBeenCalled();
    expect(db.postCategoryOnPost.createMany).not.toHaveBeenCalled();
    expect(db.postTagOnPost.createMany).not.toHaveBeenCalled();
  });

  /* ── the test that matters most ──────────────────────────────────────── */

  it("saving while PUBLISHED creates exactly one new PostRevision and publishes", async () => {
    const { updatePost } = await service();
    runTransactions();
    db.post.findUnique.mockResolvedValueOnce({
      slug: BASE_INPUT.slug,
      status: "DRAFT",
      publishedAt: null,
    });
    db.postRevision.create.mockResolvedValue({ id: "rev_1" });

    const result = await updatePost({ ...BASE_INPUT, status: "PUBLISHED", publishedAt: null });

    expect(result.ok).toBe(true);
    expect(db.postRevision.create).toHaveBeenCalledTimes(1);
    expect(db.postRevision.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ postId: BASE_INPUT.id, createdById: "usr_1" }),
      }),
    );
    expect(db.post.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "PUBLISHED" }) }),
    );
    expect(publishContent).toHaveBeenCalledTimes(1);
    expect(publishContent).toHaveBeenCalledWith(["posts"]);
  });

  it("saving a draft that stays DRAFT creates no revision and does not publish", async () => {
    const { updatePost } = await service();
    runTransactions();
    db.post.findUnique.mockResolvedValueOnce({
      slug: BASE_INPUT.slug,
      status: "DRAFT",
      publishedAt: null,
    });

    const result = await updatePost({ ...BASE_INPUT, status: "DRAFT", publishedAt: null });

    expect(result.ok).toBe(true);
    expect(db.postRevision.create).not.toHaveBeenCalled();
    expect(publishContent).not.toHaveBeenCalled();
  });

  it("saving a draft that becomes SCHEDULED creates no revision and does not publish", async () => {
    const { updatePost } = await service();
    runTransactions();
    db.post.findUnique.mockResolvedValueOnce({
      slug: BASE_INPUT.slug,
      status: "DRAFT",
      publishedAt: null,
    });

    const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const result = await updatePost({ ...BASE_INPUT, status: "SCHEDULED", publishedAt: future });

    expect(result.ok).toBe(true);
    expect(db.postRevision.create).not.toHaveBeenCalled();
    expect(publishContent).not.toHaveBeenCalled();
    expect(db.post.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ publishedAt: future }) }),
    );
  });

  it("editing an already-published post creates a second revision, not a replacement of the first", async () => {
    const { updatePost } = await service();
    runTransactions();
    const wasPublishedAt = new Date("2026-01-01T00:00:00.000Z");
    db.post.findUnique.mockResolvedValueOnce({
      slug: BASE_INPUT.slug,
      status: "PUBLISHED",
      publishedAt: wasPublishedAt,
    });
    db.postRevision.create.mockResolvedValue({ id: "rev_2" });

    const result = await updatePost({ ...BASE_INPUT, status: "PUBLISHED", publishedAt: null });

    expect(result.ok).toBe(true);
    expect(db.postRevision.create).toHaveBeenCalledTimes(1);
    // Staying `PUBLISHED` keeps the original `publishedAt` — unlike a page's
    // separate Publish button, this one save is also every later typo fix,
    // and resetting the date on each would reorder the post to the top of
    // the blog's reverse-chronological list for an edit nobody would call
    // "publishing it again."
    const updateCall = db.post.update.mock.calls[0]?.[0] as { data: { publishedAt: Date } };
    expect(updateCall.data.publishedAt.getTime()).toBe(wasPublishedAt.getTime());
    expect(publishContent).toHaveBeenCalledWith(["posts"]);
  });

  it("a first publish (DRAFT or SCHEDULED to PUBLISHED) does set publishedAt to now", async () => {
    const { updatePost } = await service();
    runTransactions();
    db.post.findUnique.mockResolvedValueOnce({
      slug: BASE_INPUT.slug,
      status: "DRAFT",
      publishedAt: null,
    });
    db.postRevision.create.mockResolvedValue({ id: "rev_1" });

    const before = Date.now();
    const result = await updatePost({ ...BASE_INPUT, status: "PUBLISHED", publishedAt: null });

    expect(result.ok).toBe(true);
    const updateCall = db.post.update.mock.calls[0]?.[0] as { data: { publishedAt: Date } };
    expect(updateCall.data.publishedAt.getTime()).toBeGreaterThanOrEqual(before);
  });

  /* ── the judgment call beyond the brief's literal wording ───────────── */

  it("moving a published post back to DRAFT still invalidates the public cache, with no new revision", async () => {
    const { updatePost } = await service();
    runTransactions();
    db.post.findUnique.mockResolvedValueOnce({
      slug: BASE_INPUT.slug,
      status: "PUBLISHED",
      publishedAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const result = await updatePost({ ...BASE_INPUT, status: "DRAFT", publishedAt: null });

    expect(result.ok).toBe(true);
    // Something public did change — a page a visitor could read now 404s —
    // so the cache still has to be told, even though nothing here is a
    // publish in the sense that mints a revision.
    expect(db.postRevision.create).not.toHaveBeenCalled();
    expect(publishContent).toHaveBeenCalledWith(["posts"]);
    expect(db.post.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ publishedAt: null }) }),
    );
  });
});

/* ── delete ─────────────────────────────────────────────────────────────── */

describe("deletePost", () => {
  it("removes the row and publishes", async () => {
    const { deletePost } = await service();
    db.post.findUnique.mockResolvedValueOnce({ id: "post_1", title: "Gone" });

    const result = await deletePost("post_1");

    expect(result.ok).toBe(true);
    expect(db.post.delete).toHaveBeenCalledWith({ where: { id: "post_1" } });
    expect(publishContent).toHaveBeenCalledWith(["posts"]);
  });

  it("refuses a post that does not exist, with nothing written", async () => {
    const { deletePost } = await service();
    db.post.findUnique.mockResolvedValueOnce(null);

    const result = await deletePost("post_gone");

    expect(result.ok).toBe(false);
    expect(db.post.delete).not.toHaveBeenCalled();
    expect(publishContent).not.toHaveBeenCalled();
  });
});

/* ── restoring a revision ──────────────────────────────────────────────── */

describe("restorePostRevision", () => {
  const SNAPSHOT = {
    title: "Earlier title",
    slug: "should-be-ignored",
    excerpt: "Earlier excerpt",
    coverId: "media_old",
    body: DOC(20),
    categoryIds: ["cat_old"],
    tagIds: ["tag_old"],
    authorId: "usr_old",
    bylineName: "Old byline",
    bylineRole: "Old role",
  };

  it("copies the snapshot's content back onto the draft and does not publish a DRAFT post", async () => {
    const { restorePostRevision } = await service();
    runTransactions();
    db.post.findUnique.mockResolvedValueOnce({ status: "DRAFT", slug: "current-slug" });
    db.postRevision.findUnique.mockResolvedValueOnce({ postId: "post_1", snapshot: SNAPSHOT });

    const result = await restorePostRevision("post_1", "rev_1", "usr_actor");

    expect(result.ok).toBe(true);
    expect(db.post.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          title: "Earlier title",
          excerpt: "Earlier excerpt",
          coverId: "media_old",
          authorId: "usr_old",
          bylineName: "Old byline",
          bylineRole: "Old role",
        }),
      }),
    );
    // Slug, status and publishedAt are workflow, not content — left alone,
    // the same as `pages.ts`'s `restoreRevision` leaves a page's own status.
    const updateCall = db.post.update.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect(updateCall.data).not.toHaveProperty("slug");
    expect(updateCall.data).not.toHaveProperty("status");
    expect(updateCall.data).not.toHaveProperty("publishedAt");

    expect(db.postCategoryOnPost.createMany).toHaveBeenCalledWith({
      data: [{ postId: "post_1", categoryId: "cat_old" }],
    });
    expect(db.postTagOnPost.createMany).toHaveBeenCalledWith({
      data: [{ postId: "post_1", tagId: "tag_old" }],
    });
    // Nothing public was reading a DRAFT post's row, so there is nothing to
    // invalidate and no new revision for a restore that is not itself live.
    expect(publishContent).not.toHaveBeenCalled();
    expect(db.postRevision.create).not.toHaveBeenCalled();
  });

  it("restoring a PUBLISHED post takes effect immediately: a new revision, and publishContent", async () => {
    const { restorePostRevision } = await service();
    runTransactions();
    db.post.findUnique.mockResolvedValueOnce({ status: "PUBLISHED", slug: "current-slug" });
    db.postRevision.findUnique.mockResolvedValueOnce({ postId: "post_1", snapshot: SNAPSHOT });
    db.postRevision.create.mockResolvedValue({ id: "rev_new" });

    const result = await restorePostRevision("post_1", "rev_1", "usr_actor");

    expect(result.ok).toBe(true);
    // A post has no draft separate from its live row (unlike a page): the
    // row this just wrote to is the one `loadPostBySlug` reads, so calling
    // this "not published" the way pages' restore is would only be true
    // until some other published post's save bumped the same cache tag —
    // the D-108 failure shape, reachable here a different way.
    expect(db.postRevision.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ postId: "post_1", createdById: "usr_actor" }),
      }),
    );
    expect(publishContent).toHaveBeenCalledWith(["posts"]);
  });

  it("refuses a revision that belongs to a different post", async () => {
    const { restorePostRevision } = await service();
    db.post.findUnique.mockResolvedValueOnce({ status: "DRAFT", slug: "current-slug" });
    db.postRevision.findUnique.mockResolvedValueOnce({ postId: "post_other", snapshot: {} });

    const result = await restorePostRevision("post_1", "rev_1", null);

    expect(result.ok).toBe(false);
    expect(db.post.update).not.toHaveBeenCalled();
  });

  it("refuses a revision id that does not exist", async () => {
    const { restorePostRevision } = await service();
    db.post.findUnique.mockResolvedValueOnce({ status: "DRAFT", slug: "current-slug" });
    db.postRevision.findUnique.mockResolvedValueOnce(null);

    const result = await restorePostRevision("post_1", "rev_gone", null);

    expect(result.ok).toBe(false);
    expect(db.post.update).not.toHaveBeenCalled();
  });

  it("refuses when the post itself no longer exists", async () => {
    const { restorePostRevision } = await service();
    db.post.findUnique.mockResolvedValueOnce(null);
    db.postRevision.findUnique.mockResolvedValueOnce({ postId: "post_1", snapshot: SNAPSHOT });

    const result = await restorePostRevision("post_1", "rev_1", null);

    expect(result.ok).toBe(false);
    expect(db.post.update).not.toHaveBeenCalled();
  });
});
