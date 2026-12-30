import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The redirects manager's validation — Phase 9b-1 Stage 2/3, docs/08 section
 * B5. `db` is replaced wholesale, same shape as `posts-service.test.ts`: the
 * subject is `createRedirect`/`updateRedirect`'s own rules (collision, loop,
 * chain), not Prisma.
 */
const { db } = vi.hoisted(() => ({
  db: {
    page: { findUnique: vi.fn() },
    post: { findUnique: vi.fn() },
    postCategory: { findUnique: vi.fn() },
    redirect: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

vi.mock("@/server/db", () => ({ db }));

let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterEach(() => {
  vi.clearAllMocks();
  process.env = previousEnv;
});

const service = () => import("@/server/seo/redirects");

/** No existing redirect row, no live page/post/category — the common case. */
function nothingLive() {
  db.redirect.findUnique.mockResolvedValue(null);
  db.page.findUnique.mockResolvedValue(null);
  db.post.findUnique.mockResolvedValue(null);
  db.postCategory.findUnique.mockResolvedValue(null);
}

describe("createRedirect", () => {
  it("refuses a fromPath that is a real, live page", async () => {
    nothingLive();
    db.page.findUnique.mockResolvedValue({ id: "page_1" });
    db.redirect.findMany.mockResolvedValue([]);

    const { createRedirect } = await service();
    const result = await createRedirect({
      fromPath: "/about-us",
      toPath: "/new-about",
      statusCode: 301,
      isActive: true,
      note: null,
    });

    expect(result.ok).toBe(false);
    expect(db.redirect.create).not.toHaveBeenCalled();
  });

  it("stores an address the way the proxy sees it, or it would never match", async () => {
    nothingLive();
    db.redirect.findMany.mockResolvedValue([]);
    db.redirect.create.mockResolvedValue({ id: "r1" });
    const { createRedirect } = await service();
    await createRedirect({
      fromPath: "/Old-Page/আমাদের/",
      toPath: "/new?ref=1#top",
      statusCode: 301,
      isActive: true,
      note: null,
    });
    expect(db.redirect.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          fromPath: `/old-page/${encodeURIComponent("আমাদের").toLowerCase()}`,
          toPath: "/new",
        }),
      }),
    );
  });

  it("refuses an address the website answers itself, such as /team", async () => {
    nothingLive();
    db.redirect.findMany.mockResolvedValue([]);
    const { createRedirect } = await service();
    const result = await createRedirect({
      fromPath: "/team",
      toPath: "/about-us",
      statusCode: 301,
      isActive: true,
      note: null,
    });
    expect(result.ok).toBe(false);
  });

  it("refuses a direct loop (fromPath === toPath)", async () => {
    nothingLive();
    db.redirect.findMany.mockResolvedValue([]);

    const { createRedirect } = await service();
    const result = await createRedirect({
      fromPath: "/old",
      toPath: "/old",
      statusCode: 301,
      isActive: true,
      note: null,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/loop/i);
  });

  it("refuses an indirect loop through another active redirect", async () => {
    nothingLive();
    // /b already redirects to /a — saving /a -> /b would loop them together.
    db.redirect.findMany.mockResolvedValue([{ id: "r_b", fromPath: "/b", toPath: "/a" }]);

    const { createRedirect } = await service();
    const result = await createRedirect({
      fromPath: "/a",
      toPath: "/b",
      statusCode: 301,
      isActive: true,
      note: null,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/loop/i);
  });

  it("allows 410 Gone even when toPath is empty-ish, and skips the loop check", async () => {
    nothingLive();
    db.redirect.findMany.mockResolvedValue([]);
    db.redirect.create.mockResolvedValue({
      id: "r_1",
      fromPath: "/gone",
      toPath: "/gone",
      statusCode: 410,
      isActive: true,
      note: null,
      createdAt: new Date(),
      hits: 0,
      lastHitAt: null,
    });

    const { createRedirect } = await service();
    // toPath === fromPath would be a loop for a real redirect, but 410 never
    // sends anyone anywhere, so the same-path shape is not a loop here.
    const result = await createRedirect({
      fromPath: "/gone",
      toPath: "/gone",
      statusCode: 410,
      isActive: true,
      note: null,
    });

    expect(result.ok).toBe(true);
  });

  it("warns on a chain through another active redirect and names the final stop", async () => {
    nothingLive();
    // /mid already redirects to /final — pointing /start at /mid chains.
    db.redirect.findMany.mockResolvedValue([{ id: "r_mid", fromPath: "/mid", toPath: "/final" }]);
    db.redirect.create.mockResolvedValue({
      id: "r_start",
      fromPath: "/start",
      toPath: "/mid",
      statusCode: 301,
      isActive: true,
      note: null,
      createdAt: new Date(),
      hits: 0,
      lastHitAt: null,
    });

    const { createRedirect } = await service();
    const result = await createRedirect({
      fromPath: "/start",
      toPath: "/mid",
      statusCode: 301,
      isActive: true,
      note: null,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.chainWarning).not.toBeNull();
      expect(result.data.finalPath).toBe("/final");
    }
  });

  it("refuses a fromPath already taken by another redirect", async () => {
    db.redirect.findUnique.mockResolvedValue({ id: "existing_row" });
    db.page.findUnique.mockResolvedValue(null);
    db.post.findUnique.mockResolvedValue(null);
    db.postCategory.findUnique.mockResolvedValue(null);

    const { createRedirect } = await service();
    const result = await createRedirect({
      fromPath: "/already-redirected",
      toPath: "/somewhere",
      statusCode: 301,
      isActive: true,
      note: null,
    });

    expect(result.ok).toBe(false);
    expect(db.redirect.create).not.toHaveBeenCalled();
  });

  it("treats an absolute https:// toPath as never looping or chaining", async () => {
    nothingLive();
    db.redirect.findMany.mockResolvedValue([]);
    db.redirect.create.mockResolvedValue({
      id: "r_ext",
      fromPath: "/old-campaign",
      toPath: "https://example.org/landing",
      statusCode: 301,
      isActive: true,
      note: null,
      createdAt: new Date(),
      hits: 0,
      lastHitAt: null,
    });

    const { createRedirect } = await service();
    const result = await createRedirect({
      fromPath: "/old-campaign",
      toPath: "https://example.org/landing",
      statusCode: 301,
      isActive: true,
      note: null,
    });

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.chainWarning).toBeNull();
  });
});

describe("CSV import/export", () => {
  it("round-trips a redirect through export and import", async () => {
    const row = {
      id: "r_1",
      fromPath: "/old",
      toPath: "/new",
      statusCode: 301,
      isActive: true,
      hits: 3,
      lastHitAt: null,
      note: "moved during the Phase 9b-1 reshuffle",
      createdAt: new Date(),
    };
    db.redirect.findMany.mockResolvedValue([row]);

    const { exportRedirectsCsv, importRedirectsCsv } = await service();
    const csv = await exportRedirectsCsv();

    expect(csv).toContain("/old");
    expect(csv).toContain("/new");

    // Re-importing the same file updates the existing row (fromPath matches)
    // rather than creating a duplicate.
    nothingLive();
    // Two lookups find the same row: `importRedirectsCsv`'s own existence
    // check, then `updateRedirect`'s internal one.
    db.redirect.findUnique
      .mockResolvedValueOnce({ id: "r_1" })
      .mockResolvedValueOnce({ id: "r_1" });
    db.redirect.update.mockResolvedValue({ ...row });
    db.redirect.findMany.mockResolvedValue([]);

    const result = await importRedirectsCsv(csv);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.created).toBe(0);
      expect(result.data.updated).toBe(1);
      expect(result.data.errors).toHaveLength(0);
    }
  });

  it("reports a malformed CSV row by number rather than throwing", async () => {
    const { importRedirectsCsv } = await service();
    const result = await importRedirectsCsv("From,To,Status,Active,Note\n/only-one-field\n");

    expect(result.ok).toBe(false);
  });
});
