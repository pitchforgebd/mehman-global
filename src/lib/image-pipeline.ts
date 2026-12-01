import "client-only";

/**
 * Image resizing, in the browser — docs/11 section 2.
 *
 * The server never decodes an image, and that is the whole reason this file
 * exists. The obvious alternative is sharp in the upload handler, which is one
 * call instead of two hundred lines here — and it is a native binary compiled
 * for the machine that installed it, which CLAUDE.md non-negotiable 3 bans
 * because the shared cPanel host has no build toolchain and would be handed
 * the wrong `.node` file by the deploy (D-002). The admin's laptop already has
 * a hardware image decoder in it, so the work happens there and the server
 * only ever checks what arrives.
 *
 * `createImageBitmap` with `OffscreenCanvas` where they exist, a `<canvas>`
 * and an `<img>` where they do not, and JPEG where WebP cannot be encoded.
 * None of the three fallbacks is hypothetical: Safari gained
 * `OffscreenCanvas.convertToBlob` late, and `canvas.toBlob` silently answers
 * with a PNG when it is asked for a format it does not have, which is why the
 * format is read back off the blob rather than assumed.
 */

/** docs/11 section 2, and the same ladder `src/lib/image-loader.ts` serves. */
export const VARIANT_WIDTHS = [480, 768, 1280, 1920] as const;

/** docs/11 section 2 — a 24px blur placeholder, inlined as a data URL. */
export const PLACEHOLDER_WIDTH = 24;

export const WEBP_QUALITY = 0.82;

/** Quality is nearly free at 24px wide, and the blur hides the rest. */
const PLACEHOLDER_QUALITY = 0.6;

export type VariantFormat = "image/webp" | "image/jpeg";

export type EncodedVariant = {
  readonly width: number;
  readonly height: number;
  readonly bytes: Uint8Array;
};

export type PipelineResult = {
  /** The decoded, auto-oriented dimensions — not what EXIF or the file name claimed. */
  readonly width: number;
  readonly height: number;
  readonly format: VariantFormat;
  readonly variants: readonly EncodedVariant[];
  readonly blurDataUrl: string;
};

/**
 * Which widths to produce for an original this wide.
 *
 * Never above the original (docs/11 section 2): upscaling spends bytes to
 * invent detail, and the `sizes` attribute would then pick the invented one on
 * a wide screen. A logo 300px wide therefore gets a single variant at its own
 * width rather than the 480 rung — `MediaImage` passes the stored widths to
 * the loader, so an off-ladder width is served correctly and an empty list
 * would mean an image with no file at all.
 */
export function variantWidthsFor(originalWidth: number): number[] {
  const rounded = Math.max(1, Math.round(originalWidth));
  const onLadder = VARIANT_WIDTHS.filter((width) => width <= rounded);
  return onLadder.length > 0 ? [...onLadder] : [rounded];
}

/* ── EXIF orientation ───────────────────────────────────────────────────── */

/**
 * The EXIF orientation tag, or 1 when there is none.
 *
 * Needed only on the fallback path. `createImageBitmap(blob, {
 * imageOrientation: "from-image" })` applies it in the decoder, which is both
 * faster and more correct; this is for the browsers that have no
 * `createImageBitmap`, where the `<img>` element's own orientation handling
 * cannot be read back as a number and the canvas therefore has to be
 * transformed by hand.
 *
 * Phones shoot in landscape and record "rotate this" in a tag, so skipping it
 * means every portrait photograph from a site visit is stored on its side.
 */
export function readExifOrientation(bytes: Uint8Array): number {
  const at = (index: number): number => bytes[index] ?? 0;

  // JPEG start-of-image. PNG and WebP carry no orientation tag worth reading.
  if (bytes.length < 4 || at(0) !== 0xff || at(1) !== 0xd8) return 1;

  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (at(offset) !== 0xff) return 1;
    const marker = at(offset + 1);

    // Padding and the standalone markers carry no length field.
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    // Start of scan: the entropy-coded data begins and no more segments follow.
    if (marker === 0xda) return 1;

    const length = (at(offset + 2) << 8) | at(offset + 3);
    if (length < 2) return 1;

    if (marker === 0xe1) {
      const header = offset + 4;
      const label = String.fromCharCode(at(header), at(header + 1), at(header + 2), at(header + 3));
      // "Exif\0\0" is six bytes, then the TIFF header starts.
      if (label === "Exif") return orientationFromTiff(bytes, header + 6);
    }

    offset += 2 + length;
  }

  return 1;
}

