import type { Metadata } from "next";
import NextLink from "next/link";

import { MenuTreeEditor } from "@/components/admin/menus/MenuTreeEditor";
import { EmptyState, PageHeader } from "@/components/admin/Shell";
import { cx } from "@/lib/cx";
import { requireScreen } from "@/server/auth/guards";
import { getMenuTree, listMenus } from "@/server/repositories/menus";
import { getPreviewLinkIndex } from "@/server/repositories/preview";

export const instant = false;

export const metadata: Metadata = { title: "Menus" };

type Search = { menu?: string };

/**
 * `/admin/menus` — docs/06 section 3, Phase 7b.
 *
 * One permission gates the whole screen (`menus:manage` — there is no
 * separate view key for this one). The picker across the top is whichever
 * rows `listMenus()` finds, not a fixed list: the table holds six today
 * (`header`, `legal`, four `footer-*`), and nothing here assumes that stays
 * the exact set.
 *
 * The link index comes from `getPreviewLinkIndex` — the same uncached reader
 * the page preview route uses — rather than the public, version-keyed
 * `content.getLinkIndex`: a page or post created in this same session must
 * resolve in the preview below immediately, not wait for the next publish.
 */
export default async function MenusPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireScreen("menus:manage");
  const { menu: menuParam } = await searchParams;

  const menus = await listMenus();

  if (menus.length === 0) {
    return (
      <>
        <PageHeader title="Menus" description="Header, footer and legal navigation." />
        <EmptyState
          title="No menus yet"
          description="Menus are rows in the database, seeded once at setup — none exist yet."
          icon="menu"
        />
      </>
    );
  }

  const selected = menus.find((menu) => menu.key === menuParam) ?? menus[0]!;
  const [tree, linkIndex] = await Promise.all([getMenuTree(selected.id), getPreviewLinkIndex()]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Menus" description="Header, footer and legal navigation." />

      <nav aria-label="Menus" className="flex flex-wrap gap-1 border-b border-rule">
        {menus.map((menu) => (
          <NextLink
            key={menu.id}
            href={`/admin/menus?menu=${menu.key}`}
            aria-current={menu.id === selected.id ? "page" : undefined}
            className={cx(
              "border-b-2 px-3 py-2 text-sm font-medium transition-colors duration-(--dur-fast)",
              menu.id === selected.id
                ? "border-brand text-ink"
                : "border-transparent text-ink-2 hover:text-ink",
            )}
          >
            {menu.name} <span className="text-ink-3">({menu.itemCount})</span>
          </NextLink>
        ))}
      </nav>

      <MenuTreeEditor
        key={selected.id}
        menuId={selected.id}
        menuName={selected.name}
        tree={tree}
        linkIndex={linkIndex}
      />
    </div>
  );
}
