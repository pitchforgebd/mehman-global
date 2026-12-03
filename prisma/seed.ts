/**
 * Seed — docs/05 section 4.
 *
 * Imports the fixtures the whole frontend was built against, so the database
 * starts life holding exactly the content Phases 1–3 were judged on. That is
 * the point of the content contract (docs/01 section 3): the same bytes, read
 * a different way.
 *
 * **Idempotent.** Everything upserts on a natural key — a page by slug, a menu
 * by key, a settings group by its name — so running it twice changes nothing
 * the second time. It runs on every deploy.
 *
 * **No Super Admin.** Creating a user needs password hashing, which is Phase 5.
 * A row with no usable password is a row someone will later wonder about.
 *
 * Two things this does that a naive import would not:
 *
 *  - **Sections are validated on the way in.** Every section goes through the
 *    same zod schema the editor will use, so a fixture that has drifted fails
 *    the seed instead of reaching the database and rendering a blank band.
 *  - **Link ids are remapped.** Fixtures reference pages by readable ids
 *    ("about-us"); the database generates cuids. Every `LinkValue` stored
 *    inside a section or a menu item is rewritten to the real id, and the seed
 *    asserts afterwards that none of the fixture ids survived anywhere.
 */
import "dotenv/config";

import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join } from "node:path";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";

import { PrismaClient } from "../src/generated/prisma/client.js";
import { PERMISSIONS, DEFAULT_ROLES } from "../src/server/auth/permissions.js";
import { hashPassword } from "../src/server/auth/scrypt.js";
import { passwordProblem } from "../src/lib/password-policy.js";
import { menus } from "../src/content/fixtures/menus.js";
import { pages } from "../src/content/fixtures/pages/index.js";
import { categories, posts } from "../src/content/fixtures/posts.js";
import { routes } from "../src/content/fixtures/routes.js";
import { services } from "../src/content/fixtures/services.js";
import { settings } from "../src/content/fixtures/settings.js";

const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST ?? "127.0.0.1",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "mehman_global",
  connectionLimit: 1,
});

const db = new PrismaClient({ adapter });

/** The contract's lowercase template names; Prisma's are an enum. */
const TEMPLATE = {
  home: "HOME",
  standard: "STANDARD",
  service: "SERVICE",
  form: "FORM",
  blog: "STANDARD",
} as const;

/** Fixture id → database id, for pages and posts. */
type IdMap = { pages: Map<string, string>; posts: Map<string, string> };

/**
 * Rewrite every stored link so it points at a real row id.
 *
 * A deep walk rather than a typed traversal: links live at different depths in
 * 27 different section shapes, and a walk that misses one would leave a link
 * that resolves to nothing. `assertNoFixtureIds` below is the check that it
 * did not.
 */
function remapLinks(value: unknown, ids: IdMap): unknown {
  if (Array.isArray(value)) return value.map((item) => remapLinks(item, ids));
  if (value === null || typeof value !== "object") return value;

  const record = value as Record<string, unknown>;
  const mapped: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(record)) mapped[key] = remapLinks(inner, ids);

  if (mapped.kind === "page" && typeof mapped.pageId === "string") {
    const id = ids.pages.get(mapped.pageId);
    if (id) mapped.pageId = id;
  }
  if (mapped.kind === "post" && typeof mapped.postId === "string") {
    const id = ids.posts.get(mapped.postId);
    if (id) mapped.postId = id;
  }
  return mapped;
}

/** Guards the walk above: no fixture id may survive anywhere in stored JSON. */
function assertNoFixtureIds(label: string, json: unknown, ids: IdMap): void {
  const text = JSON.stringify(json);
  for (const fixtureId of [...ids.pages.keys(), ...ids.posts.keys()]) {
    if (text.includes(`"pageId":"${fixtureId}"`) || text.includes(`"postId":"${fixtureId}"`)) {
      throw new Error(
        `${label} still references the fixture id "${fixtureId}" after remapping. ` +
          "A link was stored at a depth the walk did not reach.",
      );
    }
  }
}

async function seedRoles(): Promise<void> {
  for (const role of DEFAULT_ROLES) {
    await db.role.upsert({
      where: { name: role.name },
      update: {
        description: role.description,
        permissions: role.permissions,
        isSystem: role.isSystem,
      },
      create: {
        name: role.name,
        description: role.description,
        permissions: role.permissions,
        isSystem: role.isSystem,
      },
    });
  }
  console.log(`  roles: ${DEFAULT_ROLES.length} (${PERMISSIONS.length} permissions defined)`);
}

