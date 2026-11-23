/**
 * Build provenance, written into the bundle by deploy/build-cpanel.sh and
 * surfaced by /api/health so "did my deploy actually land?" is one curl away.
 *
 * Reads plain env vars rather than a JSON file so it works identically in dev,
 * in CI and inside .next/standalone.
 */
export type BuildInfo = {
  version: string;
  commit: string;
  builtAt: string;
};

export function getBuildInfo(): BuildInfo {
  return {
    version: process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0-dev",
    commit: process.env.NEXT_PUBLIC_BUILD_COMMIT ?? "local",
    builtAt: process.env.NEXT_PUBLIC_BUILD_TIME ?? "unbuilt",
  };
}
