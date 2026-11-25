"use client";

import { Controller, useForm } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import {
  ConsentField,
  FileField,
  fileError,
  Honeypot,
  SelectField,
  StubNotice,
  SubmittedNotice,
  TextField,
  TextareaField,
  useHydrated,
} from "@/forms/FormShell";
import {
  COUNTRIES,
  EXPERIENCE,
  POSITIONS,
  SERVICE_TYPES,
  candidateCvSchema,
  consultationSchema,
  contactSchema,
  quickCvSchema,
  quickJobDemandSchema,
  type CandidateCvValues,
  type ConsultationValues,
  type ContactValues,
  type QuickCvValues,
  type QuickJobDemandValues,
} from "@/forms/schemas";

/**
 * The four short forms and the full CV form — docs/10 section 2.
 *
 * They share a file because they share a shape: name, how to reach you, what
 * you want, consent. Splitting them into five files would mean five copies of
 * the same twelve lines of wiring.
 *
 * Validation is `react-hook-form` with the same zod schemas Phase 8's Server
 * Actions will use, so the browser and the server cannot disagree about what
 * counts as valid.
 */
function useStubSubmit() {
  const [submitted, setSubmitted] = useState(false);
  return { submitted, submit: () => setSubmitted(true), reset: () => setSubmitted(false) };
}

export function ContactForm() {
  const prefix = useId();
  const { submitted, submit, reset } = useStubSubmit();
  const hydrated = useHydrated();
  const {
    register,
    handleSubmit,
    reset: resetFields,
    formState: { errors },
  } = useForm<ContactValues>({ resolver: standardSchemaResolver(contactSchema) });

  if (submitted) {
    return (
      <SubmittedNotice
        onReset={() => {
          resetFields();
          reset();
        }}
      />
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(submit)(event)}
      className="relative flex flex-col gap-5 rounded-lg border border-rule bg-paper p-6 shadow-(--shadow-card) md:p-8"
    >
      <Honeypot register={register("website")} />
      <StubNotice />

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

      <ConsentField
        id={`${prefix}-consent`}
        error={errors.consent}
        register={register("consent")}
      />

      <Button type="submit" disabled={!hydrated} icon="arrowRight" className="w-fit">
        Send message
      </Button>
    </form>
  );
}

export function ConsultationForm() {
  const prefix = useId();
  const { submitted, submit, reset } = useStubSubmit();
  const hydrated = useHydrated();
  const {
    register,
    handleSubmit,
    reset: resetFields,
    formState: { errors },
  } = useForm<ConsultationValues>({ resolver: standardSchemaResolver(consultationSchema) });

  if (submitted) {
    return (
      <SubmittedNotice
        onReset={() => {
          resetFields();
          reset();
        }}
      />
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(submit)(event)}
      className="relative flex flex-col gap-5 rounded-lg border border-rule bg-paper p-6 shadow-(--shadow-card) md:p-8"
    >
      <Honeypot register={register("website")} />
      <StubNotice />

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

      <ConsentField
        id={`${prefix}-consent`}
        error={errors.consent}
        register={register("consent")}
      />

      <Button type="submit" disabled={!hydrated} icon="arrowRight" className="w-fit">
        Request a consultation
      </Button>
    </form>
  );
}

export function QuickJobDemandForm() {
  const prefix = useId();
  const { submitted, submit, reset } = useStubSubmit();
  const hydrated = useHydrated();
  const {
    control,
    register,
    handleSubmit,
    reset: resetFields,
    formState: { errors },
  } = useForm<QuickJobDemandValues>({ resolver: standardSchemaResolver(quickJobDemandSchema) });

  if (submitted) {
    return (
      <SubmittedNotice
        onReset={() => {
          resetFields();
          reset();
        }}
      />
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(submit)(event)}
      className="relative flex flex-col gap-5"
    >
      <Honeypot register={register("website")} />
      <StubNotice />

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

      <ConsentField
        id={`${prefix}-consent`}
        error={errors.consent}
        register={register("consent")}
      />

      <Button type="submit" disabled={!hydrated} icon="arrowRight" block>
        Submit job demand
      </Button>
    </form>
  );
}

