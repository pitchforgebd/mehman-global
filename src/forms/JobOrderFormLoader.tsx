"use client";

import dynamic from "next/dynamic";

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
      <div className="flex flex-col gap-4" aria-busy="true">
        <p className="text-sm text-ink-3">Loading the form…</p>
        <div className="h-64 animate-pulse rounded-lg border border-rule bg-paper-2" />
      </div>
    ),
  },
);

export function JobOrderFormLoader() {
  return <JobOrderForm />;
}
