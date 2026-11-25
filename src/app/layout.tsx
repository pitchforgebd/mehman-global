import type { Metadata, Viewport } from "next";

import { fontVariables } from "@/lib/fonts";

import "@/styles/globals.css";

/**
 * Root layout. Settings-driven metadata arrives in Phase 9; until then these
 * values come from the client's licence details.
 */
export const metadata: Metadata = {
  title: {
    default: "Mehman Global Services",
    template: "%s | Mehman Global Services",
  },
  description:
    "Licensed Bangladeshi recruitment agency (RL-2337) placing skilled and general workers with employers across the Gulf and Malaysia.",
  robots: { index: false, follow: false }, // staging default — flipped in Phase 11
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
