/**
 * Lets a script outside Next use the server's own services.
 *
 * `server-only` throws unless Next built the file, and `revalidateTag` needs a
 * request. Neither matters here: the services also raise `ContentVersion`,
 * which is what a running site watches.
 */
import { registerHooks } from "node:module";

const STUBS = {
  "server-only": "export {};",
  "next/cache":
    "export const revalidateTag = () => {}; export const cacheLife = () => {}; export const cacheTag = () => {};",
};

registerHooks({
  resolve(specifier, context, next) {
    return specifier in STUBS
      ? { url: `stub:${specifier}`, format: "module", shortCircuit: true }
      : next(specifier, context);
  },
  load(url, context, next) {
    return url.startsWith("stub:")
      ? { format: "module", source: STUBS[url.slice(5)], shortCircuit: true }
      : next(url, context);
  },
});
