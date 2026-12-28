/**
 * Puts the approved design's content into the dashboard screens and arranges
 * Home to match (D-170). Adds only; entries already there are never changed,
 * so it can run twice. Take a database backup first.
 *
 *   pnpm import:content --dry-run    lists what it would do
 *   pnpm import:content
 */
import "dotenv/config";

import { readFile } from "node:fs/promises";

import type { SeedContent } from "../src/server/content-import.js";

const folder = new URL("../prisma/content/", import.meta.url);
const dryRun = process.argv.includes("--dry-run");

async function main(): Promise<void> {
  const [{ importContent }, { db }] = await Promise.all([
    import("../src/server/content-import.js"),
    import("../src/server/db.js"),
  ]);
  console.log(`Database: ${process.env.DB_NAME}${dryRun ? " (dry run, nothing is written)" : ""}`);
  try {
    const seed = JSON.parse(
      await readFile(new URL("seed-content.json", folder), "utf8"),
    ) as SeedContent;
    const lines = await importContent(seed, {
      dryRun,
      readPicture: (file) => readFile(new URL(`img/${file}`, folder)),
    });
    const words = {
      added: dryRun ? "would add" : "added",
      kept: "kept as is",
      missing: "NOT FOUND",
    };
    for (const { screen, item, outcome } of lines)
      console.log(`${screen}: ${words[outcome]}: ${item}`);
    const count = (outcome: string) => lines.filter((line) => line.outcome === outcome).length;
    console.log(
      `${count("added")} ${words.added}, ${count("kept")} kept, ${count("missing")} not found`,
    );
  } finally {
    await db.$disconnect();
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  // A search-engine ping started by the last save can reopen the connection
  // pool after it was closed, and the process would then never end.
  .finally(() => process.exit());
