import type { Metadata, Viewport } from "next";

import { env } from "@/env";
import { fontVariables } from "@/lib/fonts";

import "@/styles/globals.css";

/**
 * Root layout. Settings-driven metadata arrives in Phase 9; until then these
 * values come from the client's licence details.
 */
export const metadata: Metadata = {
  // Without this, canonical and Open Graph URLs ship relative, which a crawler
  // or a share card cannot resolve.
  metadataBase: new URL(env.APP_URL),
  title: {
    default: "Mehman Global Services",
    template: "%s | Mehman Global Services",
  },
  description:
    "Licensed Bangladeshi recruitment agency (RL-2337) placing skilled and general workers with employers across the Gulf and Malaysia.",
  robots: { index: false, follow: false }, // staging default — flipped in Phase 11
  /**
   * A static file in `public/`, not an `app/manifest.ts` route (D-084). A
   * metadata route has to be statically renderable for `output: "export"`, and
   * the only way Next offers to say so — `export const dynamic` — is rejected
   * by `cacheComponents`. The manifest is eight constants, so it is a file.
   * `tests/unit/manifest.test.ts` asserts it still matches settings and the
   * palette, which is what the route was really buying.
   */
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07442a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
