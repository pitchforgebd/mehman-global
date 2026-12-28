import { expect, test, type APIRequestContext } from "@playwright/test";

/**
 * Every address in the sitemap, as a search engine meets it (docs/08, D-171):
 * it answers 200 and carries its own title, description, share picture,
 * canonical address, one h1 and, below Home, its breadcrumbs.
 */
async function listed(request: APIRequestContext): Promise<string[]> {
  const xml = await (await request.get("/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]!).pathname);
}

test("every page in the sitemap has what a search result and a share card need", async ({
  request,
}) => {
  test.setTimeout(120_000);
  const paths = await listed(request);
  expect(paths.length).toBeGreaterThan(20);

  const problems: string[] = [];
  for (const path of paths) {
    const response = await request.get(path);
    if (response.status() !== 200) {
      // Another test may have removed its own entry since the list was read.
      if ((await listed(request)).includes(path)) problems.push(`${path}: ${response.status()}`);
      continue;
    }
    const html = await response.text();
    const needs: [string, boolean][] = [
      ["title", /<title>[^<]+<\/title>/.test(html)],
      ["description", /<meta name="description" content="[^"]+"/.test(html)],
      ["share picture", /<meta property="og:image" content="https?:\/\/[^"]+"/.test(html)],
      ["canonical address", /<link rel="canonical" href="https?:\/\/[^"]+"/.test(html)],
      ["one h1", (html.match(/<h1[\s>]/g) ?? []).length === 1],
      ["breadcrumbs", path === "/" || html.includes('"BreadcrumbList"')],
    ];
    for (const [name, met] of needs) if (!met) problems.push(`${path}: ${name}`);
  }
  expect(problems).toEqual([]);
});
