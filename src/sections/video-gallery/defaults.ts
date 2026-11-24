import type { z } from "zod";

import type { videoGallerySchema } from "@/sections/video-gallery/schema";

export const videoGalleryDefaults: z.input<typeof videoGallerySchema> = {
  videos: [
    {
      youtubeId: "0000000000",
      title: "Video title",
      poster: "/img/video-tradetest.jpg",
      duration: "0:00",
      available: false,
    },
  ],
};
