/**
 * `server-only` under Vitest.
 *
 * The real package throws on import unless the bundler resolved it through
 * React's `react-server` condition, which only a framework build does. The
 * guard is worth keeping in the source — it is what stops a server module
 * being pulled into a client bundle — so the test runner is given an empty
 * module in its place rather than the guard being dropped from the files that
 * need it.
 *
 * Aliased in `vitest.config.mts`.
 */
export {};
