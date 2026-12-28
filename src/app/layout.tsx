import type { Metadata, Viewport } from "next";

import { env } from "@/env";
import { fontVariables } from "@/lib/fonts";
import { isIndexableSite } from "@/lib/indexable";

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
  ...(isIndexableSite ? {} : { robots: { index: false, follow: false } }),
  // No `manifest` field here: `app/manifest.ts` (Phase 9a) is Next's
  // convention-matched route for this and is linked automatically. It
  // replaced a static `public/manifest.webmanifest` file once the manifest
  // needed to read settings — see that file's own comment for why a
  // generator route can coexist with `output: "export"` after all (D-084's
  // move-aside trick, extended to it and to `app/icon.tsx`).
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#053c45",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      {/* Grammarly (and similar extensions) inject `data-gr-*` attributes into
          `<body>` before React hydrates, which is a real, extension-caused
          mismatch rather than anything this app rendered differently —
          `suppressHydrationWarning` here only silences that one element's own
          attribute diff, not hydration errors anywhere else in the tree. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
