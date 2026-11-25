"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DataLabel } from "@/components/ui/DataLabel";

/**
 * Route error boundary — docs/03 section 1.
 *
 * It says what happened and what to do, and it shows the digest rather than
 * the message: Next replaces the message in production anyway, and the digest
 * is the thing that lets us find the error in the server log. No stack trace
 * reaches a visitor.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Phase 10 wires this to real reporting; logging it is what makes the
    // digest on screen useful in the meantime.
    console.error(error);
  }, [error]);

  return (
    <Container className="flex flex-col items-start gap-6 py-24 md:py-32">
      <DataLabel>Something went wrong</DataLabel>
      <h1 className="max-w-[20ch] text-display-lg text-balance">This page did not load</h1>
      <p className="measure text-body-lg text-ink-2">
        The problem is on our side. Try again, and if it keeps happening, call or email us and quote
        the reference below.
      </p>

      {error.digest ? (
        <p className="rounded-sm border border-rule bg-paper-2 px-3 py-2 text-code text-ink-2">
          Reference {error.digest}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button onClick={reset} icon="arrowRight">
          Try again
        </Button>
        <ButtonLink href="/contact-us" variant="secondary">
          Contact us
        </ButtonLink>
      </div>
    </Container>
  );
}
