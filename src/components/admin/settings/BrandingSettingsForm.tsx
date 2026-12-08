"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { getMediaByIdAction } from "@/actions/page-publish";
import { saveBrandingSettingsFormAction, type FormState } from "@/actions/settings-branding";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { previewOf } from "@/components/admin/media/MediaGrid";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";

export type BrandingSettingsValues = {
  readonly logoMediaId: string | null;
  readonly faviconMediaId: string | null;
  readonly appIconMediaId: string | null;
  readonly logoScale: number;
  readonly primaryColor: string;
  readonly accentColor: string;
};

/** Matches `Logo.tsx`'s own base sizes — the preview has to agree with what
    the public site actually renders, or "perfect" here would not be. */
const HEADER_BASE_PX = 48;
const FOOTER_BASE_PX = 64;

/**
 * The branding settings form — docs/09 section 9.
 *
 * `MediaPicker` is a controlled component with no native form field of its
 * own, so each one is paired with a hidden input mirroring its state — the
 * form still posts the chosen id natively, before hydration, same as every
 * other field here (D-102).
 */
export function BrandingSettingsForm({
  values,
  canUpload,
  maxSourceBytes,
}: {
  values: BrandingSettingsValues;
  /** `can(user, "media:upload")`, checked by the server page — a form has no
      business re-deciding its own permission. */
  canUpload: boolean;
  maxSourceBytes: number;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveBrandingSettingsFormAction,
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

  const [logoMediaId, setLogoMediaId] = useState(values.logoMediaId);
  const [faviconMediaId, setFaviconMediaId] = useState(values.faviconMediaId);
  const [appIconMediaId, setAppIconMediaId] = useState(values.appIconMediaId);
  const [logoScale, setLogoScale] = useState(values.logoScale);
  const [logoSrc, setLogoSrc] = useState<string | null>(null);

  // The preview needs the logo's own resolved URL, not just its id —
  // `MediaPicker` already looks this up for its own filename display, kept
  // separate here because the preview needs the `src` itself. The "cleared"
  // case is handled in the `onChange` below, not here (`SeoTab.tsx`'s own
  // `ogImageSrc` follows the same split) — setting state synchronously in an
  // effect body, even on an early-return branch, is what the lint rule flags.
  //
  // `previewOf`, not `result.data.src`: an image's `src` is the bare path
  // `next/image`'s custom loader expects (`src/lib/image-loader.ts`), with no
  // width suffix and therefore not a URL this plain `<img>` can fetch at all —
  // `previewOf` is the same resolver `MediaGrid`'s own detail panel already
  // uses for exactly this reason.
  useEffect(() => {
    if (!logoMediaId) return;
    let active = true;
    void getMediaByIdAction({ id: logoMediaId }).then((result) => {
      if (active && result.ok && result.data) setLogoSrc(previewOf(result.data));
    });
    return () => {
      active = false;
    };
  }, [logoMediaId]);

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
        onChange={(id) => {
          setLogoMediaId(id);
          if (!id) setLogoSrc(null);
        }}
        canUpload={canUpload}
        maxSourceBytes={maxSourceBytes}
        folder="branding"
      />

      <Field
        id="logoScale"
        label="Logo size"
        help="A percentage of the built-in size — 100 is today's size, lower shrinks it, higher
          enlarges it. Applies to both previews below, in the header and footer both."
        {...(state?.fieldErrors?.logoScale?.[0] ? { error: state.fieldErrors.logoScale[0] } : {})}
      >
        {(props) => (
          <Input
            {...props}
            type="number"
            name="logoScale"
            min={50}
            max={200}
            step={5}
            value={logoScale}
            onChange={(event) => {
              const next = Number.parseInt(event.target.value, 10);
              setLogoScale(Number.isNaN(next) ? logoScale : next);
            }}
            className="w-24"
          />
        )}
      </Field>

      {logoMediaId ? (
        <div className="flex flex-wrap gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-label text-ink-3">Header preview</p>
            <div className="flex h-18 items-center rounded-sm border border-rule bg-paper px-4">
              {logoSrc ? (
                // Matches the real header's own <Logo> call: a plain <img>,
                // not next/image, for a settings-screen preview that needs no
                // responsive srcset of its own.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoSrc}
                  alt=""
                  style={{
                    width: Math.round((HEADER_BASE_PX * logoScale) / 100),
                    height: Math.round((HEADER_BASE_PX * logoScale) / 100),
                  }}
                  className="object-contain"
                />
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-label text-ink-3">Footer preview</p>
            <div className="flex items-center rounded-sm bg-brand-band px-4 py-5">
              {logoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoSrc}
                  alt=""
                  style={{
                    width: Math.round((FOOTER_BASE_PX * logoScale) / 100),
                    height: Math.round((FOOTER_BASE_PX * logoScale) / 100),
                  }}
                  className="object-contain"
                />
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <input type="hidden" name="faviconMediaId" value={faviconMediaId ?? ""} />
      <MediaPicker
        id="favicon"
        label="Favicon"
        help="Shown in the browser tab. Leave blank to keep the built-in icon."
        value={faviconMediaId}
        onChange={setFaviconMediaId}
        canUpload={canUpload}
        maxSourceBytes={maxSourceBytes}
        folder="branding"
      />

      <input type="hidden" name="appIconMediaId" value={appIconMediaId ?? ""} />
      <MediaPicker
        id="appIcon"
        label="App icon"
        help="Used for the home-screen icon on a phone. Leave blank to keep the built-in icon."
        value={appIconMediaId}
        onChange={setAppIconMediaId}
        canUpload={canUpload}
        maxSourceBytes={maxSourceBytes}
        folder="branding"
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
