"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch, type FieldPath } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";

import { submitJobOrder } from "@/actions/public-forms";
import { Button } from "@/components/ui/Button";
import { DocumentPicker } from "@/forms/DocumentPicker";
import {
  CaptchaField,
  ConsentField,
  Honeypot,
  PENDING_FORM_TOKEN,
  SelectField,
  SubmittedNotice,
  TextField,
  TextareaField,
  useFormToken,
} from "@/forms/FormShell";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import {
  AGE_RANGES,
  CATEGORIES,
  CONDITIONS,
  DEPLOYMENT_PERIODS,
  EXPERIENCE,
  STAGED_DEPARTURES,
  VISA_ARRANGEMENTS,
  jobOrderSchema,
  totalQuantity,
  type JobOrderValues,
} from "@/forms/schemas";

/**
 * The full job order — docs/10 section 2. A trade asks for its name, a
 * headcount and a salary; everything else about it is behind "More about this
 * trade" (D-169).
 *
 * Five steps, because the form is long and an employer filling it in has to be
 * able to put it down. What that costs us:
 *
 *  - **Per-step validation.** Only the current step's fields are checked, so a
 *    blank step four cannot block someone on step two.
 *  - **Persistence.** Everything except files is written to `sessionStorage`
 *    on change, so a refresh or an accidental back does not lose twenty
 *    minutes of typing. It is session storage rather than local: a demand
 *    letter left in a shared browser for a week is a data problem.
 *  - **A live total.** The headcount is summed as rows are added, and
 *    recomputed on the server (`src/actions/public-forms.ts`), because the
 *    number is the thing the whole demand is priced on and a client-sent
 *    total is never trusted.
 *
 * Step four's files are kept as real `File[]` in local state, outside both
 * RHF and `sessionStorage`, and uploaded only once step five actually
 * submits — see `onValid` below.
 */
const STEPS = [
  "Employer details",
  "Manpower requirements",
  "Employment conditions",
  "Documents",
  "Review and submit",
] as const;

const STEP_FIELDS: FieldPath<JobOrderValues>[][] = [
  ["company", "reference", "date", "country", "city", "contactPerson", "email", "phone"],
  ["rows", "testCriteria", "stagedDepartures", "neededBy"],
  ["overtime"],
  [],
  ["consent"],
];

const MAX_FILES = 3;

const CONDITION_LABELS: Record<keyof typeof CONDITIONS, string> = {
  contractPeriod: "Contract period",
  workingHours: "Working hours and weekly off",
  food: "Food",
  transport: "Transportation",
  accommodation: "Accommodation",
  insurance: "Insurance, medical and iqama",
  joiningTicket: "Joining air ticket",
  returnTicket: "Return air ticket",
  serviceCharges: "Service charges and fee terms",
  recruitmentMode: "Mode of recruitment",
};

const CONDITION_FIELDS = Object.keys(CONDITIONS) as (keyof typeof CONDITIONS)[];

const STORAGE_KEY = "mgs.job-order.draft";

const emptyRow = { profession: "", quantity: 1, salary: "" };

