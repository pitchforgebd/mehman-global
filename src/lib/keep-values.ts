"use client";

import { startTransition, type FormEvent } from "react";

/**
 * Submits a form to its action without React emptying it afterwards.
 *
 * `<form action>` puts every field back to its first value once the action
 * returns, refused or not, so an error about one field threw away what was
 * typed in the others. Called from `onSubmit` instead, the fields stay as typed.
 */
export function keepValues(action: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { submitter } = event.nativeEvent as SubmitEvent;
    const data = new FormData(event.currentTarget, submitter);
    startTransition(() => action(data));
  };
}
