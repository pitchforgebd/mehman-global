import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

// Named so the mock factory can ask for the real module's type without an
// inline `import()` annotation, which the lint config forbids.
import type * as StorageFiles from "@/server/storage/files";

/**
 * The media pipeline — docs/11 sections 1, 2, 3 and 7.
 *
 * What is worth testing here is everything that decides whether bytes from a
 * browser are allowed onto the disk: the magic-byte check, the width ladder,
 * the SVG rules, the path the file is written to and the caps. Those are pure
 * functions and a service whose only side effects are two mocked calls, so
 * each case is an assertion about a decision rather than about a database.
 *
 * `db`, `publishContent` and the two file-writing functions are replaced; the
 * rest of the storage module is the real one, because `datePrefix` is what
 * puts an upload in `2026/11` and a test that mocked it would be checking its
 * own arithmetic. `image-size` is real too — the WebP bytes below are built by
 * hand, so the dimension check is measured against a genuine header rather
 * than against a stub that agrees by construction.
 */
const { mediaFindFirst, mediaCreate, mediaFindUnique, mediaDelete, postFindMany, usage } =
  vi.hoisted(() => ({
    mediaFindFirst: vi.fn(),
    mediaCreate: vi.fn(),
    mediaFindUnique: vi.fn(),
    mediaDelete: vi.fn(),
    postFindMany: vi.fn(),
    usage: {
      galleryImageCount: vi.fn(),
      galleryImageDeleteMany: vi.fn(),
      docPageCount: vi.fn(),
      docPageDeleteMany: vi.fn(),
      videoCount: vi.fn(),
      clientCount: vi.fn(),
      docCount: vi.fn(),
      pageFindMany: vi.fn(() => Promise.resolve([] as unknown[])),
    },
  }));

const { writeStored, deleteStored, publishContent } = vi.hoisted(() => ({
  writeStored: vi.fn(),
  deleteStored: vi.fn(),
  publishContent: vi.fn(),
}));

// `vi.hoisted`, because `vi.mock` is hoisted above every declaration in the
// file: a plain `const` referenced from inside a factory is a ReferenceError.
vi.mock("@/server/db", () => ({
  db: {
    media: {
      findFirst: mediaFindFirst,
      create: mediaCreate,
      findUnique: mediaFindUnique,
      delete: mediaDelete,
    },
    post: { findMany: postFindMany },
    galleryImage: { count: usage.galleryImageCount, deleteMany: usage.galleryImageDeleteMany },
    companyDocumentPage: { count: usage.docPageCount, deleteMany: usage.docPageDeleteMany },
    video: { count: usage.videoCount },
    client: { findMany: () => Promise.resolve([]), count: usage.clientCount },
    companyDocument: { count: usage.docCount },
    heroSlide: { count: () => Promise.resolve(0), deleteMany: () => Promise.resolve() },
    welcomePopup: { count: () => Promise.resolve(0), deleteMany: () => Promise.resolve() },
    offering: { count: () => Promise.resolve(0), findMany: () => Promise.resolve([]) },
    country: { count: () => Promise.resolve(0), findMany: () => Promise.resolve([]) },
    serviceDetail: { count: () => Promise.resolve(0), findMany: () => Promise.resolve([]) },
    teamMember: { count: () => Promise.resolve(0) },
    page: { findMany: usage.pageFindMany },
    menuItem: { findMany: () => Promise.resolve([]) },
    siteSetting: { findMany: () => Promise.resolve([]) },
    $transaction: (operations: Promise<unknown>[]) => Promise.all(operations),
  },
}));

// Mocked rather than imported: the real one calls `revalidateTag`, which needs
// a Next request context that a unit test has no business standing up.
vi.mock("@/server/cache/publish", () => ({ publishContent }));

vi.mock("@/server/storage/files", async (importOriginal) => ({
  ...(await importOriginal<typeof StorageFiles>()),
  writeStored,
  deleteStored,
}));

let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  // `env.ts` parses the whole environment at module load and throws when any
  // variable is missing, so a server module cannot be imported without it.
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterAll(() => {
  process.env = previousEnv;
  vi.resetModules();
});

afterEach(() => {
  vi.clearAllMocks();
});

const service = () => import("@/server/services/media");
const pipeline = () => import("@/lib/image-pipeline");

/* ── fixtures ───────────────────────────────────────────────────────────── */