export function QuickCvForm() {
  const prefix = useId();
  const { submitted, submit, reset } = useStubSubmit();
  const hydrated = useHydrated();
  const {
    control,
    register,
    handleSubmit,
    reset: resetFields,
    formState: { errors },
  } = useForm<QuickCvValues>({ resolver: standardSchemaResolver(quickCvSchema) });

  if (submitted) {
    return (
      <SubmittedNotice
        onReset={() => {
          resetFields();
          reset();
        }}
      />
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(submit)(event)}
      className="relative flex flex-col gap-5"
    >
      <Honeypot register={register("website")} />
      <StubNotice />

      <TextField
        id={`${prefix}-name`}
        label="Full name"
        required
        autoComplete="name"
        error={errors.name}
        register={register("name")}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${prefix}-phone`}
          label="Phone"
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
        id={`${prefix}-position`}
        label="Position"
        required
        options={POSITIONS}
        error={errors.position}
        register={register("position")}
      />

      <TextareaField
        id={`${prefix}-message`}
        label="Skills and availability"
        rows={3}
        help="Do not include passport or ID numbers here."
        error={errors.message}
        register={register("message")}
      />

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

      <ConsentField
        id={`${prefix}-consent`}
        error={errors.consent}
        register={register("consent")}
      />

      <Button type="submit" disabled={!hydrated} icon="arrowRight" block>
        Submit CV
      </Button>
    </form>
  );
}

export function CandidateCvForm() {
  const prefix = useId();
  const { submitted, submit, reset } = useStubSubmit();
  const hydrated = useHydrated();
  const {
    control,
    register,
    handleSubmit,
    reset: resetFields,
    formState: { errors },
  } = useForm<CandidateCvValues>({ resolver: standardSchemaResolver(candidateCvSchema) });

  if (submitted) {
    return (
      <SubmittedNotice
        onReset={() => {
          resetFields();
          reset();
        }}
      />
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(submit)(event)}
      className="relative flex flex-col gap-5 rounded-lg border border-rule bg-paper p-6 shadow-(--shadow-card) md:p-8"
    >
      <Honeypot register={register("website")} />
      <StubNotice />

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
      </div>

      <TextField
        id={`${prefix}-email`}
        label="Email"
        type="email"
        required
        autoComplete="email"
        error={errors.email}
        register={register("email")}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          id={`${prefix}-position`}
          label="Position"
          required
          options={POSITIONS}
          error={errors.position}
          register={register("position")}
        />
        <SelectField
          id={`${prefix}-country`}
          label="Where are you now?"
          required
          options={COUNTRIES}
          error={errors.country}
          register={register("country")}
        />
      </div>

      <SelectField
        id={`${prefix}-experience`}
        label="Experience"
        required
        options={EXPERIENCE}
        error={errors.experience}
        register={register("experience")}
      />

      <TextareaField
        id={`${prefix}-message`}
        label="Skills and availability"
        rows={4}
        help="Do not upload or type passport or ID numbers."
        error={errors.message}
        register={register("message")}
      />

      <Controller
        control={control}
        name="cv"
        render={({ field }) => (
          <FileField
            id={`${prefix}-cv`}
            label="Your CV"
            kind="cv"
            required
            help="Do not upload passport or ID copies here."
            inputRef={field.ref}
            onChange={field.onChange}
            error={fileError(errors.cv)}
          />
        )}
      />

      <ConsentField
        id={`${prefix}-consent`}
        error={errors.consent}
        register={register("consent")}
      />

      <Button type="submit" disabled={!hydrated} icon="arrowRight" className="w-fit">
        Submit CV
      </Button>
    </form>
  );
}
