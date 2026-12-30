import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { sendMail, type OutgoingMail } from "@/server/mail/transport";

/**
 * Sends staff's own reply to a lead, and says so only when it went (D-176).
 *
 * The outcome used to be dropped, so "Reply sent." appeared with the mail
 * server refusing, and on a site with no mail settings, where nothing can be.
 */
export async function sendLeadReply(mail: OutgoingMail): Promise<Result<null>> {
  const outcome = await sendMail(mail);
  if (outcome.transport === "console") {
    return fail(
      "Nothing was sent: the site has no e-mail settings yet. Add them under Settings > Email settings, or write from your own mailbox.",
    );
  }
  if (!outcome.sent) {
    return fail(
      "The mail server did not take it, so it has not reached them. It stays in the queue to be tried again; check Settings > Email settings.",
    );
  }
  return ok(null);
}