function orientationFromTiff(bytes: Uint8Array, start: number): number {
  const at = (index: number): number => bytes[index] ?? 0;

  // "II" little-endian, "MM" big-endian. Both occur in the wild: Apple writes
  // one and several Android makers write the other.
  const byteOrder = (at(start) << 8) | at(start + 1);
  const little = byteOrder === 0x4949;
  if (!little && byteOrder !== 0x4d4d) return 1;

  const u16 = (index: number): number =>
    little ? at(index) | (at(index + 1) << 8) : (at(index) << 8) | at(index + 1);
  const u32 = (index: number): number =>
    little
      ? (at(index) | (at(index + 1) << 8) | (at(index + 2) << 16) | (at(index + 3) << 24)) >>> 0
      : ((at(index) << 24) | (at(index + 1) << 16) | (at(index + 2) << 8) | at(index + 3)) >>> 0;

  if (u16(start + 2) !== 0x002a) return 1;

  const directory = start + u32(start + 4);
  const entries = u16(directory);
  // A corrupt count would otherwise walk off the end of a short buffer; the
  // reads are bounded anyway, but a million iterations of nothing is not.
  if (entries > 512) return 1;

  for (let index = 0; index < entries; index += 1) {
    const entry = directory + 2 + index * 12;
    if (u16(entry) !== 0x0112) continue;
    const value = u16(entry + 8);
    return value >= 1 && value <= 8 ? value : 1;
  }

  return 1;
}

/** Orientations 5 to 8 are the rotated quarter turns, so width and height swap. */
export function orientationSwapsAxes(orientation: number): boolean {
  return orientation >= 5 && orientation <= 8;
}

/* ── the pipeline ───────────────────────────────────────────────────────── */

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type AnyContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

/**
 * Decode, auto-orient, resize and encode one file.
 *
 * Returns the real decoded dimensions rather than anything the file claimed
 * about itself, because those are what the server checks the variants against
 * and what `MediaImage` renders as `width`/`height` to hold the layout still.
 */
export async function buildImageVariants(file: Blob): Promise<PipelineResult> {
  const decoded = await decode(file);
  const oriented = toOrientedCanvas(decoded);

  try {
    // The placeholder is encoded first because it doubles as the format probe:
    // a browser that cannot write WebP answers with a PNG, and finding that
    // out on a 24px canvas is cheaper than finding it out on a 1920px one.
    const probe = await encodeCanvas(scale(oriented, PLACEHOLDER_WIDTH), "image/webp", {
      quality: PLACEHOLDER_QUALITY,
    });
    const format: VariantFormat = probe?.type === "image/webp" ? "image/webp" : "image/jpeg";

    const placeholder =
      format === "image/webp" && probe
        ? probe
        : await encodeCanvas(scale(oriented, PLACEHOLDER_WIDTH), format, {
            quality: PLACEHOLDER_QUALITY,
          });
    if (!placeholder) throw new Error("This browser could not encode the image.");

    const variants: EncodedVariant[] = [];
    for (const width of variantWidthsFor(oriented.width)) {
      const target = scale(oriented, width);
      const blob = await encodeCanvas(target, format, { quality: WEBP_QUALITY });
      if (!blob) throw new Error("This browser could not encode the image.");
      variants.push({
        width: target.width,
        height: target.height,
        bytes: new Uint8Array(await blob.arrayBuffer()),
      });
    }

    return {
      width: oriented.width,
      height: oriented.height,
      format,
      variants,
      blurDataUrl: await toDataUrl(placeholder),
    };
  } finally {
    // An ImageBitmap holds decoded pixels outside the JavaScript heap, so the
    // garbage collector cannot be relied on to notice. Twenty photographs
    // selected at once is a few hundred megabytes if nothing releases them.
    if ("close" in decoded.image && typeof decoded.image.close === "function") {
      decoded.image.close();
    }
  }
}

type Decoded = {
  readonly image: CanvasImageSource;
  readonly width: number;
  readonly height: number;
  readonly orientation: number;
};