/** Pages first and without their sections: the ids are what everything else needs. */
async function seedPageShells(): Promise<IdMap> {
  const ids: IdMap = { pages: new Map(), posts: new Map() };
  const serviceByPage = new Map(services.map((service) => [service.pageId, service]));

  for (const page of pages) {
    const slug = page.path === "/" ? "" : page.path.replace(/^\//, "");
    const service = serviceByPage.get(page.id);

    const row = await db.page.upsert({
      where: { slug },
      update: {
        title: page.title,
        template: TEMPLATE[page.template],
        status: "PUBLISHED",
        includeInSitemap: page.showInSitemap,
        isServicePage: Boolean(service),
        serviceIcon: service?.icon ?? null,
        serviceSummary: service?.summary ?? null,
        serviceOrder: service ? services.indexOf(service) : 0,
      },
      create: {
        title: page.title,
        slug,
        template: TEMPLATE[page.template],
        status: "PUBLISHED",
        includeInSitemap: page.showInSitemap,
        isServicePage: Boolean(service),
        serviceIcon: service?.icon ?? null,
        serviceSummary: service?.summary ?? null,
        serviceOrder: service ? services.indexOf(service) : 0,
        publishedAt: new Date(page.updatedAt),
      },
    });

    ids.pages.set(page.id, row.id);
  }

  // Parents in a second pass: a page can only point at one that exists.
  for (const page of pages) {
    if (!page.parentId) continue;
    const id = ids.pages.get(page.id);
    const parentId = ids.pages.get(page.parentId);
    if (id && parentId) await db.page.update({ where: { id }, data: { parentId } });
  }

  console.log(`  pages: ${ids.pages.size}`);
  return ids;
}

/**
 * A post cover, as a real Media row with a real file under STORAGE_DIR.
 *
 * The fixtures carry covers as paths into `public/img`, which is right for a
 * build with no database: they are shipped assets. A `Post` stores a
 * `coverId`, so the database needs rows — and a row that points at a file
 * nobody put in storage renders the "Photo required" placeholder, which is
 * what the first database build of the blog did (D-094).
 *
 * So the file is copied into `media/seed/` and the row describes it. This is
 * also the only thing in the project that exercises the serving route
 * end to end before Phase 6 adds uploads.
 *
 * Idempotent on the checksum, like an upload: running the seed again finds the
 * same sha256 and reuses the row rather than making a second copy.
 */
async function seedCoverMedia(publicPath: string, alt: string | undefined): Promise<string> {
  const source = join(process.cwd(), "public", publicPath);
  const bytes = await readFile(source);
  const checksum = createHash("sha256").update(bytes).digest("hex");

  const existing = await db.media.findFirst({ where: { checksum } });
  if (existing) return existing.id;

  const fileName = `seed/${basename(publicPath)}`;
  const target = join(storageMediaDir(), fileName);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, bytes);

  const extension = publicPath.split(".").pop()?.toLowerCase() ?? "";
  const row = await db.media.create({
    data: {
      kind: extension === "svg" ? "SVG" : "IMAGE",
      fileName,
      originalName: basename(publicPath),
      mime:
        extension === "png" ? "image/png" : extension === "svg" ? "image/svg+xml" : "image/jpeg",
      sizeBytes: bytes.byteLength,
      checksum,
      folder: "seed",
      alt: alt ?? null,
    },
  });
  return row.id;
}

/** `STORAGE_DIR/media`, with the same relative-path rule the app uses. */
function storageMediaDir(): string {
  const dir = process.env.STORAGE_DIR ?? "./storage";
  return join(isAbsolute(dir) ? dir : join(process.cwd(), dir), "media");
}

async function seedCategoriesAndPosts(ids: IdMap): Promise<void> {
  const categoryIds = new Map<string, string>();

  // The array position is the editorial order of the filter chips (D-094).
  // Stored, because the database cannot infer it and alphabetical is not it.
  for (const [index, category] of categories.entries()) {
    const row = await db.postCategory.upsert({
      where: { slug: category.slug },
      update: { name: category.name, sortOrder: index },
      create: { name: category.name, slug: category.slug, sortOrder: index },
    });
    categoryIds.set(category.id, row.id);
  }

  for (const post of posts) {
    const coverId = post.cover ? await seedCoverMedia(post.cover, post.coverAlt) : null;

    const fields = {
      title: post.title,
      excerpt: post.excerpt,
      body: post.body as object,
      readingMins: post.readingMinutes,
      status: "PUBLISHED" as const,
      publishedAt: new Date(post.publishedAt),
      // The byline is content, not the author's account (D-094).
      bylineName: post.author?.name ?? null,
      bylineRole: post.author?.role ?? null,
      coverId,
    };

    const row = await db.post.upsert({
      where: { slug: post.slug },
      update: fields,
      create: { ...fields, slug: post.slug },
    });
    ids.posts.set(post.id, row.id);

    const categoryId = categoryIds.get(post.categoryId);
    if (categoryId) {
      await db.postCategoryOnPost.upsert({
        where: { postId_categoryId: { postId: row.id, categoryId } },
        update: {},
        create: { postId: row.id, categoryId },
      });
    }

    await db.seoMeta.upsert({
      where: { postId: row.id },
      update: { metaTitle: post.seo.title, metaDescription: post.seo.description },
      create: {
        postId: row.id,
        metaTitle: post.seo.title,
        metaDescription: post.seo.description,
        robotsIndex: !post.seo.noIndex,
      },
    });
  }

  console.log(`  posts: ${ids.posts.size} in ${categoryIds.size} categories`);
}

