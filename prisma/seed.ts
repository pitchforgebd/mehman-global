/**
 * Seed — docs/05 section 4. Idempotent: safe to run on every deploy.
 *
 * Phase 0 seeds only the ContentVersion row, which every public cached loader
 * is keyed by (docs/01 section 4). Roles, the first Super Admin, pages from the
 * fixtures, menus and settings arrive in Phase 4.
 */
import "dotenv/config";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";

import { PrismaClient } from "../src/generated/prisma/client.js";

const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST ?? "127.0.0.1",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "mehman_global",
  connectionLimit: 1,
});

const db = new PrismaClient({ adapter });

async function main(): Promise<void> {
  const row = await db.contentVersion.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, version: 1 },
  });
  console.log(`ContentVersion ready (id=${row.id}, version=${row.version})`);
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
