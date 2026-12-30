"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import {
  saveHeaderFooterSettingsFormAction,
  type FormState,
} from "@/actions/settings-header-footer";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { LinkValuePicker } from "@/components/admin/LinkValuePicker";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/Toast";
import type { LinkValue } from "@/sections/link";
import { keepValues } from "@/lib/keep-values";

export type HeaderFooterSettingsValues = {
  readonly primary: LinkValue;
  readonly secondary: LinkValue;
  readonly ctaTitle: string;
  readonly ctaDescription: string;
  readonly companyProfileMediaId: string | null;
};

/**
 * The header & footer settings form — docs/06 section 1.
 *
 * `LinkValuePicker` is a controlled component with no native form field of
 * its own, so each CTA is carried as one JSON-stringified hidden input,
 * parsed back by `src/actions/settings-header-footer.ts`.
 */
export function HeaderFooterSettingsForm({
  values,
  canUpload,
}: {
  values: HeaderFooterSettingsValues;
  /** `can(user, "media:upload")`, checked by the server page. */
  canUpload: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveHeaderFooterSettingsFormAction,
    null,
  );
  const toast = useToast();
  const seenState = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seenState.current) return;
    seenState.current = state;
    if (state.notice) toast(state.notice);
    else if (state.error) toast(state.error, "error");
  }, [state, toast]);

  const [primary, setPrimary] = useState<LinkValue>(values.primary);
  const [secondary, setSecondary] = useState<LinkValue>(values.secondary);
  const [companyProfileMediaId, setCompanyProfileMediaId] = useState(values.companyProfileMediaId);

  const tabs: TabItem[] = [
    {
      id: "header",
      label: "Header",
      content: (
        <div className="flex flex-col gap-6 pt-4">
          <input type="hidden" name="primary" value={JSON.stringify(primary)} />
          <Field id="primary-cta" label="Primary button">
            {() => <LinkValuePicker id="primary-cta" value={primary} onChange={setPrimary} />}
          </Field>

          <input type="hidden" name="secondary" value={JSON.stringify(secondary)} />
          <Field id="secondary-cta" label="Secondary button">
            {() => <LinkValuePicker id="secondary-cta" value={secondary} onChange={setSecondary} />}
          </Field>
        </div>
      ),
    },
    {
      id: "footer",
      label: "Footer",
      content: (
        <div className="flex flex-col gap-4 pt-4">
          <Field
            id="ctaTitle"
            label="Call-to-action band title"
            {...(state?.fieldErrors?.ctaTitle?.[0] ? { error: state.fieldErrors.ctaTitle[0] } : {})}
            required
          >
            {(props) => (
              <Input {...props} name="ctaTitle" defaultValue={values.ctaTitle} maxLength={160} />
            )}
          </Field>

          <Field
            id="ctaDescription"
            label="Call-to-action band description"
            {...(state?.fieldErrors?.ctaDescription?.[0]
              ? { error: state.fieldErrors.ctaDescription[0] }
              : {})}
            required
          >
            {(props) => (
              <Textarea
                {...props}
                name="ctaDescription"
                defaultValue={values.ctaDescription}
                maxLength={300}
                rows={3}
              />
            )}
          </Field>

          <input type="hidden" name="companyProfileMediaId" value={companyProfileMediaId ?? ""} />
          <MediaPicker
            id="companyProfile"
            label="Company profile (PDF)"
            help="Shown as a “Company profile” button in the footer of every page; it opens the PDF in a new tab to read. Leave empty to hide the button."
            value={companyProfileMediaId}
            onChange={setCompanyProfileMediaId}
            canUpload={canUpload}
            uploadKind="pdf"
            folder="documents"
          />
        </div>
      ),
    },
  ];

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-2xl flex-col gap-6">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <Tabs items={tabs} label="Header and footer settings" />

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
