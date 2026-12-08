import dotenv from "dotenv";

import { defineConfig, devices } from "@playwright/test";

/**
 * D-153: every env var below, and every env var `tests/e2e/helpers/db.ts`
 * reads, used to come from `.env` — the same database the dev server and the
 * admin UI use. The e2e suite's own cleanup code deletes rows outright
 * (`clearSiteSetting`, `resetTestUsers`, ...), and running it against that
 * database wiped the owner's real Branding settings with nothing to recover
 * them from. `override: true` because `pnpm build && pnpm start` below, and
 * `tests/e2e/helpers/db.ts`'s own `import "dotenv/config"`, would otherwise
 * each load `.env` again later and a plain (non-overriding) `dotenv.config`
 * call never replaces a key already set — so this has to win, not just go
 * first. `tests/e2e/helpers/db.ts` also refuses outright to open a
 * connection to a database whose name does not contain "test", as a second,
 * independent gate against this file's own wiring ever being the only thing
 * standing between a test run and production data.
 */
dotenv.config({ path: ".env.test", override: true });

// A dedicated port, deliberately not 3000: `reuseExistingServer` would
// otherwise silently attach to a `next dev` server left running on the default
// port and test that instead — a dev build serves an HMR websocket and other
// things production never does, so the suite would be measuring the wrong app.
const PORT = 3100;
const baseURL = `http://127.0.0.1:${PORT}`;

/**
 * docs/15 section 7. Phase 0 runs one smoke spec; the full route crawl, popup
 * and form suites arrive in Phase 3, and axe checks with them.
 *
 * Mobile WebKit is in the matrix from the start because docs/16 lists Safari iOS
 * and it is the browser most likely to break layout late.
 */
export default defineConfig({
  testDir: "./tests/e2e",

  /* Phase 5's auth specs need accounts with known passwords, and known
     lockout and session state. One setup, once, so a lockout test that leaves
     an account locked does not change what the next run starts from. It needs
     MySQL, which `pnpm test:e2e` did not before this phase (see
     tests/e2e/helpers/db.ts). */
  globalSetup: "./tests/e2e/helpers/global-setup.ts",
  // Screenshot capture is opt-in: it writes into docs/screenshots and would
  // otherwise churn those files on every run. Enable it deliberately with:
  //   CAPTURE_SHOTS=1 pnpm exec playwright test --project=chromium shots
  ...(process.env.CAPTURE_SHOTS ? {} : { testIgnore: ["**/shots.spec.ts"] }),
  fullyParallel: true,
  // Lazy form chunks hydrate slowly on WebKit when every worker is busy; five
  // seconds was a race there and nowhere else.
  expect: { timeout: 10_000 },

  /* 45 s a test, up from Playwright's 30.
     Several specs deliberately wait — 1.5 s to prove a slideshow does *not*
     advance under reduced motion, then a settle loop per control press — and on
     the emulated mobile WebKit with every worker busy that crept past 30 s.
     Phase 5 added thirty browser tests and a database write before each of
     them, which was enough to tip it: two full runs each had 293 passing and
     one timing out, a different one each time.
     Not a mask for a hang: every assertion still gives up after 10 s, so a page
     that never loads fails as fast as it did. */
  timeout: 45_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // exactOptionalPropertyTypes: omit the key rather than pass undefined.
  ...(process.env.CI ? { workers: 1 } : {}),
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-webkit", use: { ...devices["iPhone 13"] } },
    // Phase 10's own cross-browser pass (docs/16): the matrix above covers
    // Chrome/Edge/Chrome Android/Samsung Internet (all Chromium) and Safari
    // iOS (WebKit), but nothing exercised Firefox's own engine at all.
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
  webServer: {
    // Runs the standalone bundle, i.e. the exact artefact Passenger serves.
    command: "pnpm build && pnpm start",
    // The standalone server takes its port from the environment, the same way
    // Passenger supplies it on cPanel.
    env: {
      PORT: String(PORT),
      HOSTNAME: "127.0.0.1",
      // The styleguide 404s in production by default; the suite needs it on.
      ENABLE_STYLEGUIDE: "1",
      // Explicit, not just inherited: this is the process that actually
      // writes through the admin UI during a run, so it is the one that most
      // needs to land on the test database no matter what `next build`'s own
      // `.env` loading does.
      DATABASE_URL: process.env.DATABASE_URL ?? "",
      DB_HOST: process.env.DB_HOST ?? "",
      DB_PORT: process.env.DB_PORT ?? "",
      DB_USER: process.env.DB_USER ?? "",
      DB_PASSWORD: process.env.DB_PASSWORD ?? "",
      DB_NAME: process.env.DB_NAME ?? "",
      // Belt and suspenders: passing the values above through `process.env`
      // inheritance worked for the main `next build`/`start` process, but not
      // reliably for the separate worker processes Turbopack spawns to
      // collect page data — those crashed outright (`TypeError: Cannot read
      // properties of undefined`, always on `/_global-error` or similar)
      // whenever this config's own `dotenv.config({ override: true })` was
      // the only thing setting them, even though the exact same values,
      // written to an actual `.env` file on disk, built cleanly every time.
      // `NODE_ENV=test` makes Next's own built-in env loader (`@next/env`)
      // load `.env.test` directly from disk in *every* process it spawns,
      // the same file-based mechanism that already worked — not a second
      // guess at why the in-memory override didn't reach every worker.
      NODE_ENV: "test",
    },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
