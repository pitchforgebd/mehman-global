"use client";

import { Component, type ReactNode } from "react";

import { formCopy } from "@/content/module-copy";

/** Where to reach the agency when a form cannot be shown. */
export type FormContact = { readonly phone: string; readonly email: string };

/**
 * Around every form that loads on demand (D-169).
 *
 * A form's code arrives after the page. When it never arrives (scripts are off,
 * or a poor connection drops the file) the visitor used to be left looking at
 * an empty box. Both cases now say so and give the phone number and email.
 */
export class FormFrame extends Component<
  { contact: FormContact; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    const { contact, children } = this.props;
    if (this.state.failed) {
      return (
        <Notice text={formCopy.failed} contact={contact}>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-fit font-semibold text-brand-deep underline underline-offset-4"
          >
            {formCopy.reload}
          </button>
        </Notice>
      );
    }
    return (
      <>
        <noscript>
          <Notice text={formCopy.noScript} contact={contact} />
        </noscript>
        {children}
      </>
    );
  }
}

function Notice({
  text,
  contact,
  children,
}: {
  text: string;
  contact: FormContact;
  children?: ReactNode;
}) {
  const link = "font-semibold text-brand-deep underline underline-offset-4";
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-sm border-t-[5px] border-sun bg-paper p-[clamp(1.375rem,3vw,2.375rem)] text-ink shadow-(--shadow-lift)"
    >
      <p>{text}</p>
      <p className="flex flex-wrap gap-x-6 gap-y-2">
        <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className={link}>
          {contact.phone}
        </a>
        <a href={`mailto:${contact.email}`} className={link}>
          {contact.email}
        </a>
      </p>
      {children}
    </div>
  );
}
