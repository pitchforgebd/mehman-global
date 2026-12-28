"use client";

import { Controller, useForm } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useId, useState } from "react";

import {
  submitCandidateCv,
  submitContact,
  submitConsultation,
  submitQuickJobDemand,
} from "@/actions/public-forms";
import { Button } from "@/components/ui/Button";
import {
  CaptchaField,
  ConsentField,
  FileField,
  fileError,
  Honeypot,
  PENDING_FORM_TOKEN,
  SelectField,
  SubmittedNotice,
  TextField,
  TextareaField,
  useFormToken,
  useHydrated,
} from "@/forms/FormShell";
import {
  SERVICE_TYPES,
  candidateCvSchema,
  consultationSchema,
  contactSchema,
  quickJobDemandSchema,
  type CandidateCvValues,
  type ConsultationValues,
  type ContactValues,
  type QuickJobDemandValues,
} from "@/forms/schemas";
import { cx } from "@/lib/cx";

/**
 * The three short forms and the CV form — docs/10 section 2.
 *
 * They share a file because they share a shape: name, how to reach you, what
 * you want, consent. Splitting them into five files would mean five copies of
 * the same twelve lines of wiring.
 *
 * Validation is `react-hook-form` with the same zod schemas
 * `src/actions/public-forms.ts` re-validates with (each `.strict()`'d there),
 * so the browser and the server cannot disagree about what counts as valid.
 *
 * **`QuickJobDemandForm` and `CandidateCvForm` pass
 * `{ raw: true }` to the resolver.** Without it, a successful validation
 * replaces `values` in the submit callback with the *parsed* output —
 * reconstructed plain `{ name, size }` objects for the file field, with the
 * real `File` gone. `raw: true` keeps the actual `File` the browser put there
 * so it can be read into bytes and sent to the matching Server Action as its
 * own argument (see the module comment in `public-forms.ts`).
 */
function useCaptchaField(prefix: string) {
  const { token, question, failed } = useFormToken();
  return { token, question, failed, id: `${prefix}-captcha` };
}

