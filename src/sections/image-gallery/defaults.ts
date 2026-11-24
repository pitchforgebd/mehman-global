import type { z } from "zod";

import type { imageGallerySchema } from "@/sections/image-gallery/schema";

export const imageGalleryDefaults: z.input<typeof imageGallerySchema> = {
  images: [{ src: "/img/intro-office.jpg", alt: "Describe this photograph" }],
  lightbox: true,
};
