import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The dashboard read model — docs/06 section 2.
 *
 * **Most of this module needs a database, and it is not mocked here.** Four of
 * the five functions are a `count` or a `groupBy` and nothing else, so a test
 * with a stubbed Prisma client would assert that the stub was called with the
 * arguments the test itself wrote down — it would pass with the `where` clause
 * inverted and it would pass if the column were renamed. Those figures are
 * checked against real rows in `tests/e2e/dashboard.spec.ts`, which reads the
 * same database the screen reads.
 *
 * What is worth testing without one is the part that decides **what is asked
 * for**, because that is the permission boundary, and the part that decides
 * **whether there is anything to do**, because docs/06 section 2 wants that
 * block absent rather than empty and "absent" is easy to get subtly wrong.
 */
let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
  vi.resetModules();
});

afterAll(() => {
  process.env = previousEnv;
  vi.resetModules();
});

const dashboard = () => import("@/server/repositories/dashboard");
const permissions = () => import("@/server/auth/permissions");

/** An actor in the shape the guards hand to a page. */
function actor(name: string, granted: readonly string[]) {
  return { id: `user_${name}`, role: { id: `role_${name}`, name, permissions: [...granted] } };
}

async function roleNamed(name: string) {
  const { DEFAULT_ROLES } = await permissions();
  const role = DEFAULT_ROLES.find((candidate) => candidate.name === name);
  if (!role) throw new Error(`No seeded role called "${name}"`);
  return actor(name, role.permissions);
}

describe("dashboardScopeFor", () => {
  it("asks for everything on behalf of a Super Admin", async () => {
    const { dashboardScopeFor } = await dashboard();

    expect(dashboardScopeFor(await roleNamed("Super Admin"))).toEqual({
      pages: true,
      posts: true,
      media: true,
      users: true,
    });
  });

  it("does not ask for user counts on behalf of a Viewer", async () => {
    const { dashboardScopeFor } = await dashboard();

    // The Viewer role holds every `:view` key except `users:view` and
    // `audit:view`. The point of the scope is that a Viewer's request never
    // counts the suspended accounts — not that the card is hidden afterwards.
    expect(dashboardScopeFor(await roleNamed("Viewer"))).toEqual({
      pages: true,
      posts: true,
      media: true,
      users: false,
    });
  });

  it("asks for nothing on behalf of a Recruiter, who reads no content", async () => {
    const { dashboardScopeFor } = await dashboard();

    // Recruiter holds the lead permissions and `media:view`, and this is the
    // case that proves the dashboard is driven by permissions rather than by
    // a role name: it is the one seeded role whose dashboard is almost empty.
    expect(dashboardScopeFor(await roleNamed("Recruiter"))).toEqual({
      pages: false,
      posts: false,
      media: true,
      users: false,
    });
  });

  it("asks for nothing at all without an actor", async () => {
    const { dashboardScopeFor } = await dashboard();

    expect(dashboardScopeFor(null)).toEqual({
      pages: false,
      posts: false,
      media: false,
      users: false,
    });
  });

  it("ignores a permission key the application does not have", async () => {
    const { dashboardScopeFor } = await dashboard();

    // A hand-edited `permissions` column must not be able to invent a key.
    // `permissionsOf` drops it, and this is the screen that would otherwise
    // read "users:*" or "*" as access to everybody's account status.
    expect(dashboardScopeFor(actor("Tampered", ["*", "users:*", "pages:view"]))).toEqual({
      pages: true,
      posts: false,
      media: false,
      users: false,
    });
  });
});

describe("attentionFrom", () => {
  const nothing = { pages: null, posts: null, media: null, users: null };

  it("is empty when there is nothing to do, so the block is absent", async () => {
    const { attentionFrom } = await dashboard();

    expect(
      attentionFrom({
        pages: {
          total: 12,
          drafts: 0,
          published: 12,
          unpublishedChanges: 0,
          lastPublishedAt: new Date("2026-11-01T00:00:00.000Z"),
          addedThisWeek: 0,
        },
        posts: { total: 4, drafts: 0, published: 4, addedThisWeek: 0 },
        media: { total: 30, imagesWithoutAlt: 0, addedThisWeek: 0 },
        users: { active: 3, suspended: 0, addedThisWeek: 0 },
      }),
    ).toEqual([]);
  });

  it("is empty when every section was withheld", async () => {
    const { attentionFrom } = await dashboard();

    // A Recruiter sees no pages and no posts, and must not be told that work
    // they cannot reach is outstanding.
    expect(attentionFrom(nothing)).toEqual([]);
  });

  it("names the drafts, the unpublished edits and the missing alt text", async () => {
    const { attentionFrom } = await dashboard();

    const items = attentionFrom({
      ...nothing,
      pages: {
        total: 14,
        drafts: 3,
        published: 11,
        unpublishedChanges: 2,
        lastPublishedAt: new Date("2026-11-01T00:00:00.000Z"),
        addedThisWeek: 0,
      },
      posts: { total: 6, drafts: 4, published: 2, addedThisWeek: 0 },
      media: { total: 40, imagesWithoutAlt: 5, addedThisWeek: 0 },
    });

    expect(items.map((item) => [item.id, item.count])).toEqual([
      ["page-drafts", 3],
      ["page-changes", 2],
      ["post-drafts", 4],
      ["images-without-alt", 5],
    ]);
  });

  it("agrees with its own numbers about the plural", async () => {
    const { attentionFrom } = await dashboard();

    const [one] = attentionFrom({
      ...nothing,
      media: { total: 2, imagesWithoutAlt: 1, addedThisWeek: 0 },
    });
    const [many] = attentionFrom({
      ...nothing,
      media: { total: 9, imagesWithoutAlt: 4, addedThisWeek: 0 },
    });

    // "1 images have no alt text" is the tell-tale of a dashboard nobody read.
    expect(one?.label).toBe("image has no alt text");
    expect(many?.label).toBe("images have no alt text");
  });

  it("links only where there is a screen to open", async () => {
    const { attentionFrom } = await dashboard();

    const items = attentionFrom({
      ...nothing,
      pages: {
        total: 2,
        drafts: 1,
        published: 1,
        unpublishedChanges: 0,
        lastPublishedAt: null,
        addedThisWeek: 0,
      },
      media: { total: 3, imagesWithoutAlt: 2, addedThisWeek: 0 },
    });

    // The media library exists from this phase; the pages list is Phase 7, and
    // a link to a 404 is worse than a plain figure.
    expect(items.find((item) => item.id === "images-without-alt")?.href).toBe("/admin/media");
    expect(items.find((item) => item.id === "page-drafts")).not.toHaveProperty("href");
  });
});
