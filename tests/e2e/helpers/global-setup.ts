import { disconnect, resetTestUsers } from "./db";

/**
 * Check the fixtures can be built before the suite starts — `playwright.config.ts`.
 *
 * Each test resets its own project's accounts in `beforeEach`, so this exists
 * to fail fast and clearly when the roles are missing, rather than letting the
 * first test report an unhelpful sign-in failure. It needs MySQL, which
 * `pnpm test:e2e` did not before Phase 5 (see `db.ts`).
 */
export default async function globalSetup(): Promise<void> {
  await resetTestUsers("setup-check");
  await disconnect();
}
