import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AdminNav } from "@/components/admin/AdminNav";
import { DiscourageIndexingBanner } from "@/components/admin/Shell";
import { UserMenu } from "@/components/admin/UserMenu";
import { Logo } from "@/components/site/Logo";
import { NAV, type NavGroup } from "@/components/admin/nav";
import { ToastProvider } from "@/components/ui/Toast";
import { content, readOptions } from "@/content";
import { can } from "@/server/rbac/roles";
import { requireFullSession } from "@/server/auth/guards";

/**
 * The admin shell — docs/06 sections 1 and 4, docs/09 section 10.
 *
 * A route group rather than the `(admin)` layout itself, and that is the whole
 * reason it exists: the sign-in, reset and invite screens are under `/admin`
 * too, and a signed-out visitor must not be shown a sidebar they cannot use.
 * `(shell)` wraps only the screens that need one, and changes no URL.
 *
 * `instant = false` here as well as on the parent layout — see that file's
 * own comment on what it actually does and does not do (D-147).
 *
 * **Every cookie-reading piece is its own `<Suspense>` boundary, not one
 * `await` gating the whole tree (D-147).** The layout itself is now a plain,
 * synchronous function with nothing to prerender badly: the chrome (the
 * grid, the `<aside>`, the `<header>`) has no dynamic data of its own, and
 * each piece that does — the nav (needs the session to filter by permission),
 * the account menu (needs the session's name), the discourage-indexing
 * banner (needs settings) — reads it inside its own small async component.
 * Found the hard way: Cache Components still prerenders a static shell for
 * every route regardless of `instant`, and one `await requireFullSession()`
 * at the top of an otherwise-synchronous layout, with no `<Suspense>`
 * anywhere in the admin tree to defer it behind, gave the prerenderer nothing
 * cacheable to build a shell from.
 *
 * **The sidebar is filtered by permission, and that is not the authorisation.**
 * Every screen below calls `requirePermission` and every action declares its
 * own `access`. Filtering here decides what is worth showing, and a reader who
 * mistakes it for a boundary will eventually add a page that anyone can reach
 * by typing the URL.
 */
export const instant = false;

export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      {/* A scoped override, not a token edit: `--color-paper-2` stays what
          docs/09 and tests/unit/contrast.test.ts say it is everywhere else on
          the site. Admin cards (DataTable, StatCard) are #fcfcfb against a
          page background that was also #f1f3f1 — only 4% apart in lightness,
          which read as "the whole admin is flat white" even with the shadow
          already added to those cards. Deepened one step further, only
          inside the shell, so a card actually separates from the page. */}
      <div
        className="min-h-dvh bg-paper-2"
        style={{ "--color-paper-2": "#e7e9e7" } as React.CSSProperties}
      >
        <div className="mx-auto flex min-h-dvh w-full max-w-[112rem]">
          {/* The sidebar is hidden below `md` rather than collapsed into a
              drawer: docs/06 section 4 asks for tablet and up, and a drawer
              nobody has designed yet is worse than the top bar's own links. */}
          <aside
            data-theme="inverse"
            className="hidden w-60 shrink-0 flex-col gap-8 border-e border-paper/15 bg-brand-band px-3 py-5 text-paper md:flex"
          >
            <div className="px-3">
              <Logo showWordmark />
            </div>
            <Suspense fallback={<NavFallback />}>
              <AdminSidebarNav />
            </Suspense>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b border-rule bg-paper px-4 shadow-(--shadow-card) sm:px-6">
              {/* On a phone the sidebar is gone, so the logo has to be here to
                  get back to the dashboard. */}
              <div className="md:hidden">
                <Logo href="/admin" showWordmark={false} />
              </div>
              <div className="hidden md:block" />

              <Suspense fallback={<UserMenuFallback />}>
                <AdminUserMenu />
              </Suspense>
            </header>

            <Suspense fallback={null}>
              <AdminDiscourageBanner />
            </Suspense>

            <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8">
              {children}
            </main>
          </div>
        </div>
      </div>
    </ToastProvider>
  );
}

/**
 * Empty, same-shape placeholders rather than a shimmer or a spinner — the
 * read behind each is a session lookup already warm in `cache()` for every
 * admin request, so a real visitor essentially never sees these; they exist
 * for the prerenderer, not for a loading state worth designing (docs/09's own
 * ban on decoration nobody asked for).
 */
function NavFallback() {
  return <nav aria-hidden="true" className="flex flex-col gap-6" />;
}

function UserMenuFallback() {
  return <div aria-hidden="true" className="h-9 w-9" />;
}

/** Filtered by permission, not authorised by it — see this file's own comment. */
async function AdminSidebarNav() {
  const session = await requireFullSession("/admin");

  const groups: NavGroup[] = NAV.map((group) => ({
    label: group.label,
    items: group.items.filter((item) => can(session.user, item.permission)),
  })).filter((group) => group.items.length > 0);

  return <AdminNav groups={groups} />;
}

async function AdminUserMenu() {
  const session = await requireFullSession("/admin");

  // The password the installer printed has been on a terminal, so it is
  // treated as compromised until it is replaced — and nothing else in the
  // admin opens until then (docs/13 line 74). Checked here rather than on the
  // dashboard alone, so no deep link gets around it.
  if (session.user.passwordChangedAt.getTime() === session.user.createdAt.getTime()) {
    redirect("/admin/password");
  }

  return (
    <UserMenu name={session.user.name} email={session.user.email} role={session.user.role.name} />
  );
}

async function AdminDiscourageBanner() {
  const opts = await readOptions();
  const settings = await content.getSettings(opts);
  return settings.crawl.discourageIndexing ? <DiscourageIndexingBanner /> : null;
}