/**
 * A lossless WebP header with real dimensions in it.
 *
 * Hand-built because the alternative is a binary fixture in the repository,
 * and 40 bytes with the bit layout written down is more use to the next reader
 * than a file they cannot inspect. `image-size` reads the 14-bit width and
 * height out of the VP8L header, so this is enough for it to measure.
 */
function webp(width: number, height: number): Uint8Array {
  const payload = new Uint8Array(12);
  payload[0] = 0x2f; // VP8L signature byte
  const packed = (width - 1) | ((height - 1) << 14);
  payload[1] = packed & 0xff;
  payload[2] = (packed >>> 8) & 0xff;
  payload[3] = (packed >>> 16) & 0xff;
  payload[4] = (packed >>> 24) & 0xff;

  const bytes = new Uint8Array(20 + payload.length);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0); // "RIFF"
  const riffSize = 4 + 8 + payload.length;
  bytes[4] = riffSize & 0xff;
  bytes[5] = (riffSize >>> 8) & 0xff;
  bytes.set([0x57, 0x45, 0x42, 0x50], 8); // "WEBP"
  bytes.set([0x56, 0x50, 0x38, 0x4c], 12); // "VP8L"
  bytes[16] = payload.length & 0xff;
  bytes.set(payload, 20);
  return bytes;
}

function ascii(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

const PNG_HEADER = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG_HEADER = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]);

function imageInput(overrides: Record<string, unknown> = {}) {
  return {
    originalName: "site-visit.jpg",
    sourceBytes: 2_000_000,
    width: 1600,
    height: 1200,
    variants: [{ width: 480, height: 360, bytes: webp(480, 360) }],
    uploadedById: "usr_1",
    ...overrides,
  };
}

/* ── magic bytes, docs/11 section 2 step 4 ──────────────────────────────── */

describe("detectFormat — what the body actually is", () => {
  it("reads WebP, JPEG, PNG and PDF from their first bytes", async () => {
    const { detectFormat } = await service();

    expect(detectFormat(webp(8, 8))).toBe("webp");
    expect(detectFormat(JPEG_HEADER)).toBe("jpeg");
    expect(detectFormat(PNG_HEADER)).toBe("png");
    expect(detectFormat(ascii("%PDF-1.7\n…"))).toBe("pdf");
  });

  it("refuses a RIFF container that is not a WebP", async () => {
    const { detectFormat } = await service();

    // The four bytes after "RIFF" are a length, so a check that stopped there
    // would accept every AVI and WAV ever made.
    const avi = ascii("RIFF\u0010\u0000\u0000\u0000AVI LIST");
    expect(detectFormat(avi)).toBeNull();
  });

  it.each([
    ["a GIF", "GIF89a…"],
    ["an HTML page", "<!doctype html><script>alert(1)</script>"],
    ["an SVG, which is text", '<svg xmlns="http://www.w3.org/2000/svg"></svg>'],
    ["a PHP file", "<?php system($_GET['c']); ?>"],
    ["an empty body", ""],
  ])("refuses %s", async (_label, content) => {
    const { detectFormat } = await service();

    expect(detectFormat(ascii(content))).toBeNull();
  });

  it("refuses a truncated header rather than reading past the end", async () => {
    const { detectFormat } = await service();

    // The first two bytes of a JPEG, which is not a JPEG.
    expect(detectFormat(new Uint8Array([0xff, 0xd8]))).toBeNull();
    // "RIFF" and nothing else.
    expect(detectFormat(ascii("RIFF"))).toBeNull();
  });
});

/* ── the width ladder, docs/11 section 2 ────────────────────────────────── */