async function decode(file: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { image: bitmap, width: bitmap.width, height: bitmap.height, orientation: 1 };
    } catch {
      // An implementation that rejects the option rather than ignoring it: the
      // bitmap is still usable, the rotation is just ours to apply.
      const bitmap = await createImageBitmap(file);
      return {
        image: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        orientation: readExifOrientation(new Uint8Array(await file.arrayBuffer())),
      };
    }
  }

  const element = await decodeWithImageElement(file);
  return {
    image: element,
    width: element.naturalWidth,
    height: element.naturalHeight,
    orientation: readExifOrientation(new Uint8Array(await file.arrayBuffer())),
  };
}

function decodeWithImageElement(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const element = new Image();
    // `from-image` is the browser default for an `<img>`, and the transform
    // below would then be applied twice; `none` makes the canvas the only
    // place orientation happens.
    element.style.imageOrientation = "none";
    element.onload = () => {
      URL.revokeObjectURL(url);
      resolve(element);
    };
    element.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file is not an image this browser can read."));
    };
    element.src = url;
  });
}

type Sized = { readonly canvas: AnyCanvas; readonly width: number; readonly height: number };

/** The decoded image drawn upright, once, so every resize starts from it. */
function toOrientedCanvas(decoded: Decoded): Sized {
  const swap = orientationSwapsAxes(decoded.orientation);
  const width = swap ? decoded.height : decoded.width;
  const height = swap ? decoded.width : decoded.height;

  const canvas = makeCanvas(width, height);
  const context = contextFor(canvas);
  applyOrientation(context, decoded.orientation, width, height);
  context.drawImage(decoded.image, 0, 0, decoded.width, decoded.height);

  return { canvas, width, height };
}

function scale(source: Sized, targetWidth: number): Sized {
  const width = Math.max(1, Math.min(Math.round(targetWidth), source.width));
  const height = Math.max(1, Math.round((source.height * width) / source.width));

  const canvas = makeCanvas(width, height);
  const context = contextFor(canvas);
  // Default smoothing on a large downscale leaves visible aliasing on the
  // diagonal edges that site photographs are full of — scaffolding, cranes.
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(source.canvas, 0, 0, width, height);

  return { canvas, width, height };
}

function makeCanvas(width: number, height: number): AnyCanvas {
  if (typeof OffscreenCanvas === "function") return new OffscreenCanvas(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function contextFor(canvas: AnyCanvas): AnyContext {
  // `alpha: false` is tempting for photographs and wrong for logos: a
  // transparent PNG would be composited onto black.
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser would not give us a canvas to resize with.");
  return context as AnyContext;
}

function applyOrientation(
  context: AnyContext,
  orientation: number,
  width: number,
  height: number,
): void {
  // The six transforms EXIF defines, expressed against the *destination* box,
  // which is why width and height are the already-swapped ones.
  switch (orientation) {
    case 2:
      context.transform(-1, 0, 0, 1, width, 0);
      break;
    case 3:
      context.transform(-1, 0, 0, -1, width, height);
      break;
    case 4:
      context.transform(1, 0, 0, -1, 0, height);
      break;
    case 5:
      context.transform(0, 1, 1, 0, 0, 0);
      break;
    case 6:
      context.transform(0, 1, -1, 0, width, 0);
      break;
    case 7:
      context.transform(0, -1, -1, 0, width, height);
      break;
    case 8:
      context.transform(0, -1, 1, 0, 0, height);
      break;
    default:
      break;
  }
}

async function encodeCanvas(
  sized: Sized,
  type: VariantFormat,
  options: { quality: number },
): Promise<Blob | null> {
  const canvas = sized.canvas;

  if ("convertToBlob" in canvas) {
    try {
      return await canvas.convertToBlob({ type, quality: options.quality });
    } catch {
      // Throws rather than degrades when the format is unsupported, unlike
      // `toBlob` below. Either way the caller reads the type back.
      return null;
    }
  }

  return await new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, options.quality);
  });
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // `readAsDataURL` always produces a string; the union with ArrayBuffer is
      // there because one `FileReader` has four read methods.
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("The blur placeholder came back in the wrong form."));
    };
    reader.onerror = () => reject(new Error("The blur placeholder could not be read back."));
    reader.readAsDataURL(blob);
  });
}
