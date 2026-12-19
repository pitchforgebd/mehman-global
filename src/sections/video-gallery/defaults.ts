import type { z } from "zod";

import type { videoGallerySchema } from "@/sections/video-gallery/schema";

export const videoGalleryDefaults: z.input<typeof videoGallerySchema> = {
  // Starts on the Videos screen; see the image gallery's defaults.
  source: "dashboard",
  videos: [],
};
