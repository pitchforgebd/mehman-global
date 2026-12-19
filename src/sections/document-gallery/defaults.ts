import type { z } from "zod";

import type { documentGallerySchema } from "@/sections/document-gallery/schema";

export const documentGalleryDefaults: z.input<typeof documentGallerySchema> = {
  // Starts on the Licences & certificates screen; see the image gallery's defaults.
  source: "dashboard",
  groups: [],
};
