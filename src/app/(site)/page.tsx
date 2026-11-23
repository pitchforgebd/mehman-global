import type { Metadata } from "next";

import { SectionRenderer } from "@/sections/SectionRenderer";
import { homeSections } from "@/content/fixtures/home";

/**
 * Home — docs/03 section 3.1.
 *
 * The page is an ordered list of sections and nothing else, which is what makes
 * it editable section by section once the CMS lands. Content comes from the
 * fixture source today and from the database in Phase 4, behind the same shape.
 *
 * The fixtures are parsed against their schemas at module load, so a malformed
 * section fails the build rather than rendering a blank band in front of a
 * client.
 */
export const metadata: Metadata = {
  title: "Overseas and local recruitment from Bangladesh",
  description:
    "Mehman Global Services recruits, trade-tests and documents workers in Dhaka and mobilises them to employers across the Gulf and Malaysia. Government licence RL-2337.",
};

export default function HomePage() {
  return <SectionRenderer sections={homeSections} />;
}
