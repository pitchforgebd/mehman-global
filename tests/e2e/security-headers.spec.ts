import { expect, test, type Page } from "@playwright/test";

/**
 * The response headers — docs/07 section 8, docs/14 Phase 5 acceptance.
 *
 * Asserted as strings, because that is what a header is. The public suite
 * already proves the policies do not break the site — it fails a page that logs
 * a console error — and what it cannot prove is that each directive is present
 * and says what docs/07 says it should.
 *
 * docs/14 also asks for an external scanner to grade the headers at A or
 * better. That needs a public URL and there is not one yet, so it stays Phase
 * 11's acceptance rather than being quietly ticked off here.
 */
async function headersFor(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response, path).not.toBeNull();
  return response!.headers();
}

test.describe("every response", () => {
  test("carries the headers docs/07 section 8 lists", async ({ page }) => {
    const headers = await headersFor(page, "/");

    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["permissions-policy"]).toContain("geolocation=()");
  });

  test("does not advertise the framework", async ({ page }) => {
    const headers = await headersFor(page, "/");

    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("sends no HSTS over plain HTTP", async ({ page }) => {
    const headers = await headersFor(page, "/");

    // The suite runs on http://127.0.0.1. HSTS there would pin the loopback to
    // https in the developer's own browser, which is a morning lost.
    expect(headers["strict-transport-security"]).toBeUndefined();
  });
});

test.describe("the public policy", () => {
  test("allows inline script and nothing third-party beyond the named hosts", async ({ page }) => {
    const csp = (await headersFor(page, "/"))["content-security-policy"] ?? "";

    expect(csp).toContain("default-src 'self'");
    // No nonce on the public site, by design: its HTML is cached and served
    // again, so a nonce would either be reused or defeat the cache (D-097).
    expect(csp).not.toContain("nonce-");
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).toContain("frame-src https://www.youtube-nocookie.com");
  });

  test("omits upgrade-insecure-requests on an http origin", async ({ page }) => {
    const csp = (await headersFor(page, "/"))["content-security-policy"] ?? "";

    // Not pedantry. WebKit applies the directive on 127.0.0.1 where Chromium
    // exempts the loopback, so with it on, every script tag was upgraded to an
    // https port nothing was listening on and fourteen tests failed with no
    // JavaScript running.
    expect(csp).not.toContain("upgrade-insecure-requests");
  });

  test("is framable by this site and marked SAMEORIGIN", async ({ page }) => {
    const headers = await headersFor(page, "/");

    // The CMS live-preview pane in Phase 7 iframes the public site.
    expect(headers["x-frame-options"]).toBe("SAMEORIGIN");
  });
});

test.describe("the admin policy", () => {
  test("is nonce-based, strict-dynamic, and frames only this site's own files", async ({
    page,
  }) => {
    const csp = (await headersFor(page, "/admin/login"))["content-security-policy"] ?? "";

    expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(csp).toMatch(/frame-src 'self'(;|$)/);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("'unsafe-inline' https://");
    // The 2FA QR code is a data URL.
    expect(csp).toContain("img-src 'self' data: blob:");
  });

  test("uses a different nonce on every response", async ({ page }) => {
    const first = (await headersFor(page, "/admin/login"))["content-security-policy"] ?? "";
    const second = (await headersFor(page, "/admin/login"))["content-security-policy"] ?? "";

    const nonceOf = (csp: string) => /'nonce-([^']+)'/.exec(csp)?.[1];
    expect(nonceOf(first)).toBeDefined();
    // A nonce reused across responses is not a nonce.
    expect(nonceOf(first)).not.toBe(nonceOf(second));
  });

  test("is never indexed and never cached", async ({ page }) => {
    const headers = await headersFor(page, "/admin/login");

    expect(headers["x-robots-tag"]).toContain("noindex");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["cache-control"]).toContain("no-store");
  });
});
