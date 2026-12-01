import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  disconnect,
  plantResetToken,
  resetTestUsers,
  scopeFor,
  sessionCountFor,
  sessionRowForToken,
  unusedResetTokens,
  userByEmail,
  type TestUsers,
} from "./helpers/db";

/**
 * Authentication — docs/07 sections 2 and 3, docs/14 Phase 5 acceptance.
 *
 * The checks here are the ones that cannot be made anywhere else: a redirect is
 * a response, a lockout is a column that changed, "the token is not stored" is a
 * claim about a row. The unit suite covers the arithmetic and the wrapper; this
 * covers what the two produce together through a real browser against the
 * standalone build.
 *
 * Each test resets the accounts it touches. The alternative is a suite whose
 * fifth test depends on the fourth having run, which is how a security suite
 * starts getting skipped.
 */
/**
 * Serial, against the project's `fullyParallel: true`.
 *
 * Every test here resets the shared accounts and clears the rate-limit table,
 * so two running at once reset each other's fixtures mid-test. Run in parallel
 * the file failed a different three or four tests each time — which is exactly
 * what a suite must not do, because the next person reads "flaky" and stops
 * believing it.
 */
test.describe.configure({ mode: "serial" });

/**
 * Every test starts from the same accounts and no cookies.
 *
 * At the top rather than per block, because the last test in the file changes
 * the super account's password and the next *project* then ran its first block
 * without resetting — so chromium passed and mobile-webkit failed to sign in,
 * with nothing in the failure to say why. State that leaks between projects is
 * the worst kind: the suite looks browser-specific when it is not.
 */
let users: TestUsers;

test.beforeEach(async ({ context }, testInfo) => {
  await context.clearCookies();
  // Per project: the two browser projects run at the same time, and sharing
  // accounts between them made the session counts read as a bug in the app.
  users = await resetTestUsers(scopeFor(testInfo));
});

test.afterAll(async () => {
  await disconnect();
});

/**
 * The form's own message strip.
 *
 * Not `getByRole("alert")`: Next renders its route announcer as
 * `<div role="alert">`, so that matches two elements and fails strict mode. The
 * notice is a paragraph, which is specific enough and still says what it is.
 */
function notice(page: Page) {
  return page.locator('p[role="alert"]');
}

/**
 * `getByLabel(/^Password/)`, not an exact string: `Field` appends a `*` and a
 * screen-reader-only " (required)" to the label, so the accessible name is
 * "Password* (required)".
 */
async function signIn(page: Page, email: string, password = TEST_PASSWORD) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("the admin is closed without a session", () => {
  test("every admin path redirects to the login form", async ({ page }) => {
    // Asked for directly, not clicked to. A guard that only works when you
    // arrive by a link is not a guard.
    for (const path of ["/admin", "/admin/password"]) {
      const response = await page.goto(path);
      expect(response?.ok(), path).toBe(true);
      await expect(page, path).toHaveURL(/\/admin\/login/);
      await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    }
  });

  test("the login page carries the path it was sent from", async ({ page }) => {
    await page.goto("/admin/password");

    // So that signing in finishes what the person was trying to do.
    await expect(page).toHaveURL(/next=%2Fadmin%2Fpassword/);
  });

  test("an off-site next is dropped", async ({ page }) => {
    // `safeNextPath` refuses it, and this is the check that the page actually
    // asks: a login form that redirects anywhere is a phishing hop.
    await page.goto("/admin/login?next=https://evil.example/");
    await page.getByLabel("Email").fill(users.super);
    await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/admin$/);
  });

  test("the admin is not indexable", async ({ page }) => {
    const response = await page.goto("/admin/login");

    expect(response?.headers()["x-robots-tag"]).toContain("noindex");
  });
});

