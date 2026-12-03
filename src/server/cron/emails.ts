import "server-only";

import { retryQueuedEmails } from "@/server/mail/transport";
import { recordAudit } from "@/server/services/audit";

/**
 * The `emails` cron job — docs/13 section 7, every 5 minutes. A thin wrapper:
 * `retryQueuedEmails` already does the whole resend, this just audits the
 * run (`actorId: null`, since a cron request has no session).
 */
export async function runEmailsCron() {
  const result = await retryQueuedEmails();
  await recordAudit({
    actorId: null,
    action: "cron.emails",
    summary: `${result.sent} sent, ${result.gaveUp} gave up, ${result.attempted} attempted`,
  });
  return result;
}
