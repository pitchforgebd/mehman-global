import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The 404 monitor's bot-noise filter — Phase 9b-1 Stage 2/3. `isBotNoise`
 * itself is pure, but its module imports `@/server/db`, which parses `env`
 * at load time (same reason every other service test sets up `validEnv`) —
 * a wrong pattern here either hides a real broken link or lets scanner
 * noise flood the table, and both are easy to get wrong by hand.
 */
let previousEnv: NodeJS.ProcessEnv;
let isBotNoise: (path: string) => boolean;

beforeAll(async () => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
  ({ isBotNoise } = await import("@/server/repositories/not-found"));
});

afterAll(() => {
  process.env = previousEnv;
});

describe("isBotNoise", () => {
  it.each([
    "/wp-admin/setup-config.php",
    "/wp-login.php",
    "/xmlrpc.php",
    "/shell.php",
    "/.env",
    "/.git/config",
    "/phpmyadmin/index.php",
    "/vendor/phpunit/phpunit/src/Util/PHP/eval-stdin.php",
  ])("flags %s as bot noise", (path) => {
    expect(isBotNoise(path)).toBe(true);
  });

  it.each([
    "/about-us",
    "/blog/a-post-that-moved",
    "/old-landing-page",
    "/security.txt",
    "/favicon.ico",
  ])("does not flag %s as bot noise", (path) => {
    expect(isBotNoise(path)).toBe(false);
  });
});