test.describe("signing in", () => {
  test("a wrong password says nothing about the account", async ({ page }) => {
    await signIn(page, users.super, "not the right password");

    await expect(notice(page)).toHaveText("Invalid email or password.");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("an unknown address gets the same words", async ({ page }) => {
    await signIn(page, "nobody-here@example.test", "not the right password");

    // Identical to the message above. "No account with that email" turns this
    // form into an address checker.
    await expect(notice(page)).toHaveText("Invalid email or password.");
  });

  test("the right password lands on the dashboard", async ({ page }) => {
    await signIn(page, users.super);

    await expect(page).toHaveURL(/\/admin$/);
    // The dashboard, not a page that merely answered 200: Phase 6 replaced the
    // placeholder that showed the account's name as its heading.
    await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /E2E Super/ })).toBeVisible();
  });

  test("the cookie is HttpOnly and the database holds only its hash", async ({ page, context }) => {
    // `SameSite` is asserted on the header the server sent, not on what the
    // browser reports back: WebKit's driver returns "None" for a cookie whose
    // Set-Cookie says `SameSite=lax`, so the browser's view is not the
    // contract. The header is.
    // `response.headers()` leaves `set-cookie` out; `allHeaders()` has it and is
    // async, so the promises are collected and awaited rather than hoped for.
    const setCookies: string[] = [];
    const reads: Promise<void>[] = [];
    page.on("response", (response) => {
      reads.push(
        response
          .allHeaders()
          .then((headers) => {
            if (headers["set-cookie"]) setCookies.push(headers["set-cookie"]);
          })
          .catch(() => undefined),
      );
    });

    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);

    await Promise.all(reads);
    const sent = setCookies.join(" | ");
    expect(sent).toMatch(/SameSite=lax/i);
    expect(sent).toMatch(/HttpOnly/i);

    const cookie = (await context.cookies()).find(
      (candidate) => candidate.name === "sid" || candidate.name === "__Host-sid",
    );
    expect(cookie, "a session cookie was set").toBeDefined();
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.path).toBe("/");

    // The point of hashing it: a database dump must not be a set of live
    // sessions.
    const stored = await sessionRowForToken(cookie!.value);
    expect(stored.storedRaw).toBe(false);
    expect(stored.storedHashed).toBe(true);
  });

  test("signing out removes the row, not just the cookie", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    expect(await sessionCountFor(users.super)).toBe(1);

    // Through the account menu, which is where signing out lives now that the
    // shell exists — the placeholder dashboard's bare button is gone.
    await page.getByRole("button", { name: /E2E Super/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);

    // A cleared cookie with a live row is a token that still works for whoever
    // copied it.
    expect(await sessionCountFor(users.super)).toBe(0);
  });

  test("a seeded account must replace its password before anything else", async ({ page }) => {
    await signIn(page, users.firstRun);

    // Its `passwordChangedAt` equals its `createdAt`, which is what the
    // installer's printed password looks like for ever until it is changed.
    await expect(page).toHaveURL(/\/admin\/password/);
    await expect(page.getByRole("heading", { name: "Choose your password" })).toBeVisible();

    // And the dashboard stays closed while that is true.
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/password/);
  });
});

test.describe("lockout", () => {
  test("five wrong passwords lock the account, and the right one then fails", async ({ page }) => {
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await signIn(page, users.locked, `wrong attempt ${attempt}`);
      await expect(notice(page)).toHaveText("Invalid email or password.");
    }

    const before = await userByEmail(users.locked);
    expect(before?.failedLoginCount).toBe(4);
    expect(before?.lockedUntil).toBeNull();

    await signIn(page, users.locked, "wrong attempt 5");
    await expect(notice(page)).toContainText("locked for 15 minutes");

    const after = await userByEmail(users.locked);
    expect(after?.failedLoginCount).toBe(5);
    expect(after?.lockedUntil).not.toBeNull();

    // The lock is on the account, so knowing the password does not lift it.
    // This is the check that a credential-stuffing run cannot finish.
    await signIn(page, users.locked);
    await expect(notice(page)).toContainText("locked for another");
    expect(await sessionCountFor(users.locked)).toBe(0);
  });
});

test.describe("password reset", () => {
  test("the request form answers the same for an address that exists and one that does not", async ({
    page,
  }) => {
    await page.goto("/admin/forgot-password");
    await page.getByLabel("Email").fill("nobody-here@example.test");
    await page.getByRole("button", { name: "Email me a reset link" }).click();
    const unknown = await notice(page).textContent();

    await page.goto("/admin/forgot-password");
    await page.getByLabel("Email").fill(users.super);
    await page.getByRole("button", { name: "Email me a reset link" }).click();
    const known = await notice(page).textContent();

    expect(known).toBe(unknown);
    expect(known).toContain("If that account exists");

    // The only difference is on the server: one of them made a token.
    expect(await unusedResetTokens(users.super)).toBe(1);
    expect(await unusedResetTokens("nobody-here@example.test")).toBe(0);
  });

  test("a reset sets a new password, signs every device out, and cannot be reused", async ({
    page,
    context,
  }) => {
    // A session that exists before the reset, so the revocation is observable.
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    expect(await sessionCountFor(users.super)).toBe(1);

    const token = await plantResetToken(users.super);
    const replacement = "chattogram corridor friday";

    await page.goto(`/admin/reset-password/${token}`);
    await page.getByLabel("New password").fill(replacement);
    await page.getByRole("button", { name: "Set new password" }).click();
    await expect(notice(page)).toContainText("has been changed");

    // Every device, including this one (docs/07 section 2).
    expect(await sessionCountFor(users.super)).toBe(0);

    await context.clearCookies();
    await signIn(page, users.super, replacement);
    await expect(page).toHaveURL(/\/admin$/);

    // Single use. The row is spent, so the same link is now worth nothing.
    await context.clearCookies();
    await page.goto(`/admin/reset-password/${token}`);
    await page.getByLabel("New password").fill("another password entirely");
    await page.getByRole("button", { name: "Set new password" }).click();
    await expect(notice(page)).toContainText("already been used");
  });

  test("a weak password is refused in the browser, before the round trip", async ({ page }) => {
    const token = await plantResetToken(users.super);

    await page.goto(`/admin/reset-password/${token}`);
    await page.getByLabel("New password").fill("short");
    await page.getByRole("button", { name: "Set new password" }).click();

    // Under the field, not in the strip at the top: the same `passwordProblem`
    // the server runs, run in the browser, so a policy failure costs neither a
    // request nor the other field's contents.
    await expect(page.locator("#password-error")).toContainText("at least 12 characters");
    // And the token is still unspent, so the person can try again on the same
    // link rather than having to ask for another.
    expect(await unusedResetTokens(users.super)).toBe(1);
  });

  test("and refused by the server with JavaScript off, though silently", async ({ browser }) => {
    /**
     * What no-JavaScript actually buys, stated exactly.
     *
     * The form posts natively — React renders the action as a real `method
     * ="POST"` with its own hidden fields — and the server applies the policy,
     * so nothing weak gets through and the token is not spent. What does *not*
     * happen is the message: `useActionState`'s state is not rendered on a
     * no-JavaScript response, so the page comes back looking unchanged.
     *
     * Pinned here because an earlier commit message claimed these screens "work
     * with no JavaScript at all", and they do not. They are *safe* with no
     * JavaScript, which is a different and smaller thing.
     */
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const token = await plantResetToken(users.super);

    await page.goto(`/admin/reset-password/${token}`);
    await page.getByLabel("New password").fill("short");
    await page.getByRole("button", { name: "Set new password" }).click();
    await page.waitForTimeout(1500);

    // The server refused: the link is still good and the password is unchanged.
    expect(await unusedResetTokens(users.super)).toBe(1);
    await context.close();
  });
});

