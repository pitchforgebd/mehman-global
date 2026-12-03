import { randomInt } from "node:crypto";

/**
 * `JO-2026-000123` — docs/10 section 5.
 *
 * `JobOrder.referenceNo` is already `@unique`; this does not guarantee
 * uniqueness itself, it just makes a collision rare enough that the caller
 * can retry once inside the transaction on the unique-constraint error rather
 * than this needing its own sequence-counter table.
 */
export function jobOrderReference(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const serial = randomInt(0, 1_000_000).toString().padStart(6, "0");
  return `JO-${year}-${serial}`;
}
