import "server-only";

import { wrap } from "@/server/mail/templates/shared";
import type { OutgoingMail } from "@/server/mail/transport";

/**
 * The two transactional emails Phase 5 sends — docs/07 section 2.
 *
 * Text first and HTML second, both built from the same strings. A password
 * reset that arrives as an empty message because the client blocks HTML is a
 * support call, and a reset link is the one email that must not need a second
 * attempt.
 */

export function passwordResetEmail(input: {
  to: string;
  name: string;
  url: string;
  minutes: number;
}): OutgoingMail {
  const lines = [
    `Hello ${input.name},`,
    "Somebody asked to reset the password for your Mehman Global Services admin account.",
    `Open this link to choose a new one. It works once and expires in ${input.minutes} minutes:`,
    input.url,
    "If this was not you, nothing has changed and you can ignore this message. Your current password still works.",
  ];

  return {
    template: "password-reset",
    to: input.to,
    subject: "Reset your Mehman Global Services admin password",
    text: lines.join("\n\n"),
    html: wrap(lines),
    // The URL is deliberately absent: an email log is read by anyone with
    // `settings:view`, and a live reset link in it is a way in.
    payload: { name: input.name, expiresInMinutes: input.minutes },
  };
}

export function inviteEmail(input: {
  to: string;
  name: string;
  invitedBy: string;
  roleName: string;
  url: string;
  hours: number;
}): OutgoingMail {
  const lines = [
    `Hello ${input.name},`,
    `${input.invitedBy} has invited you to the Mehman Global Services admin as ${input.roleName}.`,
    `Open this link to set your password and sign in. It works once and expires in ${input.hours} hours:`,
    input.url,
    "If you were not expecting this, ignore the message and the invitation will lapse.",
  ];

  return {
    template: "invite",
    to: input.to,
    subject: "You have been invited to the Mehman Global Services admin",
    text: lines.join("\n\n"),
    html: wrap(lines),
    payload: { name: input.name, roleName: input.roleName, expiresInHours: input.hours },
  };
}
