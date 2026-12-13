import type { Fields } from "@/sections/fields";
import { sourceField, WHEN_MANUAL } from "@/sections/source";

export const videoGalleryFields: Fields = [
  sourceField("Videos"),
  {
    name: "videos",
    label: "Videos",
    type: "list",
    min: 0,
    max: 12,
    showWhen: WHEN_MANUAL,
    of: [
      { name: "youtubeId", label: "YouTube URL", type: "youtube", required: true },
      { name: "title", label: "Title", type: "text", maxLength: 120, required: true },
      {
        name: "poster",
        label: "Poster image",
        type: "image",
        ratio: "16/9",
        help: "Optional. Left empty, the video's own YouTube thumbnail is used.",
      },
      { name: "duration", label: "Duration", type: "text", maxLength: 8, placeholder: "2:14" },
      {
        name: "available",
        label: "Footage supplied",
        type: "toggle",
        defaultOn: true,
        help: "Turn off only for a placeholder; the card then says so instead of playing.",
      },
    ],
  },
];
