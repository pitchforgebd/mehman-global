import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { PopupHost } from "@/components/site/PopupHost";
import { FloatingActions } from "@/components/site/FloatingActions";
import { SkipLink } from "@/components/site/SkipLink";
import { StickyCtaBar } from "@/components/site/StickyCtaBar";
import { content, readOptions } from "@/content";
import { headerCtaLinks } from "@/content/fixtures/menus";
import { resolveNav } from "@/components/site/nav-data";

/**
 * Public site chrome — docs/01 section 6.
 *
 * Header, footer, sticky bar and popup host. The popups themselves arrive in
 * Phase 3 with the forms; Phase 1 ships the shells they open into.
 *
 * Navigation is content (docs/03 section 2), so it is read from the content
 * source here and resolved once on the server. The header and drawer are
 * client components and cannot resolve a stored `LinkValue` themselves —
 * resolving needs the link index — and this is also what stops the chrome
 * holding a second, hand-written copy of the menu.
 *
 * One MotionProvider for the whole public site (D-047). It sat inside each
 * Reveal before, which was right while only two pages animated; now that every
 * section reveals, one provider is both smaller and the only way `reducedMotion`
 * is applied consistently. Children stay server components — the provider takes
 * them as `children`, so nothing below it is pulled client-side.
 *
 * The bottom padding keeps the mobile sticky bar from covering the last line
 * of content, which is a CLS and usability defect that is easy to miss.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const opts = await readOptions();
  const [menus, linkIndex, settings] = await Promise.all([
    content.getMenus(opts),
    content.getLinkIndex(opts),
    // The footer's address and phone number come from settings rather than
    // being written down a second time (D-057).
    content.getSettings(opts),
  ]);
  const nav = resolveNav(menus, headerCtaLinks, linkIndex);

  return (
    <MotionProvider>
      <SkipLink />
      <Header nav={nav} />
      <main id="main" className="pb-20 lg:pb-0">
        {children}
      </main>
      <Footer nav={nav} settings={settings} />
      <StickyCtaBar ctas={nav.ctas} />
      <FloatingActions whatsapp={settings.contact.whatsapp ?? settings.contact.phone} />
      <PopupHost />
    </MotionProvider>
  );
}