describe("variantWidthsFor — the ladder never goes above the original", () => {
  it("produces the full ladder for a large original", async () => {
    const { variantWidthsFor } = await pipeline();

    expect(variantWidthsFor(4000)).toEqual([480, 768, 1280, 1920]);
  });

  it.each([
    [1920, [480, 768, 1280, 1920]],
    [1919, [480, 768, 1280]],
    [1000, [480, 768]],
    [768, [480, 768]],
    [767, [480]],
    [480, [480]],
  ])("stops at %i", async (original, expected) => {
    const { variantWidthsFor } = await pipeline();

    expect(variantWidthsFor(original)).toEqual(expected);
  });

  it("falls back to the original width when it is below the first rung", async () => {
    const { variantWidthsFor } = await pipeline();

    // A logo 300px wide. An empty list would mean an image with no file at
    // all, and the 480 rung would be an upscale.
    expect(variantWidthsFor(300)).toEqual([300]);
    expect(variantWidthsFor(1)).toEqual([1]);
  });

  it("never returns a width above the original, at any size", async () => {
    const { variantWidthsFor } = await pipeline();

    for (let original = 1; original <= 2600; original += 7) {
      for (const width of variantWidthsFor(original)) {
        expect(width, `width ${width} for an original of ${original}`).toBeLessThanOrEqual(
          original,
        );
      }
    }
  });

  it("agrees with the loader's ladder", async () => {
    const { VARIANT_WIDTHS } = await pipeline();

    // `src/lib/image-loader.ts` holds the same four numbers, and a file served
    // at a width the loader never asks for is a file nobody downloads.
    expect([...VARIANT_WIDTHS]).toEqual([480, 768, 1280, 1920]);
  });
});

/* ── EXIF, docs/11 section 2 ────────────────────────────────────────────── */

describe("readExifOrientation", () => {
  /** A JPEG with one APP1 segment holding a little-endian TIFF orientation tag. */
  function jpegWithOrientation(orientation: number): Uint8Array {
    const tiff = [
      0x49,
      0x49,
      0x2a,
      0x00, // "II", 42
      0x08,
      0x00,
      0x00,
      0x00, // first IFD at offset 8
      0x01,
      0x00, // one entry
      0x12,
      0x01, // tag 0x0112 (orientation)
      0x03,
      0x00, // type SHORT
      0x01,
      0x00,
      0x00,
      0x00, // one value
      orientation,
      0x00,
      0x00,
      0x00,
    ];
    const app1 = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...tiff];
    const length = app1.length + 2;
    return new Uint8Array([
      0xff,
      0xd8,
      0xff,
      0xe1,
      (length >> 8) & 0xff,
      length & 0xff,
      ...app1,
      0xff,
      0xda,
    ]);
  }

  it("reads the tag", async () => {
    const { readExifOrientation } = await pipeline();

    expect(readExifOrientation(jpegWithOrientation(6))).toBe(6);
    expect(readExifOrientation(jpegWithOrientation(1))).toBe(1);
  });

  it("is 1 for a file with no tag, and for one that is not a JPEG", async () => {
    const { readExifOrientation } = await pipeline();

    expect(readExifOrientation(JPEG_HEADER)).toBe(1);
    expect(readExifOrientation(webp(8, 8))).toBe(1);
    expect(readExifOrientation(new Uint8Array())).toBe(1);
  });

  it("knows which orientations swap the axes", async () => {
    const { orientationSwapsAxes } = await pipeline();

    // 6 and 8 are the quarter turns a phone records when it is held upright;
    // without the swap every portrait photograph is stored on its side.
    expect([1, 2, 3, 4].map(orientationSwapsAxes)).toEqual([false, false, false, false]);
    expect([5, 6, 7, 8].map(orientationSwapsAxes)).toEqual([true, true, true, true]);
  });
});

/* ── SVG, docs/11 section 3 ─────────────────────────────────────────────── */