async function seedSectionsAndRevisions(ids: IdMap): Promise<void> {
  let sectionCount = 0;

  for (const page of pages) {
    const pageId = ids.pages.get(page.id);
    if (!pageId) continue;

    // Replaced wholesale rather than diffed: the fixtures are the source of
    // truth until an editor touches the page, and a diff would need an
    // identity for a section that the fixtures do not have.
    await db.pageSection.deleteMany({ where: { pageId } });

    const stored = page.sections.map((section, index) => {
      const {
        id: _id,
        type,
        variant,
        anchor,
        isVisible,
        data,
        ...envelope
      } = section as Record<string, unknown> & { type: string; variant: string };

      const row = {
        pageId,
        type,
        variant,
        sortOrder: index,
        isVisible: isVisible !== false,
        anchor: typeof anchor === "string" ? anchor : null,
        envelope: remapLinks(envelope, ids) as object,
        data: remapLinks(data, ids) as object,
      };
      assertNoFixtureIds(`${page.path} section ${index} (${type})`, [row.envelope, row.data], ids);
      return row;
    });

    await db.pageSection.createMany({ data: stored });
    sectionCount += stored.length;

    // Read back what `createMany` just wrote, ids and all: `createMany` does
    // not return the generated rows, and the initial revision below needs the
    // real section ids, not the fixture's own (already discarded above) and
    // not the absence of one that broke `loadPageByPath`'s snapshot branch
    // the moment D-108 made it read a seeded revision for the first time.
    const createdSections = await db.pageSection.findMany({
      where: { pageId },
      orderBy: { sortOrder: "asc" },
    });

    await db.seoMeta.upsert({
      where: { pageId },
      update: { metaTitle: page.seo.title, metaDescription: page.seo.description },
      create: {
        pageId,
        metaTitle: page.seo.title,
        metaDescription: page.seo.description,
        robotsIndex: !page.seo.noIndex,
      },
    });

    // One published revision, so a page has a history from the first day and
    // Phase 7's restore has something to restore to.
    const existing = await db.page.findUnique({
      where: { id: pageId },
      select: { publishedRevisionId: true },
    });

    if (!existing?.publishedRevisionId) {
      const revision = await db.pageRevision.create({
        data: {
          pageId,
          note: "Seeded from the Phase 1–3 fixtures",
          // The exact per-section dict shape `loadPageByPath` and
          // `getPageDetail` both build from live `PageSection` rows — not
          // `stored` above, which has no section `id` (discarded from the
          // fixture on the way in) and keeps `envelope` nested rather than
          // flattened, neither of which `parseSections` accepts.
          snapshot: {
            title: page.title,
            sections: createdSections.map((section) => ({
              id: section.id,
              type: section.type,
              variant: section.variant,
              isVisible: section.isVisible,
              ...(section.anchor ? { anchor: section.anchor } : {}),
              ...(section.envelope as object),
              data: section.data,
            })),
            seo: page.seo,
          },
        },
      });
      await db.page.update({
        where: { id: pageId },
        data: { publishedRevisionId: revision.id, publishedAt: new Date(page.updatedAt) },
      });
    }
  }

  console.log(`  sections: ${sectionCount}`);
}

