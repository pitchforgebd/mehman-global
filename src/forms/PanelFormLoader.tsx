"use client";

import dynamic from "next/dynamic";

import { FormFrame, type FormContact } from "@/forms/FormFrame";

/**
 * Loads a contact panel's form on demand.
 *
 * `SectionRenderer` imports all 27 section renders statically — that is what
 * makes an unhandled section type a compile error — so anything a section
 * imports lands in every page's bundle, whether that page uses the section or
 * not. Importing the forms directly put react-hook-form on the privacy policy.
 *
 * Loading them through `next/dynamic` moves them into their own chunk, which
 * only a page with a contact panel fetches.
 */
const CandidateCv = dynamic(() => import("@/forms/ShortForms").then((m) => m.CandidateCvForm), {
  loading: FormSkeleton,
});

export function CandidateCvFormLoader({
  contact,
  trades,
  countries,
}: {
  contact: FormContact;
  trades: readonly string[];
  countries: readonly string[];
}) {
  return (
    <FormFrame contact={contact}>
      <CandidateCv trades={trades} countries={countries} />
    </FormFrame>
  );
}

const forms = {
  contact: dynamic(() => import("@/forms/ShortForms").then((m) => m.ContactForm), {
    loading: FormSkeleton,
  }),
  consultation: dynamic(() => import("@/forms/ShortForms").then((m) => m.ConsultationForm), {
    loading: FormSkeleton,
  }),
  "job-demand-quick": dynamic(
    () => import("@/forms/ShortForms").then((m) => m.QuickJobDemandForm),
    { loading: FormSkeleton },
  ),
} as const;

function FormSkeleton() {
  return (
    <div
      aria-busy="true"
      data-needs-js
      className="h-96 animate-pulse rounded-sm border-t-[5px] border-sun bg-paper shadow-(--shadow-lift)"
    />
  );
}

export function PanelFormLoader({
  kind,
  contact,
}: {
  kind: keyof typeof forms;
  contact: FormContact;
}) {
  const Form = forms[kind];
  const form =
    kind === "job-demand-quick" ? (
      <div className="rounded-sm border-t-[5px] border-sun bg-paper p-[clamp(1.375rem,3vw,2.375rem)] shadow-(--shadow-lift)">
        <Form />
      </div>
    ) : (
      <Form />
    );
  return <FormFrame contact={contact}>{form}</FormFrame>;
}