describe("svgRejection — docs/11 section 3", () => {
  const clean = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>',
    // An internal reference, which is how every gradient and clip path works
    // and must not be mistaken for an external one.
    '<svg xmlns="http://www.w3.org/2000/svg"><use href="#mark"/><rect fill="url(#g)"/></svg>',
  ];

  it.each(clean)("accepts a plain SVG", async (source) => {
    const { svgRejection } = await service();

    expect(svgRejection(source)).toBeNull();
  });

  it.each([
    ["a script element", "<svg><script>fetch('/admin')</script></svg>", /script/],
    ["an upper-case script element", "<SVG><SCRIPT>x</SCRIPT></SVG>", /script/],
    ["an inline handler", '<svg onload="fetch(1)"></svg>', /event handler/],
    ["a spaced handler", '<svg\n  onLoad = "x"></svg>', /event handler/],
    ["a handler on a child", '<svg><rect onclick="x"/></svg>', /event handler/],
    ["a javascript URL", '<svg><a href="javascript:alert(1)">x</a></svg>', /javascript/],
    [
      "an entity-encoded javascript URL",
      '<svg><a href="javascript&#58;x">y</a></svg>',
      /javascript/,
    ],
    ["a foreignObject", "<svg><foreignObject><body/></foreignObject></svg>", /foreignObject/],
    ["an external href", '<svg><image href="https://evil.example/x.png"/></svg>', /another server/],
    [
      "an external xlink:href",
      '<svg><use xlink:href="//evil.example/x.svg#a"/></svg>',
      /another server/,
    ],
  ])("refuses %s", async (_label, source, expected) => {
    const { svgRejection } = await service();

    expect(svgRejection(source)).toMatch(expected);
  });

  it("refuses an SVG through the service, before anything is written", async () => {
    const { uploadSvg } = await service();

    const result = await uploadSvg({
      originalName: "mark.svg",
      bytes: ascii("<svg><script>x</script></svg>"),
      uploadedById: "usr_1",
    });

    expect(result.ok).toBe(false);
    expect(writeStored).not.toHaveBeenCalled();
    expect(mediaCreate).not.toHaveBeenCalled();
  });

  it("refuses a file that is not an SVG at all", async () => {
    const { uploadSvg } = await service();

    const result = await uploadSvg({
      originalName: "not-really.svg",
      bytes: ascii("<html><body>hello</body></html>"),
      uploadedById: null,
    });

    expect(result.ok).toBe(false);
    expect(writeStored).not.toHaveBeenCalled();
  });
});

/* ── the storage path, docs/11 section 1 ────────────────────────────────── */

describe("the storage path builder", () => {
  it("is <yyyy>/<mm>/<id>-<slug>, with the date in UTC", async () => {
    const { mediaBasePath, variantPath, mediaSrc } = await service();

    // 23:30 UTC on the 9th is already the 10th in Dhaka; the prefix must not
    // be, or a file written at the turn of a month lands in the next one.
    const base = mediaBasePath("abc123", "site-visit", new Date("2026-01-09T23:30:00Z"));

    expect(base).toBe("2026/01/abc123-site-visit");
    expect(variantPath(base, 768, "webp")).toBe("2026/01/abc123-site-visit-768.webp");
    expect(mediaSrc(base)).toBe("/media/2026/01/abc123-site-visit");
  });

  it.each([
    ["Site Visit, Doha (2026).JPG", "site-visit-doha-2026"],
    ["café-façade.png", "cafe-facade"],
    ["../../etc/passwd", "etc-passwd"],
    ["....", "file"],
    ["", "file"],
    [".webp", "file"],
  ])("reduces %o to %o", async (name, expected) => {
    const { fileSlug } = await service();

    expect(fileSlug(name)).toBe(expected);
  });

  it("keeps the slug short enough to leave room in the stored name", async () => {
    const { fileSlug, mediaBasePath, variantPath } = await service();

    const slug = fileSlug(`${"a very long file name indeed ".repeat(10)}.jpg`);
    expect(slug.length).toBeLessThanOrEqual(40);
    expect(slug.endsWith("-")).toBe(false);

    // `Media.fileName` is VarChar(191) and holds the base path; the width and
    // extension are added on top of it when the variant is written.
    const stored = variantPath(mediaBasePath("0123456789abcdef", slug), 1920, "webp");
    expect(stored.length).toBeLessThan(191);
  });

  it("never produces a path that escapes the media folder", async () => {
    const { fileSlug, mediaBasePath } = await service();

    for (const attempt of ["../../.env", "..\\..\\.env", "a/b/c.png", "x\u0000.webp"]) {
      const base = mediaBasePath("abc123", fileSlug(attempt));
      expect(base).not.toContain("..");
      expect(base.split("/")).toHaveLength(3);
    }
  });
});

/* ── the caps, docs/11 section 7 ────────────────────────────────────────── */

