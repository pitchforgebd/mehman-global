/**
 * Drops what an editor form leaves behind for a field nobody filled in.
 *
 * A section's optional group (the page hero's route code is `{ from, to }`,
 * each exactly three letters) comes back from the form as `{ from: undefined,
 * to: undefined }` or `{ from: "", to: "" }` when it was never used, and
 * neither is the "no route" the schema means by leaving the key out. So the
 * hero could not be saved at all unless somebody typed a route.
 *
 * Only ever used as the second attempt, after the data as sent failed to
 * validate, so it can turn a refusal into a save and cannot change anything
 * that already saved.
 *
 * An object property whose every leaf is empty is removed; an array keeps all
 * its items, because a list row is positional and a half-empty row is the
 * schema's to judge.
 */
const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function isEmptyLeaf(value: unknown): boolean {
  if (value === undefined || value === null || value === "") return true;
  if (isPlain(value)) return Object.values(value).every(isEmptyLeaf);
  return false;
}

export function pruneEmpty(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(pruneEmpty);
  if (!isPlain(value)) return value;

  const out: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    if (inner === undefined) continue;
    if (isPlain(inner) && isEmptyLeaf(inner)) continue;
    out[key] = pruneEmpty(inner);
  }
  return out;
}