test.describe("changing your own password", () => {
  test("the current password is required, and the change keeps you signed in", async ({ page }) => {
    await signIn(page, users.super);
    // Waited for, not assumed: the form finishes with `location.assign`, so a
    // `goto` fired straight after races the navigation already in flight and
    // can land back on whichever page wins.
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/password");

    await page.getByLabel("Current password").fill("not my password");
    await page.getByLabel("New password").fill("sylhet manifest sunday");
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(notice(page)).toContainText("not your current password");

    await page.getByLabel("Current password").fill(TEST_PASSWORD);
    await page.getByLabel("New password").fill("sylhet manifest sunday");
    await page.getByRole("button", { name: "Change password" }).click();

    // A change invalidates every session, including this one, so a fresh one is
    // issued — otherwise a successful change signs you out.
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeVisible();
    expect(await sessionCountFor(users.super)).toBe(1);
  });
});

test.describe("two-factor authentication", () => {
  /**
   * Codes are generated here with the same library the server verifies with.
   * There is no way around that: a TOTP code is a function of the secret and
   * the clock, so a test either computes one or hard-codes a frozen time.
   */
  async function codeFor(secret: string): Promise<string> {
    const { generate, NobleCryptoPlugin, ScureBase32Plugin } = await import("otplib");
    return generate({
      secret,
      crypto: new NobleCryptoPlugin(),
      base32: new ScureBase32Plugin(),
      period: 30,
    });
  }

  test("set up, sign in with a code, then with a recovery code that works once", async ({
    page,
  }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);

    // ── set it up ─────────────────────────────────────────────────────────
    await page.goto("/admin/profile/2fa");
    const secret = (await page.locator("code").first().textContent())?.trim() ?? "";
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    await expect(page.getByRole("img", { name: /QR code/i })).toBeVisible();

    await page.getByLabel(/^Six-digit code/).fill(await codeFor(secret));
    await page.getByRole("button", { name: /Turn on two-factor/ }).click();

    await expect(notice(page)).toContainText("recovery codes");
    const recoveryCodes = await page.locator("ul li.font-mono").allInnerTexts();
    expect(recoveryCodes).toHaveLength(10);
    expect(recoveryCodes[0]).toMatch(/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);

    // ── a wrong code is refused ───────────────────────────────────────────
    await page.context().clearCookies();
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin\/login\/2fa/);

    await page.getByLabel(/^Authentication code/).fill("000000");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(notice(page)).toContainText("not right");

    // ── the real code gets in ─────────────────────────────────────────────
    await page.getByLabel(/^Authentication code/).fill(await codeFor(secret));
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    // ── a recovery code gets in, once ─────────────────────────────────────
    const spare = recoveryCodes[0] as string;
    await page.context().clearCookies();
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin\/login\/2fa/);
    await page.getByLabel(/^Authentication code/).fill(spare);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.context().clearCookies();
    await signIn(page, users.super);
    await page.getByLabel(/^Authentication code/).fill(spare);
    await page.getByRole("button", { name: "Continue" }).click();
    // Single use. The hash was removed from the row when it was spent.
    await expect(notice(page)).toContainText("not right");
  });

  test("the code step is skipped when the account has no second factor", async ({ page }) => {
    // The default (D-096): nothing is enforced, so a sign-in is one step.
    await signIn(page, users.viewer);

    await expect(page).toHaveURL(/\/admin$/);
  });
});
