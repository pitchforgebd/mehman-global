"use client";

import { useActionState, useState } from "react";

import { saveContactSettingsFormAction, type FormState } from "@/actions/settings-contact";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import type { ContactSettings } from "@/server/settings/contact";
import type { Office } from "@/content/contract";
import { keepValues } from "@/lib/keep-values";

function emptyOffice(): Office {
  return {
    id: "",
    city: "",
    country: "",
    countryCode: "",
    address: "",
    phones: [""],
    mapQuery: "",
    isHeadOffice: false,
  };
}

/**
 * Contact & offices — docs/14 Phase 9a.
 *
 * Offices are kept in local state, not individual named fields: the list
 * grows and shrinks, and a hidden `officesJson` field carries the array
 * through the native POST so the save still works the way every other
 * admin screen's does (D-102).
 */
export function ContactSettingsForm({ values }: { values: ContactSettings }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveContactSettingsFormAction,
    null,
  );
  const [offices, setOffices] = useState<Office[]>(values.offices);

  function updateOffice(index: number, patch: Partial<Office>) {
    setOffices((current) =>
      current.map((office, i) => (i === index ? { ...office, ...patch } : office)),
    );
  }

  function updatePhone(index: number, phoneIndex: number, value: string) {
    setOffices((current) =>
      current.map((office, i) =>
        i === index
          ? { ...office, phones: office.phones.map((p, pi) => (pi === phoneIndex ? value : p)) }
          : office,
      ),
    );
  }

  function addPhone(index: number) {
    setOffices((current) =>
      current.map((office, i) =>
        i === index && office.phones.length < 3
          ? { ...office, phones: [...office.phones, ""] }
          : office,
      ),
    );
  }

  function removePhone(index: number, phoneIndex: number) {
    setOffices((current) =>
      current.map((office, i) =>
        i === index
          ? { ...office, phones: office.phones.filter((_, pi) => pi !== phoneIndex) }
          : office,
      ),
    );
  }

  function setHeadOffice(index: number) {
    setOffices((current) => current.map((office, i) => ({ ...office, isHeadOffice: i === index })));
  }

  function addOffice() {
    setOffices((current) => [...current, emptyOffice()]);
  }

  function removeOffice(index: number) {
    setOffices((current) => current.filter((_, i) => i !== index));
  }

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-3xl flex-col gap-4">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <input type="hidden" name="officesJson" value={JSON.stringify(offices)} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="phone"
          label="Phone"
          required
          {...(state?.fieldErrors?.phone?.[0] ? { error: state.fieldErrors.phone[0] } : {})}
        >
          {(props) => <Input {...props} name="phone" defaultValue={values.phone} maxLength={32} />}
        </Field>
        <Field id="whatsapp" label="WhatsApp (optional)">
          {(props) => (
            <Input {...props} name="whatsapp" defaultValue={values.whatsapp ?? ""} maxLength={32} />
          )}
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="email"
          label="Email"
          required
          {...(state?.fieldErrors?.email?.[0] ? { error: state.fieldErrors.email[0] } : {})}
        >
          {(props) => <Input {...props} name="email" type="email" defaultValue={values.email} />}
        </Field>
        <Field id="hours" label="Office hours" required>
          {(props) => <Input {...props} name="hours" defaultValue={values.hours} maxLength={80} />}
        </Field>
      </div>

      <section
        aria-labelledby="offices-heading"
        className="flex flex-col gap-4 border-t border-rule pt-6"
      >
        <div className="flex items-center justify-between">
          <h2 id="offices-heading" className="text-label text-ink-3">
            Offices
          </h2>
          <Button type="button" variant="secondary" size="sm" onClick={addOffice}>
            Add office
          </Button>
        </div>

        {state?.fieldErrors?.offices?.[0] ? (
          <AuthNotice tone="error">{state.fieldErrors.offices[0]}</AuthNotice>
        ) : null}

        {offices.map((office, index) => (
          <div key={index} className="flex flex-col gap-3 rounded-sm border border-rule p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field id={`office-${index}-city`} label="City" required>
                {(props) => (
                  <Input
                    {...props}
                    value={office.city}
                    onChange={(event) => updateOffice(index, { city: event.target.value })}
                  />
                )}
              </Field>
              <Field id={`office-${index}-country`} label="Country" required>
                {(props) => (
                  <Input
                    {...props}
                    value={office.country}
                    onChange={(event) => updateOffice(index, { country: event.target.value })}
                  />
                )}
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_6rem]">
              <Field id={`office-${index}-address`} label="Address" required>
                {(props) => (
                  <Input
                    {...props}
                    value={office.address}
                    onChange={(event) => updateOffice(index, { address: event.target.value })}
                  />
                )}
              </Field>
              <Field id={`office-${index}-countryCode`} label="Country code" required>
                {(props) => (
                  <Input
                    {...props}
                    value={office.countryCode}
                    maxLength={2}
                    onChange={(event) =>
                      updateOffice(index, { countryCode: event.target.value.toUpperCase() })
                    }
                  />
                )}
              </Field>
            </div>

            <Field id={`office-${index}-mapQuery`} label="Map search query" required>
              {(props) => (
                <Input
                  {...props}
                  value={office.mapQuery}
                  onChange={(event) => updateOffice(index, { mapQuery: event.target.value })}
                />
              )}
            </Field>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-ink">Phone numbers</span>
              {office.phones.map((phone, phoneIndex) => (
                <div key={phoneIndex} className="flex items-center gap-2">
                  <Input
                    aria-label={`Phone ${phoneIndex + 1} for ${office.city || "this office"}`}
                    value={phone}
                    onChange={(event) => updatePhone(index, phoneIndex, event.target.value)}
                    className="max-w-xs"
                  />
                  {office.phones.length > 1 ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => removePhone(index, phoneIndex)}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              ))}
              {office.phones.length < 3 ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="self-start"
                  onClick={() => addPhone(index)}
                >
                  Add phone
                </Button>
              ) : null}
            </div>

            <div className="flex items-center justify-between border-t border-rule pt-3">
              <Checkbox
                id={`office-${index}-head`}
                label="Head office"
                checked={office.isHeadOffice}
                onChange={() => setHeadOffice(index)}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => removeOffice(index)}
              >
                Remove office
              </Button>
            </div>
          </div>
        ))}
      </section>

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
