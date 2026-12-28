/**
 * Gives existing roles the `site_content` permissions added in D-168.
 *
 * Roles are rows an admin may have edited, so this only ever adds: a role that
 * manages Clients gains the same over the new screens, one that only views
 * them gains viewing. Everything else in the role stays, and a second run
 * changes nothing.
 *
 *   pnpm tsx scripts/grant-site-content.ts
 */
import "dotenv/config";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";

import { PrismaClient } from "../src/generated/prisma/client.js";

const db = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "mehman_global",
    connectionLimit: 1,
  }),
});

async function main(): Promise<void> {
  const roles = await db.role.findMany({ select: { id: true, name: true, permissions: true } });
  for (const role of roles) {
    if (!Array.isArray(role.permissions)) continue;
    const held = role.permissions.filter((key): key is string => typeof key === "string");
    const added = (["view", "manage"] as const)
      .filter((level) => held.includes(`clients:${level}`))
      .map((level) => `site_content:${level}`)
      .filter((key) => !held.includes(key));
    if (added.length > 0) {
      await db.role.update({
        where: { id: role.id },
        data: { permissions: [...held, ...added] },
      });
    }
    console.log(`${role.name}: ${added.length > 0 ? `added ${added.join(", ")}` : "no change"}`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => void db.$disconnect());
