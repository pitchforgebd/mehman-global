import type { Metadata, Viewport } from "next";

import "@/styles/globals.css";

/**
 * Root layout. Phase 0 keeps this minimal: the real site chrome (header,
 * footer, popups, sticky bar) is built in Phase 1 inside the (site) group, and
 * metadata moves to settings-driven generateMetadata in Phase 9.
 */
export const metadata: Metadata = {
  title: "Your Company Ltd",
  description: "Licensed overseas and local recruitment services.",
  robots: { index: false, follow: false }, // staging default — flipped in Phase 11
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
