"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { issueFormToken, type FormToken } from "@/server/security/anti-spam";

/**
 * What every public form calls once, on mount, to get its time-trap/captcha
 * token and the question to show — docs/10 section 3. No input, and public:
 * any visitor about to fill in a form is allowed to ask for one.
 */
const noInput = z.strictObject({});

const issueFormTokenInner = createAction<typeof noInput, FormToken>({
  access: "public",
  schema: noInput,
  // The handler contract is async; this one has nothing to await.
  // eslint-disable-next-line @typescript-eslint/require-await
  handler: async () => issueFormToken(),
});

export async function issueFormTokenAction(): Promise<Result<FormToken>> {
  return await issueFormTokenInner({});
}
