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
  for (const path of [
    "/api/health",
    "/robots.txt",
    "/sitemap.xml",
    "/feed.xml",
    "/llms.txt",
    "/api/og?title=QA",
  ]) {
    await expect(path, [200]);
  }
  await expect("/this-page-does-not-exist-qa", [404]);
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
    await page.goto(url, { waitUntil: "load", timeout: 45_000 });
    await page.waitForTimeout(800);

    if (width === 360) {
      const covered = await page.evaluate(() => {
        const fixed = [...document.querySelectorAll("body *")].filter((el) => {
          const s = getComputedStyle(el);
          return (
            s.position === "fixed" &&
            s.visibility !== "hidden" &&
            Number(s.opacity) > 0.1 &&
            el.getBoundingClientRect().height > 0
          );
        });
        const targets = [...document.querySelectorAll("main a, main button")].filter((el) => {
          const b = el.getBoundingClientRect();
          return b.width > 0 && b.bottom > 0 && b.top < innerHeight;
        });
        const out = [];
        for (const f of fixed) {
          if (f.closest("header, dialog")) continue;
          const a = f.getBoundingClientRect();
          for (const t of targets) {
            if (f.contains(t) || t.contains(f)) continue;
            const b = t.getBoundingClientRect();
            const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (x > 8 && y > 8)
              out.push(
                `${(t.textContent || t.getAttribute("aria-label") || t.tagName).trim().slice(0, 30)}`,
              );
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
    let token = null;
    page.on("response", (r) => {
      if (r.request().method() === "POST" && r.request().headers()["next-action"])
        token = r.status();
    });
    await page.goto(BASE + path, { waitUntil: "load" });
    await page.waitForTimeout(4000);
    if (token !== 200) note(path, `form token action answered ${token ?? "nothing"}, expected 200`);
    await page.close();
  }
}

async function checkNavigation(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(BASE + "/", { waitUntil: "load" });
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
    await page.goto(BASE + "/", { waitUntil: "load" });
    const link = page.locator(`a[href="${href}"]:not([data-popup])`).first();
    if ((await link.count()) === 0) continue;
    await link.evaluate((a) => a.click());
    await page.waitForURL((u) => u.pathname === href, { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const viaClick = (await page.locator("main").innerText()).replace(/what is \d+ \+ \d+/g, "");
    const direct = await browser.newPage();
    await direct.goto(BASE + href, { waitUntil: "load" });
    const viaLoad = (await direct.locator("main").innerText()).replace(/what is \d+ \+ \d+/g, "");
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
  for (const url of urls) await sweepPage(context, url, width);
  await context.close();
}
await checkForms(browser);
await checkNavigation(browser);
await browser.close();

console.log(`Swept ${urls.length} pages at ${WIDTHS.join("/")} px on ${BASE}.`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n  ${[...new Set(problems)].join("\n  ")}`);
  process.exit(1);
}
console.log("No problems found.");