export function JobOrderForm({ countries }: { countries: readonly string[] }) {
  const prefix = useId();
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [reference, setReference] = useState<string | undefined>(undefined);
  // The real `File` objects, not just their names — step 5's submit needs
  // the bytes, and these never go through RHF or `sessionStorage` (a demand
  // letter left in a shared browser's storage for a week is a data problem).
  const [letter, setLetter] = useState<File[]>([]);
  const [others, setOthers] = useState<File[]>([]);
  const files = [...letter, ...others];
  const restored = useRef(false);
  const captcha = useFormToken();

  const form = useForm<JobOrderValues>({
    resolver: standardSchemaResolver(jobOrderSchema),
    // `date` starts empty and is filled on mount: calling `new Date()` while
    // rendering makes the output unstable, and Next refuses to prerender a
    // client component that does it. `formToken` starts as a non-empty
    // placeholder so client-side validation passes; the real token from
    // `useFormToken` is merged in at submit time (see `FormShell.tsx`).
    defaultValues: { date: "", rows: [{ ...emptyRow }], formToken: PENDING_FORM_TOKEN },
  });

  const {
    control,
    register,
    handleSubmit,
    trigger,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = form;

  const rows = useFieldArray({ control, name: "rows" });
  // `useWatch` types every field optional; `defaultValues` above fills them all.
  const watched = useWatch({ control }) as JobOrderValues;
  const total = totalQuantity(watched.rows ?? []);

  // Restore before the first save, so an empty form does not overwrite a draft.
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) reset(JSON.parse(saved) as JobOrderValues, { keepDefaultValues: true });
    } catch {
      // A blocked or corrupt store is not worth failing the form over.
    }

    if (!form.getValues("date")) {
      form.setValue("date", new Date().toISOString().slice(0, 10));
    }
    restored.current = true;
  }, [reset, form]);

  useEffect(() => {
    if (!restored.current) return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(watched));
    } catch {
      // Private browsing, quota, or a user who blocked storage.
    }
  }, [watched]);

  async function next() {
    const fields = STEP_FIELDS[step] ?? [];
    const valid = fields.length === 0 ? true : await trigger(fields, { shouldFocus: true });
    if (valid) setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }

  function clearDraft() {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* nothing to clear */
    }
  }

  if (submitted) {
    return (
      <SubmittedNotice
        {...(reference ? { reference } : {})}
        onReset={() => {
          clearDraft();
          reset();
          setLetter([]);
          setOthers([]);
          setStep(0);
          setSubmitted(false);
          setReference(undefined);
        }}
      />
    );
  }

  async function onValid(values: JobOrderValues) {
    const result = await submitJobOrder(
      { ...values, formToken: captcha.token ?? "" },
      files.map((file) => ({ name: file.name, blob: file })),
    );

    if (!result.ok) {
      setError("root", { type: "server", message: result.error });
      const country = result.fieldErrors?.country?.[0];
      if (country) {
        setError("country", { type: "server", message: country });
        setStep(0);
      }
      return;
    }

    clearDraft();
    setReference(result.data.reference);
    setSubmitted(true);
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(onValid)(event)}
      className="relative flex flex-col gap-8"
    >
      <Honeypot register={register("website")} />

      {errors.root?.message ? (
        <p className="text-sm text-danger" role="alert">
          {errors.root.message}
        </p>
      ) : null}

      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,3.4fr)_minmax(0,8.6fr)]">
        <StepRail current={step} onSelect={setStep} />

        <div className="flex flex-col gap-6 rounded-sm border-t-[5px] border-sun bg-paper p-[clamp(1.375rem,3vw,2.375rem)] shadow-(--shadow-lift)">
          <h2 className="text-[1.6rem] leading-tight font-bold">
            <span className="tabular block text-base font-semibold text-brand-deep">
              Step {step + 1} of {STEPS.length}
            </span>
            {STEPS[step]}
          </h2>

          {step === 0 ? (
            <div className="flex flex-col gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  id={`${prefix}-company`}
                  label="Company name"
                  required
                  autoComplete="organization"
                  error={errors.company}
                  register={register("company")}
                />
                <TextField
                  id={`${prefix}-reference`}
                  label="Your job order reference"
                  error={errors.reference}
                  register={register("reference")}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  id={`${prefix}-date`}
                  label="Date"
                  type="date"
                  required
                  error={errors.date}
                  register={register("date")}
                />
                <SelectField
                  id={`${prefix}-country`}
                  label="Country of deployment"
                  required
                  options={countries}
                  error={errors.country}
                  register={register("country")}
                />
              </div>

              <TextField
                id={`${prefix}-city`}
                label="City or project location"
                error={errors.city}
                register={register("city")}
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  id={`${prefix}-contact`}
                  label="Contact person"
                  required
                  autoComplete="name"
                  error={errors.contactPerson}
                  register={register("contactPerson")}
                />
                <TextField
                  id={`${prefix}-email`}
                  label="Business email"
                  type="email"
                  required
                  autoComplete="email"
                  error={errors.email}
                  register={register("email")}
                />
              </div>

              <TextField
                id={`${prefix}-phone`}
                label="Phone or WhatsApp"
                type="tel"
                required
                autoComplete="tel"
                error={errors.phone}
                register={register("phone")}
              />
            </div>
          ) : null}

          {step === 1 ? (
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-paper-2 px-4 py-3">
                <span className="text-label text-ink-3">Total headcount</span>
                <span className="tabular text-h3 text-ink" data-testid="job-order-total">
                  {total}
                </span>
              </div>

              {errors.rows?.message ? (
                <p className="text-sm text-danger" role="alert">
                  {errors.rows.message}
                </p>
              ) : null}

              <ul className="flex flex-col gap-5">
                {rows.fields.map((field, index) => (
                  <li
                    key={field.id}
                    className="flex flex-col gap-5 rounded-lg border border-rule p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="tabular text-code text-ink-3">
                        Trade {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="flex items-center gap-1">
                        <IconButton
                          label="Duplicate this trade"
                          icon="copy"
                          onClick={() => rows.insert(index + 1, { ...watched.rows[index]! })}
                        />
                        <IconButton
                          label="Remove this trade"
                          icon="close"
                          disabled={rows.fields.length === 1}
                          onClick={() => rows.remove(index)}
                        />
                      </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.4fr)]">
                      <TextField
                        id={`${prefix}-rows-${index}-profession`}
                        label="Trade and grade"
                        required
                        placeholder="Welder, 6G"
                        error={errors.rows?.[index]?.profession}
                        register={register(`rows.${index}.profession`)}
                      />
                      <TextField
                        id={`${prefix}-rows-${index}-quantity`}
                        label="Headcount"
                        type="number"
                        required
                        error={errors.rows?.[index]?.quantity}
                        register={register(`rows.${index}.quantity`, { valueAsNumber: true })}
                      />
                      <TextField
                        id={`${prefix}-rows-${index}-salary`}
                        label="Monthly salary"
                        placeholder="SAR 1,800"
                        error={errors.rows?.[index]?.salary}
                        register={register(`rows.${index}.salary`)}
                      />
                    </div>

                    <details>
                      <summary className="w-fit cursor-pointer font-semibold text-brand-deep underline-offset-4 hover:underline">
                        More about this trade
                      </summary>
                      <div className="mt-5 flex flex-col gap-5">
                        <SelectField
                          id={`${prefix}-rows-${index}-category`}
                          label="Category"
                          options={CATEGORIES}
                          error={errors.rows?.[index]?.category}
                          register={register(`rows.${index}.category`)}
                        />
                        <div className="grid gap-5 sm:grid-cols-2">
                          <SelectField
                            id={`${prefix}-rows-${index}-experience`}
                            label="Experience"
                            options={EXPERIENCE}
                            error={errors.rows?.[index]?.experience}
                            register={register(`rows.${index}.experience`)}
                          />
                          <SelectField
                            id={`${prefix}-rows-${index}-age`}
                            label="Age requirement"
                            options={AGE_RANGES}
                            error={errors.rows?.[index]?.age}
                            register={register(`rows.${index}.age`)}
                          />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                          <SelectField
                            id={`${prefix}-rows-${index}-visa`}
                            label="Visa or work permit"
                            options={VISA_ARRANGEMENTS}
                            error={errors.rows?.[index]?.visaArrangement}
                            register={register(`rows.${index}.visaArrangement`)}
                          />
                          <SelectField
                            id={`${prefix}-rows-${index}-period`}
                            label="Deployment period"
                            options={DEPLOYMENT_PERIODS}
                            error={errors.rows?.[index]?.deploymentPeriod}
                            register={register(`rows.${index}.deploymentPeriod`)}
                          />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-3">
                          <TextField
                            id={`${prefix}-rows-${index}-visa-profession`}
                            label="Visa profession"
                            error={errors.rows?.[index]?.visaProfession}
                            register={register(`rows.${index}.visaProfession`)}
                          />
                          <TextField
                            id={`${prefix}-rows-${index}-project`}
                            label="Project reference"
                            error={errors.rows?.[index]?.projectReference}
                            register={register(`rows.${index}.projectReference`)}
                          />
                          <TextField
                            id={`${prefix}-rows-${index}-centre`}
                            label="Trade test centre"
                            error={errors.rows?.[index]?.testCentre}
                            register={register(`rows.${index}.testCentre`)}
                          />
                        </div>

                        <TextareaField
                          id={`${prefix}-rows-${index}-description`}
                          label="Job description"
                          rows={3}
                          error={errors.rows?.[index]?.description}
                          register={register(`rows.${index}.description`)}
                        />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>

              <Button
                type="button"
                variant="secondary"
                icon="plus"
                iconPosition="start"
                className="w-fit"
                disabled={rows.fields.length >= 30}
                onClick={() => rows.append({ ...emptyRow })}
              >
                Add another trade
              </Button>

              <TextareaField
                id={`${prefix}-criteria`}
                label="Test criteria you will accept"
                rows={3}
                error={errors.testCriteria}
                register={register("testCriteria")}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <SelectField
                  id={`${prefix}-staged`}
                  label="Staged departures"
                  options={STAGED_DEPARTURES}
                  error={errors.stagedDepartures}
                  register={register("stagedDepartures")}
                />
                <TextField
                  id={`${prefix}-needed`}
                  label="Needed on site by"
                  type="date"
                  error={errors.neededBy}
                  register={register("neededBy")}
                />
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {CONDITION_FIELDS.map((field) => (
                <SelectField
                  key={field}
                  id={`${prefix}-${field}`}
                  label={CONDITION_LABELS[field]}
                  options={CONDITIONS[field]}
                  error={errors[field]}
                  register={register(field)}
                />
              ))}

              <TextField
                id={`${prefix}-overtime`}
                label="Overtime basis"
                error={errors.overtime}
                register={register("overtime")}
              />
              <TextareaField
                id={`${prefix}-benefits`}
                label="Holidays and other benefits"
                rows={3}
                error={errors.benefits}
                register={register("benefits")}
              />
              <TextareaField
                id={`${prefix}-sponsor`}
                label="Visa sponsor details"
                rows={3}
                error={errors.sponsor}
                register={register("sponsor")}
              />

              <div className="sm:col-span-2">
                <TextareaField
                  id={`${prefix}-description`}
                  label="General description"
                  rows={4}
                  error={errors.description}
                  register={register("description")}
                />
              </div>

              <div className="sm:col-span-2">
                <TextareaField
                  id={`${prefix}-notes`}
                  label="Additional terms"
                  rows={4}
                  help="Anything that should appear in the demand letter but is not covered above."
                  error={errors.notes}
                  register={register("notes")}
                />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="flex flex-col gap-6">
              <DocumentPicker
                id={`${prefix}-letter`}
                label="Demand letter"
                help="Signed copy if you have it. A draft is fine to start."
                max={1}
                files={letter}
                onChange={setLetter}
              />
              <DocumentPicker
                id={`${prefix}-others`}
                label="Other documents"
                help="Power of attorney, agreement, sample contract. Up to two files."
                max={MAX_FILES - 1}
                files={others}
                onChange={setOthers}
              />
            </div>
          ) : null}

          {step === 4 ? (
            <div className="flex flex-col gap-6">
              <Summary
                files={files.map((file) => file.name)}
                values={watched}
                total={total}
                onEdit={setStep}
              />

              <p className="measure text-sm text-ink-2">
                By submitting this order you confirm that the terms above are the terms you will
                offer, and that they comply with the labour law of the country of deployment.
              </p>

              <CaptchaField
                id={`${prefix}-captcha`}
                question={captcha.question}
                failed={captcha.failed}
                error={errors.captchaAnswer}
                register={register("captchaAnswer")}
              />

              <ConsentField
                id={`${prefix}-consent`}
                error={errors.consent}
                register={register("consent")}
              />
            </div>
          ) : null}

          <div className="mt-2 flex flex-wrap items-center gap-3">
            {step > 0 ? (
              <Button type="button" variant="secondary" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            ) : null}

            {step < STEPS.length - 1 ? (
              /* Keyed apart: without it React reuses one DOM node and flips its
             type to "submit" during the click, which then submits. */
              <Button key="continue" type="button" icon="arrowRight" onClick={() => void next()}>
                Continue
              </Button>
            ) : (
              <Button key="submit" type="submit" icon="arrowRight" disabled={isSubmitting}>
                {isSubmitting ? "Submitting…" : "Submit job order"}
              </Button>
            )}

            <button
              type="button"
              onClick={() => {
                if (window.confirm("Clear everything you have entered?")) {
                  clearDraft();
                  reset();
                  setLetter([]);
                  setOthers([]);
                  setStep(0);
                }
              }}
              className="ml-auto text-sm text-ink-3 underline-offset-4 hover:text-ink hover:underline"
            >
              Reset form
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function StepRail({ current, onSelect }: { current: number; onSelect: (step: number) => void }) {
  return (
    <ol
      data-theme="inverse"
      className="grid grid-cols-5 gap-1 rounded-sm bg-brand-band p-3.5 text-paper lg:grid-cols-1"
    >
      {STEPS.map((label, index) => {
        const state = index === current ? "current" : index < current ? "done" : "todo";
        return (
          <li key={label}>
            <button
              type="button"
              // Only steps already reached are selectable: jumping ahead would
              // skip the validation that makes each step worth having.
              disabled={index > current}
              onClick={() => onSelect(index)}
              aria-current={state === "current" ? "step" : undefined}
              className={cx(
                // No colour transition: the number inside inherits it, and WebKit
                // can hold white text on the new pale ground part-way through.
                "flex min-h-14 w-full items-center justify-center gap-3.5 rounded-sm p-2 text-left leading-[1.3] font-semibold lg:justify-start lg:p-3",
                state === "current" ? "bg-sun text-ink" : "text-paper/85",
                state === "done" && "hover:bg-paper/10",
              )}
            >
              <span
                className={cx(
                  "tabular grid size-8 shrink-0 place-items-center rounded-full border-2",
                  state === "current" && "border-brand-band bg-brand-band text-paper",
                  state === "done" && "border-brand bg-brand text-brand-ink",
                  state === "todo" && "border-paper/35",
                )}
              >
                {index + 1}
              </span>
              <span className="sr-only lg:not-sr-only">{label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function IconButton({
  label,
  icon,
  onClick,
  disabled,
}: {
  label: string;
  icon: "copy" | "close";
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-sm p-2 text-ink-3 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink disabled:opacity-40"
    >
      <Icon name={icon} size="sm" label={label} />
    </button>
  );
}

function Summary({
  files,
  values,
  total,
  onEdit,
}: {
  files: string[];
  values: Partial<JobOrderValues>;
  total: number;
  onEdit: (step: number) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <SummaryBlock title="Employer" step={0} onEdit={onEdit}>
        <SummaryRow label="Company" value={values.company} />
        <SummaryRow label="Contact" value={values.contactPerson} />
        <SummaryRow label="Email" value={values.email} />
        <SummaryRow label="Phone" value={values.phone} />
        <SummaryRow label="Country" value={values.country} />
        <SummaryRow label="City" value={values.city} />
        <SummaryRow label="Date" value={values.date} />
      </SummaryBlock>

      <SummaryBlock title={`Manpower — ${total} in total`} step={1} onEdit={onEdit}>
        {(values.rows ?? []).map((row, index) => (
          <SummaryRow
            key={index}
            label={row.profession || `Trade ${index + 1}`}
            value={[row.quantity || 0, row.salary].filter(Boolean).join(", ")}
          />
        ))}
        <SummaryRow label="Test criteria" value={values.testCriteria} />
        <SummaryRow label="Staged departures" value={values.stagedDepartures} />
        <SummaryRow label="Needed on site by" value={values.neededBy} />
      </SummaryBlock>

      <SummaryBlock title="Conditions" step={2} onEdit={onEdit}>
        {CONDITION_FIELDS.map((field) => (
          <SummaryRow key={field} label={CONDITION_LABELS[field]} value={values[field]} />
        ))}
        <SummaryRow label="Overtime basis" value={values.overtime} />
        <SummaryRow label="Description" value={values.description} />
        <SummaryRow label="Additional terms" value={values.notes} />
      </SummaryBlock>

      <SummaryBlock title="Documents" step={3} onEdit={onEdit}>
        <SummaryRow label="Files" value={files.join(", ")} />
      </SummaryBlock>
    </div>
  );
}

function SummaryBlock({
  title,
  step,
  onEdit,
  children,
}: {
  title: string;
  step: number;
  onEdit: (step: number) => void;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-rule bg-paper-2 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-medium text-ink">{title}</h3>
        <button
          type="button"
          onClick={() => onEdit(step)}
          className="text-sm text-brand-deep underline-offset-4 hover:underline"
        >
          Edit
        </button>
      </div>
      <dl className="mt-3 flex flex-col divide-y divide-rule border-t border-rule">{children}</dl>
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value?: string | number | undefined }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 py-2 text-sm">
      <dt className="text-ink-3">{label}</dt>
      <dd className="text-ink">{value ? String(value) : "Not given"}</dd>
    </div>
  );
}
