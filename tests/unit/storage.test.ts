import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";

import { validEnv } from "../helpers/valid-env";

/**
 * The storage service — docs/11 section 1.
 *
 * `resolveWithin` is the only thing standing between a request path and the
 * filesystem, so most of this file is attempts to get out of the media folder.
 * The cases are the ones that defeat a blacklist of `..` spellings: Windows
 * separators, an absolute path, a prefix that merely looks like the root, and
 * a NUL byte that truncates the name inside libc.
 */

const area = "media" as const;
let root: string;
let previousEnv: NodeJS.ProcessEnv;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "mehman-storage-"));
  // `env.ts` parses the whole environment at module load and throws when any
  // variable is missing, so pointing STORAGE_DIR at the temporary folder means
  // supplying all of them.
  previousEnv = process.env;
  const next: Record<string, string> = validEnv();
  next.STORAGE_DIR = root;
  process.env = next as NodeJS.ProcessEnv;
  vi.resetModules();
});

afterAll(async () => {
  process.env = previousEnv;
  vi.resetModules();
  await rm(root, { recursive: true, force: true });
});

async function paths() {
  return await import("@/server/storage/paths");
}

describe("resolveWithin", () => {
  it("resolves an ordinary media path under the area root", async () => {
    const { resolveWithin, areaRoot } = await paths();

    const result = resolveWithin(area, "2026/11/abc-site-visit-640.webp");

    expect(result).toBe(resolve(areaRoot(area), "2026/11/abc-site-visit-640.webp"));
    expect(result?.startsWith(areaRoot(area) + sep)).toBe(true);
  });

  it.each([
    ["parent traversal", "../private/2026/11/cv.pdf"],
    ["deep traversal", "../../.env"],
    ["traversal in the middle", "2026/../../../.env"],
    ["an absolute posix path", "/etc/passwd"],
    ["a NUL byte", "ok.webp\u0000.html"],
  ])("refuses %s", async (_label, attempt) => {
    const { resolveWithin } = await paths();

    expect(resolveWithin(area, attempt)).toBeNull();
  });

  it.each([
    ["a decoded backslash", "..\..\.env"],
    ["a leading backslash", "\windows\system32\config"],
  ])("contains %s rather than resolving it", async (_label, attempt) => {
    // A backslash is a path separator on Windows and an ordinary filename
    // character on Linux, which is the host. Either way the result has to stay
    // under the area root — that, not a rejection, is the property worth
    // asserting, and it is the one that holds on both platforms.
    const { resolveWithin, areaRoot } = await paths();

    const result = resolveWithin(area, attempt);

    if (result !== null) expect(result.startsWith(areaRoot(area) + sep)).toBe(true);
  });

  it("refuses a sibling folder whose name starts with the area name", async () => {
    // Without the trailing separator in the prefix check, `media-backup` would
    // pass: it starts with the same characters as `media`.
    const { resolveWithin } = await paths();

    expect(resolveWithin(area, "../media-backup/secret.webp")).toBeNull();
  });
});

describe("mediaContentType", () => {
  it.each([
    ["photo.webp", "image/webp"],
    ["PHOTO.WEBP", "image/webp"],
    ["scan.PDF", "application/pdf"],
    ["mark.svg", "image/svg+xml"],
  ])("types %s", async (name, expected) => {
    const { mediaContentType } = await paths();

    expect(mediaContentType(name)).toBe(expected);
  });

  it.each(["page.html", "script.js", "archive.zip", "noextension", "shell.php"])(
    "refuses to type %s",
    async (name) => {
      const { mediaContentType } = await paths();

      // A served `.html` from the media folder would be stored XSS on this
      // site's own origin, so an unlisted extension has no type and the route
      // answers 404 rather than guessing one.
      expect(mediaContentType(name)).toBeNull();
    },
  );
});

describe("writeStored", () => {
  it("writes through a staging name and leaves no .part behind", async () => {
    const { writeStored, statStored } = await import("@/server/storage/files");
    const { areaRoot } = await paths();

    const relative = "2026/11/round-trip.webp";
    const body = new TextEncoder().encode("not really a webp");

    const written = await writeStored(area, relative, body);

    expect(await readFile(written, "utf8")).toBe("not really a webp");
    const stored = await statStored(area, relative);
    expect(stored?.sizeBytes).toBe(body.byteLength);
    expect(stored?.etag).toMatch(/^W\/"[0-9a-f]+-[0-9a-f]+"$/);

    const { readdir } = await import("node:fs/promises");
    const entries = await readdir(join(areaRoot(area), "2026/11"));
    expect(entries.filter((entry) => entry.endsWith(".part"))).toEqual([]);
  });

  it("refuses to write outside the area", async () => {
    const { writeStored } = await import("@/server/storage/files");

    await expect(writeStored(area, "../../escaped.webp", new Uint8Array([1]))).rejects.toThrow(
      /outside media/,
    );
  });
});

describe("statStored", () => {
  it("is null for a missing file rather than throwing", async () => {
    const { statStored } = await import("@/server/storage/files");

    expect(await statStored(area, "2026/11/never-uploaded.webp")).toBeNull();
  });

  it("is null for a directory", async () => {
    const { statStored } = await import("@/server/storage/files");

    expect(await statStored(area, "2026")).toBeNull();
  });
});

describe("datePrefix", () => {
  it("is zero-padded and UTC", async () => {
    const { datePrefix } = await import("@/server/storage/files");

    expect(datePrefix(new Date("2026-01-09T23:30:00Z"))).toBe("2026/01");
    // Local time in Dhaka is already the 10th here; the prefix must not be,
    // or a file written at 23:30 UTC on the last day of a month lands in the
    // next one and the two halves of a backup disagree.
    expect(datePrefix(new Date("2026-12-31T23:59:59Z"))).toBe("2026/12");
  });
});