describe("the caps are the ones docs/11 section 7 states", () => {
  it("has not drifted from the table", async () => {
    const { SOURCE_MAX_BYTES, SOURCE_MAX_DIMENSION, VARIANT_MAX_WIDTH, PDF_MAX_BYTES } =
      await service();

    expect(SOURCE_MAX_BYTES).toBe(8 * 1024 * 1024);
    expect(SOURCE_MAX_DIMENSION).toBe(8000);
    expect(VARIANT_MAX_WIDTH).toBe(2560);
    expect(PDF_MAX_BYTES).toBe(10 * 1024 * 1024);
  });

  it("refuses a source file over 8 MB", async () => {
    const { uploadImage, SOURCE_MAX_BYTES } = await service();

    const result = await uploadImage(imageInput({ sourceBytes: SOURCE_MAX_BYTES + 1 }));

    expect(result.ok).toBe(false);
    expect(writeStored).not.toHaveBeenCalled();
  });

  it("refuses a source larger than 8000 pixels on a side", async () => {
    const { uploadImage } = await service();

    const result = await uploadImage(imageInput({ width: 9000, height: 100 }));

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/8000 pixels/);
    expect(writeStored).not.toHaveBeenCalled();
  });

  it("refuses a stored variant wider than 2560", async () => {
    const { uploadImage } = await service();

    const result = await uploadImage(
      imageInput({ variants: [{ width: 3000, height: 100, bytes: webp(3000, 100) }] }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/2560/);
    expect(writeStored).not.toHaveBeenCalled();
  });

  it("refuses a PDF over 10 MB, and a file that is not a PDF", async () => {
    const { uploadDocument, PDF_MAX_BYTES } = await service();

    const tooBig = await uploadDocument({
      originalName: "profile.pdf",
      bytes: new Uint8Array(PDF_MAX_BYTES + 1),
      uploadedById: null,
    });
    expect(tooBig.ok).toBe(false);

    const notAPdf = await uploadDocument({
      originalName: "profile.pdf",
      bytes: ascii("<html>not a pdf</html>"),
      uploadedById: null,
    });
    expect(notAPdf.ok).toBe(false);
    if (!notAPdf.ok) expect(notAPdf.error).toMatch(/not a PDF/);

    expect(writeStored).not.toHaveBeenCalled();
  });

  it("refuses a variant whose body is not a WebP or JPEG", async () => {
    const { uploadImage } = await service();

    // A PNG passes the magic-byte check for *a* format and is still not one of
    // the two the pipeline produces, which is the case a naive check misses.
    const result = await uploadImage(
      imageInput({ variants: [{ width: 480, height: 360, bytes: PNG_HEADER }] }),
    );

    expect(result.ok).toBe(false);
    expect(writeStored).not.toHaveBeenCalled();
  });

  it("refuses a variant whose measured size is not the declared one", async () => {
    const { uploadImage } = await service();

    // The declared width is what goes in the filename and in `variants`, so a
    // client that lies about it makes the loader pick a file of another size
    // and the page jumps as it loads.
    const result = await uploadImage(
      imageInput({ variants: [{ width: 480, height: 360, bytes: webp(64, 48) }] }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/64 × 48/);
    expect(writeStored).not.toHaveBeenCalled();
  });

  it("refuses an upload with no variants at all", async () => {
    const { uploadImage } = await service();

    const result = await uploadImage(imageInput({ variants: [] }));

    expect(result.ok).toBe(false);
    expect(mediaCreate).not.toHaveBeenCalled();
  });
});

/* ── the happy path and the dedupe ──────────────────────────────────────── */

describe("uploadImage — what is written and what is recorded", () => {
  it("writes one file per width and records them in the row", async () => {
    const { uploadImage } = await service();
    mediaFindFirst.mockResolvedValue(null);
    mediaCreate.mockImplementation(
      (args: { data: { id: string; fileName: string; alt?: string } }) =>
        Promise.resolve({ id: args.data.id, fileName: args.data.fileName, alt: null }),
    );
    writeStored.mockResolvedValue("/tmp/written");

    const result = await uploadImage(
      imageInput({
        originalName: "Doha Site Visit.jpg",
        variants: [
          { width: 768, height: 576, bytes: webp(768, 576) },
          { width: 480, height: 360, bytes: webp(480, 360) },
        ],
        blurDataUrl: "data:image/webp;base64,AAAA",
      }),
    );

    expect(result.ok).toBe(true);
    expect(writeStored).toHaveBeenCalledTimes(2);

    const written = writeStored.mock.calls.map((call) => String(call[1]));
    // Smallest first, so the checksum does not depend on the order the browser
    // sent them in.
    expect(written[0]).toMatch(/^\d{4}\/\d{2}\/[a-z0-9]{16}-doha-site-visit-480\.webp$/);
    expect(written[1]).toMatch(/-768\.webp$/);
    expect(writeStored.mock.calls.every((call) => call[0] === "media")).toBe(true);

    const created = mediaCreate.mock.calls[0]?.[0] as {
      data: {
        kind: string;
        fileName: string;
        mime: string;
        checksum: string;
        sizeBytes: number;
        variants: { w: number; file: string }[];
        blurDataUrl?: string;
      };
    };
    expect(created.data.kind).toBe("IMAGE");
    expect(created.data.mime).toBe("image/webp");
    // The base path only: no width and no extension, because the loader adds
    // those (docs/11 section 4).
    expect(created.data.fileName).not.toMatch(/\.webp$/);
    expect(created.data.checksum).toMatch(/^[0-9a-f]{64}$/);
    expect(created.data.variants.map((variant) => variant.w)).toEqual([480, 768]);
    expect(created.data.variants[0]?.file).toBe(written[0]);
    expect(created.data.blurDataUrl).toBe("data:image/webp;base64,AAAA");
    expect(publishContent).toHaveBeenCalledWith(["media"]);
  });

  it("reuses the existing row when the checksum matches, and writes nothing", async () => {
    const { uploadImage } = await service();
    mediaFindFirst.mockResolvedValue({
      id: "existing1",
      kind: "IMAGE",
      fileName: "2026/02/existing1-logo",
      width: 1600,
      height: 1200,
      variants: [{ w: 480, h: 360, file: "2026/02/existing1-logo-480.webp", bytes: 1000 }],
      blurDataUrl: null,
      alt: "The company logo",
    });

    const result = await uploadImage(imageInput());

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.id).toBe("existing1");
      expect(result.data.reused).toBe(true);
      // The alt text on the existing row is kept: it is somebody's work, and
      // the second upload carried none.
      expect(result.data.alt).toBe("The company logo");
    }
    expect(writeStored).not.toHaveBeenCalled();
    expect(mediaCreate).not.toHaveBeenCalled();
  });

  it("hashes the variants in width order, so the send order cannot change it", async () => {
    const { uploadImage } = await service();
    mediaFindFirst.mockResolvedValue(null);
    mediaCreate.mockImplementation((args: { data: { id: string; fileName: string } }) =>
      Promise.resolve({ id: args.data.id, fileName: args.data.fileName, alt: null }),
    );

    const ascending = [
      { width: 480, height: 360, bytes: webp(480, 360) },
      { width: 768, height: 576, bytes: webp(768, 576) },
    ];
    await uploadImage(imageInput({ variants: ascending }));
    await uploadImage(imageInput({ variants: [...ascending].reverse() }));

    const checksums = mediaCreate.mock.calls.map(
      (call) => (call[0] as { data: { checksum: string } }).data.checksum,
    );
    expect(checksums[0]).toBe(checksums[1]);
  });
});

