import "server-only";

import type { OutgoingMail } from "@/server/mail/transport";

/**
 * The two transactional emails Phase 5 sends — docs/07 section 2.
 *
 * Text first and HTML second, both built from the same strings. A password
 * reset that arrives as an empty message because the client blocks HTML is a
 * support call, and a reset link is the one email that must not need a second
 * attempt.
 *
 * No images, no tracking pixel, no layout table. These go to one or two staff
 * accounts, and every decoration in them is a thing that can make a mail filter
 * take the message for spam — which for a reset link means a locked-out owner.
 */

/** The minimum markup that renders the same in Outlook and in Gmail. */
function wrap(lines: string[]): string {
  const paragraphs = lines
    .filter(Boolean)
    .map((line) => `<p style="margin:0 0 12px">${escapeHtml(line)}</p>`)
    .join("");

  return [
    '<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;',
    'font-size:15px;line-height:1.6;color:#1b1b1b;max-width:36em">',
    paragraphs,
    "</div>",
  ].join("");
}

/**
 * Escaped by hand, because this is the one place in the project that builds
 * markup from a string rather than rendering it through React — and a display
 * name is attacker-controlled the moment Phase 6 lets an admin invite someone.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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
