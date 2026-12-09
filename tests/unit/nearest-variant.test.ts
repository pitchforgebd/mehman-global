import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

vi.mock("server-only", () => ({}));

let root: string;
let previousEnv: NodeJS.ProcessEnv;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "mgs-media-"));
  previousEnv = process.env;
  const env = validEnv();
  env["STORAGE_DIR"] = root;
  process.env = env as NodeJS.ProcessEnv;
  await mkdir(join(root, "media", "2026", "11"), { recursive: true });
  for (const name of [
    "abc-small-400.webp",
    "abc-photo-480.webp",
    "abc-photo-1280.webp",
    "abc-photo-1920.webp",
    "abc-photo-extra-480.webp",
  ]) {
    await writeFile(join(root, "media", "2026", "11", name), "x");
  }
});

afterAll(async () => {
  process.env = previousEnv;
  await rm(root, { recursive: true, force: true });
});

describe("nearestVariantPath", () => {
  it("serves the only stored width when an original was too small for the rung asked for", async () => {
    const { nearestVariantPath } = await import("@/server/storage/files");
    expect(await nearestVariantPath("media", "2026/11/abc-small-480.webp")).toBe(
      "2026/11/abc-small-400.webp",
    );
  });

  it("picks the smallest stored width at or above the one asked for", async () => {
    const { nearestVariantPath } = await import("@/server/storage/files");
    expect(await nearestVariantPath("media", "2026/11/abc-photo-768.webp")).toBe(
      "2026/11/abc-photo-1280.webp",
    );
  });

  it("falls back to the largest when nothing is wide enough", async () => {
    const { nearestVariantPath } = await import("@/server/storage/files");
    expect(await nearestVariantPath("media", "2026/11/abc-small-1920.webp")).toBe(
      "2026/11/abc-small-400.webp",
    );
  });

  it("does not mix up files that merely share a prefix", async () => {
    const { nearestVariantPath } = await import("@/server/storage/files");
    expect(await nearestVariantPath("media", "2026/11/abc-photo-1920.webp")).toBe(
      "2026/11/abc-photo-1920.webp",
    );
  });

  it("returns null for a non-variant path or a folder with no match", async () => {
    const { nearestVariantPath } = await import("@/server/storage/files");
    expect(await nearestVariantPath("media", "2026/11/abc.pdf")).toBeNull();
    expect(await nearestVariantPath("media", "2026/11/nothing-480.webp")).toBeNull();
    expect(await nearestVariantPath("media", "2026/12/abc-small-480.webp")).toBeNull();
  });
});
