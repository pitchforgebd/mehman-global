import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { SkipLink } from "@/components/site/SkipLink";
import { StickyCtaBar } from "@/components/site/StickyCtaBar";
import { MotionProvider } from "@/components/motion/MotionProvider";

/**
 * Public site chrome — docs/01 section 6.
 *
 * Header, footer, sticky bar and popup host. The popups themselves arrive in
 * Phase 3 with the forms; Phase 1 ships the shells they open into.
 *
 * The bottom padding keeps the mobile sticky bar from covering the last line
 * of content, which is a CLS and usability defect that is easy to miss.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <SkipLink />
      <Header />
      <main id="main" className="pb-20 lg:pb-0">
        {children}
      </main>
      <Footer />
      <StickyCtaBar />
    </MotionProvider>
  );
}
