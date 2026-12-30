"use client";

import { useActionState, useState } from "react";

import { saveSocialSettingsFormAction, type FormState } from "@/actions/settings-social";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import type { SocialSettings } from "@/server/settings/social";
import { keepValues } from "@/lib/keep-values";

type Social = SocialSettings["profiles"][number];

const NETWORKS: Social["network"][] = [
  "facebook",
  "linkedin",
  "instagram",
  "youtube",
  "whatsapp",
  "x",
];

function emptyProfile(): Social {
  return { network: "facebook", url: "" };
}

export function SocialSettingsForm({ values }: { values: SocialSettings }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveSocialSettingsFormAction,
    null,
  );
  const [profiles, setProfiles] = useState<Social[]>(values.profiles);

  function updateProfile(index: number, patch: Partial<Social>) {
    setProfiles((current) =>
      current.map((profile, i) => (i === index ? { ...profile, ...patch } : profile)),
    );
  }

  function addProfile() {
    setProfiles((current) => (current.length < 6 ? [...current, emptyProfile()] : current));
  }

  function removeProfile(index: number) {
    setProfiles((current) => current.filter((_, i) => i !== index));
  }

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-2xl flex-col gap-4">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <input type="hidden" name="profilesJson" value={JSON.stringify(profiles)} />

      <div className="flex flex-col gap-3">
        {profiles.map((profile, index) => (
          <div key={index} className="flex items-end gap-3">
            <div className="flex flex-col gap-2">
              <label htmlFor={`social-${index}-network`} className="text-sm font-medium text-ink">
                Network
              </label>
              <Select
                id={`social-${index}-network`}
                value={profile.network}
                onChange={(event) =>
                  updateProfile(index, { network: event.target.value as Social["network"] })
                }
                className="w-40"
              >
                {NETWORKS.map((network) => (
                  <option key={network} value={network}>
                    {network}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-1 flex-col gap-2">
              <label htmlFor={`social-${index}-url`} className="text-sm font-medium text-ink">
                URL
              </label>
              <Input
                id={`social-${index}-url`}
                type="url"
                value={profile.url}
                onChange={(event) => updateProfile(index, { url: event.target.value })}
              />
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => removeProfile(index)}
            >
              Remove
            </Button>
          </div>
        ))}
      </div>

      {profiles.length < 6 ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={addProfile}
        >
          Add profile
        </Button>
      ) : null}

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
