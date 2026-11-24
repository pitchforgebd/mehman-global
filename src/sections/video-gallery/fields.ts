import type { Fields } from "@/sections/fields";

export const videoGalleryFields: Fields = [
  {
    name: "videos",
    label: "Videos",
    type: "list",
    min: 1,
    max: 6,
    of: [
      { name: "youtubeId", label: "YouTube URL", type: "youtube", required: true },
      { name: "title", label: "Title", type: "text", maxLength: 120, required: true },
      { name: "poster", label: "Poster image", type: "image", ratio: "16/9", required: true },
      { name: "duration", label: "Duration", type: "text", maxLength: 8, placeholder: "2:14" },
      {
        name: "available",
        label: "Footage supplied",
        type: "toggle",
        help: "Off until the real clip exists; the card then says so instead of playing.",
      },
    ],
  },
];
