"use client";

import { useActionState, useState } from "react";

import { saveBrandingSettingsFormAction, type FormState } from "@/actions/settings-branding";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

export type BrandingSettingsValues = {
  readonly logoMediaId: string | null;
  readonly faviconMediaId: string | null;
  readonly appIconMediaId: string | null;
  readonly primaryColor: string;
  readonly accentColor: string;
};

/**
 * The branding settings form — docs/09 section 9.
 *
 * `MediaPicker` is a controlled component with no native form field of its
 * own, so each one is paired with a hidden input mirroring its state — the
 * form still posts the chosen id natively, before hydration, same as every
 * other field here (D-102).
 */
export function BrandingSettingsForm({ values }: { values: BrandingSettingsValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveBrandingSettingsFormAction,
    null,
  );

  const [logoMediaId, setLogoMediaId] = useState(values.logoMediaId);
  const [faviconMediaId, setFaviconMediaId] = useState(values.faviconMediaId);
  const [appIconMediaId, setAppIconMediaId] = useState(values.appIconMediaId);

  return (
    <form action={action} className="flex max-w-2xl flex-col gap-6">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <input type="hidden" name="logoMediaId" value={logoMediaId ?? ""} />
      <MediaPicker
        id="logo"
        label="Logo"
        help="The supplied mark is a JPEG on white — it will show a white box on the dark header
          band and footer until a transparent version is uploaded. Leave blank to keep the
          built-in mark."
        value={logoMediaId}
        onChange={setLogoMediaId}
      />

      <input type="hidden" name="faviconMediaId" value={faviconMediaId ?? ""} />
      <MediaPicker
        id="favicon"
        label="Favicon"
        help="Shown in the browser tab. Leave blank to keep the built-in icon."
        value={faviconMediaId}
        onChange={setFaviconMediaId}
      />

      <input type="hidden" name="appIconMediaId" value={appIconMediaId ?? ""} />
      <MediaPicker
        id="appIcon"
        label="App icon"
        help="Used for the home-screen icon on a phone. Leave blank to keep the built-in icon."
        value={appIconMediaId}
        onChange={setAppIconMediaId}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="primaryColor"
          label="Primary colour"
          help="A hex value, e.g. #1f6f4a. Rejected if it fails contrast against the page
            background."
          {...(state?.fieldErrors?.primaryColor?.[0]
            ? { error: state.fieldErrors.primaryColor[0] }
            : {})}
        >
          {(props) => (
            <Input
              {...props}
              name="primaryColor"
              defaultValue={values.primaryColor}
              maxLength={20}
            />
          )}
        </Field>

        <Field
          id="accentColor"
          label="Accent colour"
          help="A hex value, e.g. #d98c2b."
          {...(state?.fieldErrors?.accentColor?.[0]
            ? { error: state.fieldErrors.accentColor[0] }
            : {})}
        >
          {(props) => (
            <Input {...props} name="accentColor" defaultValue={values.accentColor} maxLength={20} />
          )}
        </Field>
      </div>

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save branding"}
      </Button>
    </form>
  );
}