/* ── deleting ───────────────────────────────────────────────────────────── */

function noDashboardUse(): void {
  usage.galleryImageCount.mockResolvedValue(0);
  usage.docPageCount.mockResolvedValue(0);
  usage.videoCount.mockResolvedValue(0);
  usage.clientCount.mockResolvedValue(0);
  usage.docCount.mockResolvedValue(0);
  usage.galleryImageDeleteMany.mockResolvedValue({ count: 0 });
  usage.docPageDeleteMany.mockResolvedValue({ count: 0 });
}

describe("deleteMedia", () => {
  it("refuses while the Gallery or a Clients logo uses the file, and says where", async () => {
    const { deleteMedia } = await service();
    mediaFindUnique.mockResolvedValue({
      id: "m3",
      originalName: "logo.png",
      fileName: "2026/02/m3-logo",
      variants: [],
    });
    postFindMany.mockResolvedValue([]);
    noDashboardUse();
    usage.galleryImageCount.mockResolvedValue(2);
    usage.clientCount.mockResolvedValue(1);

    const result = await deleteMedia("m3");

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/2 gallery images, 1 client logo/);
    expect(mediaDelete).not.toHaveBeenCalled();
    expect(deleteStored).not.toHaveBeenCalled();
  });

  it("refuses while a page's words name the file, by id or by address", async () => {
    const { deleteMedia } = await service();
    mediaFindUnique.mockResolvedValue({
      id: "m3",
      originalName: "team.jpg",
      fileName: "2026/02/m3-team",
      variants: [],
    });
    postFindMany.mockResolvedValue([]);
    noDashboardUse();
    for (const media of [{ mediaId: "m3" }, { src: "/media/2026/02/m3-team-800.webp" }]) {
      usage.pageFindMany.mockResolvedValueOnce([
        { title: "About us", sections: [{ data: media }] },
      ]);
      const result = await deleteMedia("m3");
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toContain("the page “About us”");
    }
    expect(mediaDelete).not.toHaveBeenCalled();
  });

  it("when forced, takes the gallery images and document pages that cannot outlive the file", async () => {
    const { deleteMedia } = await service();
    mediaFindUnique.mockResolvedValue({
      id: "m4",
      originalName: "scan.jpg",
      fileName: "2026/02/m4-scan",
      variants: [],
    });
    noDashboardUse();
    usage.galleryImageCount.mockResolvedValue(1);
    deleteStored.mockResolvedValue(true);

    const result = await deleteMedia("m4", { force: true });

    expect(result.ok).toBe(true);
    expect(usage.galleryImageDeleteMany).toHaveBeenCalledWith({ where: { mediaId: "m4" } });
    expect(usage.docPageDeleteMany).toHaveBeenCalledWith({ where: { mediaId: "m4" } });
    expect(mediaDelete).toHaveBeenCalled();
  });

  it("refuses while a post uses the file as its cover, and names the post", async () => {
    const { deleteMedia } = await service();
    mediaFindUnique.mockResolvedValue({
      id: "m1",
      originalName: "cover.jpg",
      fileName: "2026/02/m1-cover",
      variants: [],
    });
    postFindMany.mockResolvedValue([{ title: "Recruiting welders for Qatar" }]);

    const result = await deleteMedia("m1");

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/Recruiting welders for Qatar/);
    expect(mediaDelete).not.toHaveBeenCalled();
    expect(deleteStored).not.toHaveBeenCalled();
  });

  it("removes the row before the files, and every stored width", async () => {
    const { deleteMedia } = await service();
    mediaFindUnique.mockResolvedValue({
      id: "m1",
      originalName: "cover.jpg",
      fileName: "2026/02/m1-cover",
      variants: [
        { w: 480, h: 360, file: "2026/02/m1-cover-480.webp", bytes: 1 },
        { w: 768, h: 576, file: "2026/02/m1-cover-768.webp", bytes: 2 },
      ],
    });
    postFindMany.mockResolvedValue([]);
    deleteStored.mockResolvedValue(true);
    noDashboardUse();

    const result = await deleteMedia("m1");

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.filesRemoved).toBe(2);
    // An image's `fileName` is a base path with no extension, so it is not a
    // file of its own and must not be passed to the filesystem as one.
    expect(deleteStored.mock.calls.map((call) => String(call[1]))).toEqual([
      "2026/02/m1-cover-480.webp",
      "2026/02/m1-cover-768.webp",
    ]);
  });

  it("deletes the single file of an SVG or a PDF", async () => {
    const { deleteMedia } = await service();
    mediaFindUnique.mockResolvedValue({
      id: "m2",
      originalName: "profile.pdf",
      fileName: "2026/02/m2-profile.pdf",
      variants: null,
    });
    postFindMany.mockResolvedValue([]);
    deleteStored.mockResolvedValue(true);
    noDashboardUse();

    const result = await deleteMedia("m2", { force: true });

    expect(result.ok).toBe(true);
    expect(deleteStored).toHaveBeenCalledWith("media", "2026/02/m2-profile.pdf");
    // Forced, so the in-use question was never asked.
    expect(postFindMany).not.toHaveBeenCalled();
  });
});

/* ── reading the JSON column back ───────────────────────────────────────── */

describe("readVariants", () => {
  it("sorts by width and drops anything malformed", async () => {
    const { readVariants } = await service();

    const parsed = readVariants([
      { w: 768, h: 576, file: "b.webp", bytes: 2 },
      { w: 480, h: 360, file: "a.webp", bytes: 1 },
      { w: "1280", h: 960, file: "c.webp", bytes: 3 },
      { w: 1920, file: "d.webp" },
      null,
      "nonsense",
    ]);

    expect(parsed.map((variant) => variant.file)).toEqual(["a.webp", "b.webp"]);
  });

  it("is an empty list for a column that holds anything else", async () => {
    const { readVariants } = await service();

    // A JSON column holds whatever was written to it, including by an earlier
    // version of this code. A cast here would become `undefined.w` inside a
    // React render.
    expect(readVariants(null)).toEqual([]);
    expect(readVariants({ w: 480 })).toEqual([]);
    expect(readVariants("[]")).toEqual([]);
  });
});
