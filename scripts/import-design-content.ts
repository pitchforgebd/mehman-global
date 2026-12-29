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

import { PrismaMariaDb } from "@prisma/adapter-mariadb";

import { PrismaClient } from "../src/generated/prisma/client.js";
import type { SeedContent } from "../src/server/content-import.js";

const folder = new URL("../prisma/content/", import.meta.url);
const dryRun = process.argv.includes("--dry-run");

/**
 * Against the live database every query crosses the SSH tunnel, and a save of
 * a dozen queries passes Prisma's 5 second limit. `src/server/db.ts` uses this
 * client when it is already there, so only the import gets the longer limit.
 */
(globalThis as unknown as { __db?: PrismaClient }).__db = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "",
    connectionLimit: 2,
  }),
  transactionOptions: { maxWait: 20_000, timeout: 60_000 },
});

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
