import "server-only";

import { randomUUID } from "node:crypto";
import { type z } from "zod";

import { fail, ok, type FieldErrors, type Result } from "@/lib/result";
import { ForbiddenError, UnauthorisedError } from "@/server/auth/errors";
import { getSession, requirePermission } from "@/server/auth/guards";
import { recordAudit, type AuditEntry } from "@/server/services/audit";
import type { ActiveSession } from "@/server/auth/session";
import type { Permission } from "@/server/auth/permissions";

/**
 * The wrapper every Server Action goes through — docs/06 section 5, docs/07
 * sections 4 and 5.
 *
 * auth → permission → validate → handle → audit, in that order, once. The
 * alternative is each of forty actions remembering five steps, and the one that
 * forgets is not found by a test, because the test calls it as a user who is
 * allowed.
 *
 * **Access is a required field.** There is no default, and "public" has to be
 * spelled out, so an action cannot be left open by omission — which is the only
 * way this kind of wrapper usually fails.
 */
export type Access = Permission | "public" | "signed-in";

export type ActionContext<TInput> = {
  readonly input: TInput;
  /** Null only when access is "public". */
  readonly user: ActiveSession["user"] | null;
};

/**
 * **A handler that returns `Result<T>` must name its generics**, like
 * `createAction<typeof schema, InvitedUser>({ … })`. The return below is
 * `Result<TData> | TData`, and faced with `Result<InvitedUser>` TypeScript
 * cannot tell whether `TData` is `InvitedUser` matching the first branch or
 * `Result<InvitedUser>` matching the second — so it infers `unknown` and every
 * `audit` callback loses its types.
 *
 * Two modules written in parallel both hit this and both named the generics,
 * which is why it is written down here rather than rediscovered a third time.
 * Inferring from the whole return and unwrapping it afterwards was tried and
 * reverted: `audit` sits above `handler` in the config object and is checked
 * before the inference lands, so the parameter is `unknown` again and the
 * ordering becomes load-bearing — a worse trap than naming two types.
 */
export type ActionConfig<TSchema extends z.ZodType, TData> = {
  readonly access: Access;
  readonly schema: TSchema;
  /** Dotted name for the audit row; omit for a read or a public action. */
  readonly audit?: (context: {
    readonly input: z.output<TSchema>;
    readonly data: TData;
    readonly user: ActiveSession["user"] | null;
  }) => AuditEntry | null;
  readonly handler: (context: ActionContext<z.output<TSchema>>) => Promise<Result<TData> | TData>;
};

/**
 * Unknown fields are rejected, and that is checked here rather than trusted.
 *
 * docs/07 section 5 requires `strict()` objects — otherwise an action that
 * later maps its input into Prisma is one spread away from mass assignment. An
 * object schema that accepts unknown keys makes `createAction` throw **when the
 * module loads**, so the build fails rather than a request being over-trusted.
 */
function assertStrict(schema: z.ZodType): void {
  const def = schema.def as { type?: string; catchall?: { def?: { type?: string } } };
  if (def.type !== "object") return;
  if (def.catchall?.def?.type !== "never") {
    throw new Error(
      "createAction needs a strict object schema: use z.strictObject({…}) or .strict(). " +
        "docs/07 section 5 — unknown fields are rejected, not ignored.",
    );
  }
}

function fieldErrorsFrom(error: z.ZodError): FieldErrors {
  const collected: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_";
    (collected[key] ??= []).push(issue.message);
  }
  return collected;
}

const GENERIC_ERROR = "Something went wrong. Please try again.";

function isResult<TData>(value: unknown): value is Result<TData> {
  return (
    typeof value === "object" && value !== null && "ok" in value && typeof value.ok === "boolean"
  );
}

export function createAction<TSchema extends z.ZodType, TData>(
  config: ActionConfig<TSchema, TData>,
): (input: unknown) => Promise<Result<TData>> {
  assertStrict(config.schema);

  return async function action(input: unknown): Promise<Result<TData>> {
    let user: ActiveSession["user"] | null = null;

    // 1. Who is asking. Before validation, deliberately: an anonymous caller
    //    must not learn the shape of an action's input by probing it with bad
    //    data and reading the field errors back.
    try {
      if (config.access === "public") {
        user = null;
      } else if (config.access === "signed-in") {
        const session = await getSession();
        if (!session) throw new UnauthorisedError();
        if (session.user.totpEnabled && !session.twoFactorOk) throw new UnauthorisedError();
        user = session.user;
      } else {
        user = await requirePermission(config.access);
      }
    } catch (error) {
      if (error instanceof UnauthorisedError) {
        return fail("Your session has ended. Sign in again.");
      }
      if (error instanceof ForbiddenError) {
        return fail("You do not have permission to do that.");
      }
      throw error;
    }

    // 2. What they sent.
    const parsed = config.schema.safeParse(input);
    if (!parsed.success) {
      return fail("Please check the highlighted fields.", fieldErrorsFrom(parsed.error));
    }

    // 3. Do it.
    let result: Result<TData>;
    try {
      const returned = await config.handler({ input: parsed.data, user });
      // A handler may return a Result (a service that has its own message for
      // the reader) or the bare value. `ok` has to be a boolean to count as a
      // Result, so a handler whose data happens to have an `ok` field of its
      // own is not mistaken for one.
      result = isResult<TData>(returned) ? returned : ok(returned as TData);
    } catch (error) {
      // Never the message. A Prisma error names tables and columns, and an
      // unexpected throw may carry anything; docs/07 section 5 and docs/15
      // section 4 both say the client gets a generic message and the server
      // gets the detail. The id is what ties the two together in a support
      // conversation.
      const reference = randomUUID().slice(0, 8);
      console.error(`[action] ${config.access} failed (ref ${reference})`, error);
      return fail(`${GENERIC_ERROR} (reference ${reference})`);
    }

    // 4. Record it — only on success, and only if the action asked to be
    //    audited. A failed attempt that matters is logged by the handler
    //    itself, because only it knows whether the failure is interesting.
    if (result.ok && config.audit) {
      const entry = config.audit({
        input: parsed.data,
        data: result.data,
        user,
      });
      if (entry) await recordAudit({ actorId: user?.id ?? null, ...entry });
    }

    return result;
  };
}
