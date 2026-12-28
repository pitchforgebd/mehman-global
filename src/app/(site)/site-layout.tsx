import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { PopupHost } from "@/components/site/PopupHost";
import { FloatingActions } from "@/components/site/FloatingActions";
import { SkipLink } from "@/components/site/SkipLink";
import { Analytics } from "@/components/site/Analytics";
import { MaintenancePage } from "@/components/site/MaintenancePage";
import { content, readOptions } from "@/content";
import { preferredCountryChoices, tradeChoices } from "@/forms/choices";
import { resolveNav } from "@/components/site/nav-data";
import { env } from "@/env";

/**
 * Public site chrome — docs/01 section 6.
 *
 * Header, footer and popup host.
 *
 * Navigation is content (docs/03 section 2), so it is read from the content
 * source here and resolved once on the server. The header and drawer are
 * client components and cannot resolve a stored `LinkValue` themselves —
 * resolving needs the link index — and this is also what stops the chrome
 * holding a second, hand-written copy of the menu. The two header CTAs are
 * `settings.headerCtas` rather than the `headerCtaLinks` fixture (Phase 9a):
 * the fixture import bypassed the database build entirely — a CTA could
 * never be admin-edited no matter what was saved — which is exactly the
 * class of bug this phase closes for the header/footer/popup chrome.
 *
 * One MotionProvider for the whole public site (D-047). It sat inside each
 * Reveal before, which was right while only two pages animated; now that every
 * section reveals, one provider is both smaller and the only way `reducedMotion`
 * is applied consistently. Children stay server components — the provider takes
 * them as `children`, so nothing below it is pulled client-side.
 *
 * **The maintenance gate** (Phase 9a) is the one dynamic, session-aware
 * decision in an otherwise content-driven tree. It is safe to make here for
 * two reasons: this file is shared by `layout.server.tsx` (the real server,
 * which already sets `export const instant = false` — the whole public tree
 * already renders per request, reading `ContentVersion` fresh each time, so
 * this adds no *new* caching hazard) and by `layout.static.tsx` (the Netlify
 * drag-and-drop export, D-084), which has Cache Components off entirely and
 * cannot call a dynamic, cookie-reading API like `getCurrentUser()` at all —
 * doing so unconditionally here would break that build outright. The guard
 * is `env.CONTENT_SOURCE === "database"`, the same condition `src/proxy.ts`'s
 * own `knownDynamicPaths()` uses to keep its one database-only feature out of
 * the fixtures/export build — and maintenance mode has no meaning there
 * anyway: there is no admin and no database row to toggle it with.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const opts = await readOptions();
  const [menus, linkIndex, settings, managed] = await Promise.all([
    content.getMenus(opts),
    content.getLinkIndex(opts),
    // The footer's address and phone number come from settings rather than
    // being written down a second time (D-057).
    content.getSettings(opts),
    content.getManaged(opts),
  ]);
  const nav = resolveNav(menus, settings.headerCtas, linkIndex);

  const logoSrc = settings.branding.logoMediaId
    ? linkIndex.files[settings.branding.logoMediaId]
    : undefined;
  const companyProfileHref = settings.footer.companyProfileMediaId
    ? linkIndex.files[settings.footer.companyProfileMediaId]
    : undefined;

  if (settings.maintenance.enabled) {
    let isAdmin = false;
    if (env.CONTENT_SOURCE === "database") {
      const { getCurrentUser } = await import("@/server/auth/guards");
      isAdmin = (await getCurrentUser()) !== null;
    }
    if (!isAdmin) {
      return (
        <MaintenancePage siteName={settings.siteName} message={settings.maintenance.message} />
      );
    }
  }

  return (
    <MotionProvider>
      {/* Scopes the public type scale (globals.css); the dashboard has its own. */}
      <div data-site>
        <SkipLink />
        <Header nav={nav} settings={settings} logoSrc={logoSrc} />
        <main id="main">{children}</main>
        <Footer
          nav={nav}
          settings={settings}
          logoSrc={logoSrc}
          companyProfileHref={companyProfileHref}
        />
        <FloatingActions whatsapp={settings.contact.whatsapp ?? settings.contact.phone} />
        <PopupHost
          popups={settings.popups}
          trades={tradeChoices(managed.jobCategories.map((category) => category.title))}
          countries={preferredCountryChoices(managed.countries.map((country) => country.name))}
          contact={{ phone: settings.contact.phone, email: settings.contact.email }}
        />
        <Analytics integrations={settings.integrations} />
      </div>
    </MotionProvider>
  );
}
