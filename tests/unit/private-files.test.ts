import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { validEnv } from "../helpers/valid-env";

/**
 * Receiving a form attachment — docs/10 section 3 step 3.
 *
 * Same temp-storage-root pattern `storage.test.ts` uses for `paths.ts`/
 * `files.ts`, since `receiveUpload` writes through them.
 */
let root: string;
let previousEnv: NodeJS.ProcessEnv;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "mehman-private-"));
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

async function privateFiles() {
  return await import("@/server/storage/private-files");
}

const PDF_BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a]); // "%PDF-1.4\n"
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const HTML_DISGUISED_AS_PDF = new TextEncoder().encode("<html>not actually a pdf</html>");

describe("uploadProblem", () => {
  it("accepts a real PDF for the cv kind", async () => {
    const { uploadProblem } = await privateFiles();

    const problem = uploadProblem(
      { name: "cv.pdf", type: "application/pdf", bytes: PDF_BYTES },
      "cv",
    );
    expect(problem).toBeNull();
  });

  it("rejects a file whose bytes don't match its extension", async () => {
    const { uploadProblem } = await privateFiles();

    const problem = uploadProblem(
      { name: "cv.pdf", type: "application/pdf", bytes: HTML_DISGUISED_AS_PDF },
      "cv",
    );
    expect(problem).toMatch(/does not look like/);
  });

  it("still rejects on size and extension before it ever checks magic bytes", async () => {
    const { uploadProblem } = await privateFiles();

    expect(
      uploadProblem({ name: "cv.exe", type: "application/octet-stream", bytes: PDF_BYTES }, "cv"),
    ).not.toBeNull();
    expect(
      uploadProblem({ name: "cv.pdf", type: "application/pdf", bytes: new Uint8Array() }, "cv"),
    ).not.toBeNull();
  });

  it("accepts a PNG for the jobOrder kind", async () => {
    const { uploadProblem } = await privateFiles();

    expect(
      uploadProblem({ name: "site.png", type: "image/png", bytes: PNG_BYTES }, "jobOrder"),
    ).toBeNull();
  });
});

describe("receiveUpload", () => {
  it("writes the file under a date prefix and returns a matching checksum", async () => {
    const { receiveUpload } = await privateFiles();

    const received = await receiveUpload({
      name: "cv.pdf",
      type: "application/pdf",
      bytes: PDF_BYTES,
    });

    expect(received.mime).toBe("application/pdf");
    expect(received.sizeBytes).toBe(PDF_BYTES.byteLength);
    expect(received.path).toMatch(/^\d{4}\/\d{2}\/[0-9a-f]{32}\.pdf$/);

    const onDisk = await readFile(join(root, "private", received.path));
    expect(Buffer.compare(onDisk, Buffer.from(PDF_BYTES))).toBe(0);
    expect(received.checksum).toHaveLength(64);
  });
});