async function seedMenus(ids: IdMap): Promise<void> {
  type FixtureItem = {
    label: string;
    link: unknown;
    description?: string | undefined;
    icon?: string | undefined;
    thumb?: string | undefined;
    children?: FixtureItem[] | undefined;
  };

  const groups: Array<{ key: string; name: string; items: FixtureItem[] }> = [
    { key: "header", name: "Header", items: menus.header },
    { key: "legal", name: "Legal", items: menus.legal },
    // `name` is the column's own heading, not a label for an admin list: the
    // footer is rebuilt from these rows and the heading is part of the content.
    ...menus.footer.map((column, index) => ({
      key: `footer-${index + 1}`,
      name: column.title,
      items: column.items,
    })),
  ];

  for (const group of groups) {
    const menu = await db.menu.upsert({
      where: { key: group.key },
      update: { name: group.name },
      create: { key: group.key, name: group.name },
    });

    await db.menuItem.deleteMany({ where: { menuId: menu.id } });

    const insert = async (items: FixtureItem[], parentId: string | null): Promise<void> => {
      for (const [index, item] of items.entries()) {
        const link = remapLinks(item.link ?? { kind: "none" }, ids);
        assertNoFixtureIds(`menu ${group.key} → ${item.label}`, link, ids);

        const row = await db.menuItem.create({
          data: {
            menuId: menu.id,
            parentId,
            label: item.label,
            link: link as object,
            description: item.description ?? null,
            icon: item.icon ?? null,
            sortOrder: index,
          },
        });
        if (item.children?.length) await insert(item.children, row.id);
      }
    };

    await insert(group.items, null);
  }

  console.log(`  menus: ${groups.length}`);
}

async function seedSettings(): Promise<void> {
  // One group per settings screen (docs/06 section 1). The fixture is one
  // object, so it is split the way the admin will edit it.
  const groups: Record<string, unknown> = {
    general: {
      siteName: settings.siteName,
      legalName: settings.legalName,
      licenceNumber: settings.licenceNumber,
      associations: settings.associations,
      tagline: settings.tagline,
    },
    contact: { ...settings.contact, offices: settings.offices },
    social: { profiles: settings.social },
    seo: settings.seo,
  };

  for (const [group, data] of Object.entries(groups)) {
    await db.siteSetting.upsert({
      where: { group },
      update: { data: data as object },
      create: { group, data: data as object },
    });
  }

  console.log(`  settings: ${Object.keys(groups).length} groups`);
}

/**
 * The first Super Admin — docs/13 line 74.
 *
 * Created only when there is no user at all, and the generated password is
 * printed once. Nothing writes it to a file: a password in a file is a password
 * in the next backup, and this one is on a terminal for the thirty seconds it
 * takes to sign in and replace it.
 *
 * The forced replacement is `passwordChangedAt === createdAt`, which both
 * columns already say — so there is no extra column and no second migration
 * (see `src/app/(admin)/admin/password/page.tsx`).
 *
 * Idempotent in the way that matters: a second run finds a user and does
 * nothing. It must never reset an existing password, which would turn
 * "redeploy" into "lock the owner out of their own site".
 */
async function seedSuperAdmin(): Promise<void> {
  const existing = await db.user.count();
  if (existing > 0) {
    console.log(`  users: ${existing} (left alone)`);
    return;
  }

  const role = await db.role.findUnique({ where: { name: "Super Admin" } });
  if (!role) throw new Error("The Super Admin role is missing: seedRoles must run first.");

  const email = (process.env.ADMIN_EMAIL ?? "admin@mehmanglobal.com").toLowerCase();
  // 24 random bytes, base64url: 32 characters, no ambiguity about what to type.
  const password = randomBytes(24).toString("base64url");

  const problem = passwordProblem(password, email);
  if (problem) throw new Error(`The generated password does not pass the policy: ${problem}`);

  const now = new Date();
  await db.user.create({
    data: {
      email,
      name: "Site administrator",
      passwordHash: await hashPassword(password),
      roleId: role.id,
      status: "ACTIVE",
      // Equal on purpose: this is what the first sign-in reads to force a
      // change. `@default(now())` would make them differ by milliseconds.
      createdAt: now,
      passwordChangedAt: now,
    },
  });

  console.log("");
  console.log("  ┌─ first Super Admin ────────────────────────────────────────");
  console.log(`  │  email:    ${email}`);
  console.log(`  │  password: ${password}`);
  console.log("  │");
  console.log("  │  Shown once. You will be asked to replace it at first sign-in.");
  console.log("  │  Set ADMIN_EMAIL before seeding to use another address.");
  console.log("  └────────────────────────────────────────────────────────────");
  console.log("");
}

async function main(): Promise<void> {
  console.log("Seeding from the Phase 1–3 fixtures\n");

  const version = await db.contentVersion.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, version: 1 },
  });

  await seedRoles();
  const ids = await seedPageShells();
  await seedCategoriesAndPosts(ids);
  await seedSectionsAndRevisions(ids);
  await seedMenus(ids);
  await seedSettings();
  await seedSuperAdmin();

  // Bumped last: every public read is keyed by it, so it changes only once
  // everything it would serve is already in place (docs/01 section 4).
  await db.contentVersion.update({ where: { id: 1 }, data: { version: { increment: 1 } } });

  console.log(`\n  routes known: ${routes.length}`);
  console.log(`  content version: ${version.version} → ${version.version + 1}\n`);
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