export function ContactForm() {
  const prefix = useId();
  const [submitted, setSubmitted] = useState(false);
  const hydrated = useHydrated();
  const captcha = useCaptchaField(prefix);
  const {
    register,
    handleSubmit,
    reset: resetFields,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: standardSchemaResolver(contactSchema),
    defaultValues: { formToken: PENDING_FORM_TOKEN },
  });

  if (submitted) {
    return (
      <SubmittedNotice
        onReset={() => {
          resetFields();
          setSubmitted(false);
        }}
      />
    );
  }

  async function onValid(values: ContactValues) {
    const result = await submitContact({ ...values, formToken: captcha.token ?? "" });
    if (!result.ok) {
      setError("root", { type: "server", message: result.error });
      return;
    }
    setSubmitted(true);
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(onValid)(event)}
      className="relative flex flex-col gap-5 rounded-sm border-t-[5px] border-sun bg-paper p-[clamp(1.375rem,3vw,2.375rem)] shadow-(--shadow-lift)"
    >
      <Honeypot register={register("website")} />

      {errors.root?.message ? (
        <p className="text-sm text-danger" role="alert">
          {errors.root.message}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${prefix}-name`}
          label="Full name"
          required
          autoComplete="name"
          error={errors.name}
          register={register("name")}
        />
        <TextField
          id={`${prefix}-email`}
          label="Email"
          type="email"
          required
          autoComplete="email"
          error={errors.email}
          register={register("email")}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${prefix}-phone`}
          label="Phone"
          type="tel"
          autoComplete="tel"
          error={errors.phone}
          register={register("phone")}
        />
        <TextField
          id={`${prefix}-subject`}
          label="Subject"
          required
          error={errors.subject}
          register={register("subject")}
        />
      </div>

      <TextareaField
        id={`${prefix}-message`}
        label="Message"
        required
        error={errors.message}
        register={register("message")}
      />

      <CaptchaField
        id={captcha.id}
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

      <Button
        type="submit"
        disabled={!hydrated || isSubmitting}
        icon="arrowRight"
        className="w-fit"
      >
        {isSubmitting ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}

export function ConsultationForm() {
  const prefix = useId();
  const [submitted, setSubmitted] = useState(false);
  const hydrated = useHydrated();
  const captcha = useCaptchaField(prefix);
  const {
    register,
    handleSubmit,
    reset: resetFields,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ConsultationValues>({
    resolver: standardSchemaResolver(consultationSchema),
    defaultValues: { formToken: PENDING_FORM_TOKEN },
  });

  if (submitted) {
    return (
      <SubmittedNotice
        onReset={() => {
          resetFields();
          setSubmitted(false);
        }}
      />
    );
  }

  async function onValid(values: ConsultationValues) {
    const result = await submitConsultation({ ...values, formToken: captcha.token ?? "" });
    if (!result.ok) {
      setError("root", { type: "server", message: result.error });
      return;
    }
    setSubmitted(true);
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(onValid)(event)}
      className="relative flex flex-col gap-5 rounded-sm border-t-[5px] border-sun bg-paper p-[clamp(1.375rem,3vw,2.375rem)] shadow-(--shadow-lift)"
    >
      <Honeypot register={register("website")} />

      {errors.root?.message ? (
        <p className="text-sm text-danger" role="alert">
          {errors.root.message}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${prefix}-name`}
          label="Full name"
          required
          autoComplete="name"
          error={errors.name}
          register={register("name")}
        />
        <TextField
          id={`${prefix}-company`}
          label="Company"
          autoComplete="organization"
          error={errors.company}
          register={register("company")}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${prefix}-email`}
          label="Business email"
          type="email"
          required
          autoComplete="email"
          error={errors.email}
          register={register("email")}
        />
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

      <SelectField
        id={`${prefix}-service`}
        label="Service needed"
        required
        options={SERVICE_TYPES}
        placeholder="Select a service"
        error={errors.service}
        register={register("service")}
      />

      <TextareaField
        id={`${prefix}-message`}
        label="Requirement"
        required
        help="Trades, headcount and the dates you are working to."
        placeholder="40 welders, 6G certified, departing March"
        error={errors.message}
        register={register("message")}
      />

      <CaptchaField
        id={captcha.id}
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

      <Button
        type="submit"
        disabled={!hydrated || isSubmitting}
        icon="arrowRight"
        className="w-fit"
      >
        {isSubmitting ? "Sending…" : "Request a consultation"}
      </Button>
    </form>
  );
}

export function QuickJobDemandForm() {
  const prefix = useId();
  const [submitted, setSubmitted] = useState(false);
  const hydrated = useHydrated();
  const captcha = useCaptchaField(prefix);
  const {
    control,
    register,
    handleSubmit,
    reset: resetFields,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<QuickJobDemandValues>({
    resolver: standardSchemaResolver(quickJobDemandSchema, undefined, { raw: true }),
    defaultValues: { formToken: PENDING_FORM_TOKEN },
  });

  if (submitted) {
    return (
      <SubmittedNotice
        onReset={() => {
          resetFields();
          setSubmitted(false);
        }}
      />
    );
  }

  async function onValid(values: QuickJobDemandValues) {
    // A real `File`, not the `{ name, size }` shape `QuickJobDemandValues`
    // claims — see the module comment above.
    const file = values.attachment?.[0] as unknown as File | undefined;

    const result = await submitQuickJobDemand(
      {
        ...values,
        attachment: file ? [{ name: file.name, size: file.size }] : undefined,
        formToken: captcha.token ?? "",
      },
      file ? { name: file.name, blob: file } : null,
    );

    if (!result.ok) {
      setError("root", { type: "server", message: result.error });
      if (result.fieldErrors?.attachment?.[0]) {
        setError("attachment", { type: "server", message: result.fieldErrors.attachment[0] });
      }
      return;
    }
    setSubmitted(true);
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(onValid)(event)}
      className="relative flex flex-col gap-5"
    >
      <Honeypot register={register("website")} />

      {errors.root?.message ? (
        <p className="text-sm text-danger" role="alert">
          {errors.root.message}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${prefix}-name`}
          label="Full name"
          required
          autoComplete="name"
          error={errors.name}
          register={register("name")}
        />
        <TextField
          id={`${prefix}-company`}
          label="Company"
          autoComplete="organization"
          error={errors.company}
          register={register("company")}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${prefix}-phone`}
          label="Phone or WhatsApp"
          type="tel"
          required
          autoComplete="tel"
          error={errors.phone}
          register={register("phone")}
        />
        <TextField
          id={`${prefix}-email`}
          label="Email"
          type="email"
          required
          autoComplete="email"
          error={errors.email}
          register={register("email")}
        />
      </div>

      <SelectField
        id={`${prefix}-service`}
        label="Service type"
        required
        options={SERVICE_TYPES}
        error={errors.service}
        register={register("service")}
      />

      <TextareaField
        id={`${prefix}-message`}
        label="What do you need?"
        required
        rows={4}
        error={errors.message}
        register={register("message")}
      />

      <Controller
        control={control}
        name="attachment"
        render={({ field }) => (
          <FileField
            id={`${prefix}-attachment`}
            label="Attachment (optional)"
            kind="pdf"
            inputRef={field.ref}
            onChange={field.onChange}
            error={fileError(errors.attachment)}
          />
        )}
      />

      <CaptchaField
        id={captcha.id}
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

      <Button type="submit" disabled={!hydrated || isSubmitting} icon="arrowRight" block>
        {isSubmitting ? "Sending…" : "Submit job demand"}
      </Button>
    </form>
  );
}

/**
 * The one CV form (D-169): on its own page and in the popup, sent to the same
 * Server Action.
 *
 * @param country the one already chosen, from a flag under "Where we deploy"
 */
export function CandidateCvForm({
  trades,
  countries,
  country,
  inPopup = false,
}: {
  trades: readonly string[];
  countries: readonly string[];
  country?: string | undefined;
  inPopup?: boolean;
}) {
  // A country chosen from a card is always offered, whatever the list says.
  const choices = country && !countries.includes(country) ? [country, ...countries] : countries;
  const prefix = useId();
  const [submitted, setSubmitted] = useState(false);
  const hydrated = useHydrated();
  const captcha = useCaptchaField(prefix);
  const {
    control,
    register,
    handleSubmit,
    reset: resetFields,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CandidateCvValues>({
    resolver: standardSchemaResolver(candidateCvSchema, undefined, { raw: true }),
    defaultValues: {
      formToken: PENDING_FORM_TOKEN,
      position: "",
      preferredCountry: country ?? "",
      source: inPopup ? "cv-popup" : "cv-form",
    },
  });

  if (submitted) {
    return (
      <SubmittedNotice
        onReset={() => {
          resetFields();
          setSubmitted(false);
        }}
      />
    );
  }

  async function onValid(values: CandidateCvValues) {
    const file = values.cv[0] as unknown as File;

    const result = await submitCandidateCv(
      { ...values, cv: [{ name: file.name, size: file.size }], formToken: captcha.token ?? "" },
      { name: file.name, blob: file },
    );

    if (!result.ok) {
      setError("root", { type: "server", message: result.error });
      for (const field of ["cv", "position", "preferredCountry"] as const) {
        const message = result.fieldErrors?.[field]?.[0];
        if (message) setError(field, { type: "server", message });
      }
      return;
    }
    setSubmitted(true);
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(onValid)(event)}
      className={cx(
        "relative flex flex-col gap-5",
        !inPopup &&
          "rounded-sm border-t-[5px] border-sun bg-paper p-[clamp(1.375rem,3vw,2.375rem)] shadow-(--shadow-lift)",
      )}
    >
      <Honeypot register={register("website")} />

      {errors.root?.message ? (
        <p className="text-sm text-danger" role="alert">
          {errors.root.message}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${prefix}-name`}
          label="Full name"
          required
          autoComplete="name"
          error={errors.name}
          register={register("name")}
        />
        <TextField
          id={`${prefix}-phone`}
          label="Phone or WhatsApp"
          type="tel"
          required
          autoComplete="tel"
          error={errors.phone}
          register={register("phone")}
        />
        <TextField
          id={`${prefix}-email`}
          label="Email"
          type="email"
          required
          autoComplete="email"
          error={errors.email}
          register={register("email")}
        />
        <SelectField
          id={`${prefix}-position`}
          label="Trade"
          required
          options={trades}
          error={errors.position}
          register={register("position")}
        />
        <TextField
          id={`${prefix}-years`}
          label="Years of experience"
          type="number"
          error={errors.years}
          register={register("years")}
        />
        <SelectField
          id={`${prefix}-country`}
          label="Preferred country"
          options={choices}
          placeholder="Any country"
          error={errors.preferredCountry}
          register={register("preferredCountry")}
        />
      </div>

      <Controller
        control={control}
        name="cv"
        render={({ field }) => (
          <FileField
            id={`${prefix}-cv`}
            label="Your CV"
            kind="cv"
            required
            help="Do not attach passport or ID copies."
            inputRef={field.ref}
            onChange={field.onChange}
            error={fileError(errors.cv)}
          />
        )}
      />

      <TextareaField
        id={`${prefix}-message`}
        label="Anything else we should know"
        rows={3}
        placeholder="Certificates, countries you have worked in, when you can start"
        help="Do not type passport or ID numbers here."
        error={errors.message}
        register={register("message")}
      />

      <CaptchaField
        id={captcha.id}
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

      <Button
        type="submit"
        disabled={!hydrated || isSubmitting}
        icon="arrowRight"
        {...(inPopup ? { block: true } : { className: "w-fit" })}
      >
        {isSubmitting ? "Sending…" : "Submit CV"}
      </Button>
    </form>
  );
}
