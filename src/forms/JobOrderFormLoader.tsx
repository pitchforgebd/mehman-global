"use client";

import dynamic from "next/dynamic";

import { FormFrame, type FormContact } from "@/forms/FormFrame";

/**
 * Loads the job order form in the browser only.
 *
 * `useFieldArray` gives each repeatable row a `crypto.randomUUID()` key, which
 * is a different value on every render — so Next refuses to prerender it, and
 * rightly: a prerendered shell whose keys differ from the client's is a
 * hydration mismatch waiting to happen.
 *
 * Nothing is lost by skipping the server render. The form is a client island
 * either way, and the page around it — heading, intro, chrome — is still
 * static and still in the HTML.
 */
const JobOrderForm = dynamic(
  () => import("@/forms/JobOrderForm").then((module) => module.JobOrderForm),
  {
    ssr: false,
    loading: () => (
      <div data-needs-js className="flex flex-col gap-4" aria-busy="true">
        <p className="text-base text-ink-2">Loading the form…</p>
        <div className="h-64 animate-pulse rounded-sm border-t-[5px] border-sun bg-paper shadow-(--shadow-lift)" />
      </div>
    ),
  },
);

export function JobOrderFormLoader({
  contact,
  countries,
}: {
  contact: FormContact;
  countries: readonly string[];
}) {
  return (
    <FormFrame contact={contact}>
      <JobOrderForm countries={countries} />
    </FormFrame>
  );
}
