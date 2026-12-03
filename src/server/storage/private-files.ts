import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { fileProblem, type FileKind } from "@/forms/schemas";
import { datePrefix, writeStored } from "@/server/storage/files";

/**
 * Turning an uploaded form attachment into a `PrivateFile` row — docs/10
 * section 3 step 3.
 *
 * Split in two on purpose: `uploadProblem` is pure and can reject a file
 * before anything is written, the same shape `fileProblem` already has for
 * the browser's own check; `receiveUpload` is the only part that touches
 * disk. Neither sets `ownerType`/`ownerId`/`purpose` — those three are known
 * only once the lead row they belong to is being created, inside the same
 * transaction, so the caller adds them to this result rather than this
 * module guessing at them.
 */
export type UploadInput = {
  readonly name: string;
  readonly type: string;
  readonly bytes: Uint8Array;
};

export type ReceivedFile = {
  readonly path: string;
  readonly mime: string;
  readonly sizeBytes: number;
  readonly checksum: string;
};

/**
 * The first few bytes of each format the forms accept. Neither the browser's
 * `type` nor the filename extension is proof of what a file actually is — a
 * `.pdf` that is really an HTML page would otherwise be stored and later
 * served to whoever downloads it.
 */
const MAGIC: Record<string, readonly number[]> = {
  pdf: [0x25, 0x50, 0x44, 0x46], // %PDF
  jpg: [0xff, 0xd8, 0xff],
  jpeg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47],
  doc: [0xd0, 0xcf, 0x11, 0xe0], // old binary .doc (OLE2)
  docx: [0x50, 0x4b, 0x03, 0x04], // .docx is a zip
};

const MIME: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function extensionOf(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

/** A renamed Word export is common, so `.doc` also accepts the `.docx` (zip) signature. */
function matchesMagic(bytes: Uint8Array, extension: string): boolean {
  const signatures =
    extension === "doc" || extension === "docx" ? [MAGIC.doc, MAGIC.docx] : [MAGIC[extension]];

  return signatures.some((signature) => {
    if (!signature || bytes.length < signature.length) return false;
    return signature.every((byte, index) => bytes[index] === byte);
  });
}

/** Why a file is not acceptable, or null when it is — re-checked server-side. */
export function uploadProblem(file: UploadInput, kind: FileKind): string | null {
  const problem = fileProblem({ name: file.name, size: file.bytes.byteLength }, kind);
  if (problem) return problem;

  const extension = extensionOf(file.name);
  if (!matchesMagic(file.bytes, extension)) {
    return `${file.name} does not look like a real ${extension.toUpperCase()} file`;
  }
  return null;
}

/** Writes the file under `STORAGE_DIR/private`. Call `uploadProblem` first. */
export async function receiveUpload(file: UploadInput): Promise<ReceivedFile> {
  const extension = extensionOf(file.name);
  const requestPath = `${datePrefix()}/${randomBytes(16).toString("hex")}.${extension}`;
  await writeStored("private", requestPath, file.bytes);

  return {
    path: requestPath,
    mime: MIME[extension] ?? "application/octet-stream",
    sizeBytes: file.bytes.byteLength,
    checksum: createHash("sha256").update(file.bytes).digest("hex"),
  };
}
