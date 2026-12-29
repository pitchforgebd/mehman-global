// Live QA sweep — read-only checks against a running site (D-162).
//
//   BASE_URL=https://mehmanglobalservice.com pnpm qa:live
//
// Never logs in, never submits a form, never writes anything: it only loads
// pages and asks the public and protected endpoints how they answer. Run it
// before and after every deploy. Exits 1 when it finds a problem.
//
// Checks, for every URL in the sitemap at 360, 768 and 1280 px:
//   - console errors and page errors, 4xx/5xx responses, failed requests
//   - broken images (after scrolling, so lazy images have loaded)
//   - horizontal overflow, and the number of h1 elements
//   - layout shift while loading and scrolling (fails above 0.05)
//   - at 360 px on the first screen, a fixed element covering a link/button
// plus: the form token action on the form pages answers 200; menu-link
// navigation shows the same main text as a direct load; public endpoints
// answer 200 and protected ones refuse (401/403/404/405), never 500.
import { chromium } from "@playwright/test";

const BASE = (process.env.BASE_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
const WIDTHS = [360, 768, 1280];
/** Generous: the line to the host can be slow while the host itself is not. */
const LOAD_TIMEOUT = 90_000;
const CLS_LIMIT = 0.05;
const problems = [];
const note = (where, what) => problems.push(`${where}: ${what}`);

/** Console noise that is not this site's fault. */
const IGNORED_CONSOLE = [/Download the React DevTools/];

async function sitemapUrls() {
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  // The sitemap names the canonical host; sweep the host we were pointed at.
  return urls.map((url) => BASE + new URL(url).pathname);
}

async function checkEndpoints() {
  const expect = async (path, ok, init) => {
    const res = await fetch(BASE + path, { redirect: "manual", ...init });
    if (!ok.includes(res.status)) note(path, `answered ${res.status}, expected ${ok.join("/")}`);
  };
  for (const path of ["/api/health", "/robots.txt", "/sitemap.xml", "/api/og?title=QA"]) {
    await expect(path, [200]);
  }
  await expect("/this-page-does-not-exist-qa", [404]);
  // Made-up file names used to answer 200 with the "not found" page (D-171).
  await expect("/feed.xml", [404]);
  await expect("/private/qa.png", [404]);
  // Off until switched on under Settings, so 404 is a valid answer.
  await expect("/llms.txt", [200, 404]);
  // Protected: must refuse without a session or secret, and never crash.
  const refuse = [401, 403, 404, 405, 307, 308];
  await expect("/api/documents", refuse, { method: "POST", body: "{}" });
  await expect("/api/documents/qa-missing", refuse, { method: "PUT", body: "{}" });
  await expect("/api/leads/inquiries/export", refuse);
  await expect("/api/leads/job-orders/export", refuse);
  await expect("/api/leads/candidates/export", refuse);
  await expect("/api/private/qa-missing", refuse);
  await expect("/api/seo/redirects/export", refuse);
  await expect("/api/cron/cleanup", refuse);
  await expect("/admin", [200, 307, 308]);
}

async function sweepPage(context, url, width) {
  const page = await context.newPage();
  const where = `[${width}] ${url.replace(BASE, "") || "/"}`;
  page.on("console", (m) => {
    if (m.type() === "error" && !IGNORED_CONSOLE.some((re) => re.test(m.text())))
      note(where, `console: ${m.text().slice(0, 160)}`);
  });
  page.on("pageerror", (e) => note(where, `page error: ${e.message.slice(0, 160)}`));
  page.on("response", (r) => {
    if (r.status() >= 400 && !r.url().includes("/_vercel"))
      note(where, `HTTP ${r.status()} ${r.url().replace(BASE, "").slice(0, 120)}`);
  });
  page.on("requestfailed", (r) => {
    const why = r.failure()?.errorText ?? "";
    if (!/ABORTED|cancelled/i.test(why))
      note(where, `request failed (${why}) ${r.url().replace(BASE, "").slice(0, 120)}`);
  });

  try {
    await page.goto(url, { waitUntil: "load", timeout: LOAD_TIMEOUT });
    await page.waitForTimeout(800);

    if (width === 360) {
      // A real hit test: is the middle of each visible link or button on the
      // first screen actually reachable, or does a fixed element sit on it?
      // The bottom CTA bar is left out: content scrolls under it by design.
      const covered = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll("main a, main button")) {
          const b = el.getBoundingClientRect();
          if (b.width === 0 || b.top < 0 || b.bottom > innerHeight) continue;
          const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          if (!top || el.contains(top) || top.contains(el)) continue;
          let node = top;
          while (node && node !== document.body) {
            const style = getComputedStyle(node);
            if (style.position === "fixed" && !node.closest("header, dialog")) {
              out.push(
                (el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 30),
              );
              break;
            }
            node = node.parentElement;
          }
        }
        return [...new Set(out)];
      });
      for (const name of covered) note(where, `first screen: a fixed element covers "${name}"`);
    }

    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 100));
      }
    });
    await page.waitForTimeout(1000);

    const facts = await page.evaluate(() => {
      const out = [];
      const vw = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > vw + 1)
        out.push(`overflows sideways (${document.documentElement.scrollWidth} > ${vw})`);
      for (const img of document.images) {
        if (img.complete && img.naturalWidth === 0 && img.currentSrc)
          out.push(`broken image ${img.currentSrc.slice(0, 100)}`);
      }
      const h1 = document.querySelectorAll("h1").length;
      if (h1 !== 1) out.push(`${h1} h1 elements`);
      return { out, cls: window.__qaCls ?? 0 };
    });
    for (const fact of facts.out) note(where, fact);
    if (facts.cls > CLS_LIMIT) note(where, `layout shift ${facts.cls.toFixed(3)}`);
  } catch (error) {
    note(where, `did not load: ${String(error.message).slice(0, 120)}`);
  }
  await page.close();
}

