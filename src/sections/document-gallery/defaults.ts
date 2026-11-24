import type { z } from "zod";

import type { documentGallerySchema } from "@/sections/document-gallery/schema";

export const documentGalleryDefaults: z.input<typeof documentGallerySchema> = {
  groups: [
    {
      title: "Group title",
      items: [
        {
          title: "Document title",
          issuer: "Issuing authority",
          pages: [{ src: "/img/doc-placeholder.svg", alt: "Scan of the document" }],
        },
      ],
    },
  ],
};
