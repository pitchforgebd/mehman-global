import type { z } from "zod";

import type { imageGallerySchema } from "@/sections/image-gallery/schema";

export const imageGalleryDefaults: z.input<typeof imageGallerySchema> = {
  // A section added in the editor starts on the Gallery screen, so what is added
  // there shows with no further step. Typed-in photographs are the other choice.
  source: "dashboard",
  images: [],
  lightbox: true,
};