async function checkForms(browser) {
  for (const path of ["/job-order-form", "/candidate-cv-form", "/contact-us"]) {
    const page = await browser.newPage();
    // Wait for the token call itself rather than a fixed time: on a busy host
    // it can take several seconds after load.
    const token = page
      .waitForResponse(
        (r) => r.request().method() === "POST" && Boolean(r.request().headers()["next-action"]),
        {
          timeout: 20_000,
        },
      )
      .then((r) => r.status())
      .catch(() => null);
    await page.goto(BASE + path, { waitUntil: "load", timeout: LOAD_TIMEOUT });
    const status = await token;
    if (status !== 200)
      note(path, `form token action answered ${status ?? "nothing within 20 s"}, expected 200`);
    await page.close();
  }
}

/** Main text minus the per-visit captcha question. */
const normalize = (text) =>
  text
    .split("\n")
    .filter((line) => !/quick check/i.test(line))
    .join("\n")
    .trim();

async function checkNavigation(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(BASE + "/", { waitUntil: "load", timeout: LOAD_TIMEOUT });
  const hrefs = await page.evaluate(() =>
    [
      ...new Set(
        [...document.querySelectorAll("header a[href^='/'], footer a[href^='/']")].map((a) =>
          a.getAttribute("href"),
        ),
      ),
    ]
      .filter((h) => h && h !== "/")
      .slice(0, 12),
  );
  for (const href of hrefs) {
    await page.goto(BASE + "/", { waitUntil: "load", timeout: LOAD_TIMEOUT });
    const link = page.locator(`a[href="${href}"]:not([data-popup])`).first();
    if ((await link.count()) === 0) continue;
    await link.evaluate((a) => a.click());
    await page.waitForURL((u) => u.pathname === href, { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const viaClick = normalize(await page.locator("main").innerText());
    const direct = await browser.newPage();
    await direct.goto(BASE + href, { waitUntil: "load", timeout: LOAD_TIMEOUT });
    await direct.waitForTimeout(2500);
    const viaLoad = normalize(await direct.locator("main").innerText());
    await direct.close();
    if (viaClick.trim() !== viaLoad.trim())
      note(href, "clicking to it shows different content from loading it");
  }
  await page.close();
}

const browser = await chromium.launch();
await checkEndpoints();
const urls = await sitemapUrls();
for (const width of WIDTHS) {
  const context = await browser.newContext({
    viewport: { width, height: width === 360 ? 760 : 900 },
    ...(width === 360 ? { isMobile: true, hasTouch: true } : {}),
  });
  await context.addInitScript(() => {
    window.__qaCls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        if (!entry.hadRecentInput) window.__qaCls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  // Three at a time: enough to finish in a few minutes, light on a shared host.
  const waiting = [...urls];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let url = waiting.shift(); url; url = waiting.shift())
        await sweepPage(context, url, width);
    }),
  );
  await context.close();
}
// A page that will not load is a finding, not a reason to lose all the others.
for (const check of [checkForms, checkNavigation])
  await check(browser).catch((error) =>
    note(check.name, `stopped early: ${String(error.message).slice(0, 160)}`),
  );
await browser.close();

console.log(`Swept ${urls.length} pages at ${WIDTHS.join("/")} px on ${BASE}.`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n  ${[...new Set(problems)].join("\n  ")}`);
  process.exit(1);
}
console.log("No problems found.");
