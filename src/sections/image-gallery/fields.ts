import type { Fields } from "@/sections/fields";
import { sourceField, WHEN_DASHBOARD, WHEN_MANUAL } from "@/sections/source";

export const imageGalleryFields: Fields = [
  sourceField("Gallery"),
  {
    name: "albums",
    label: "Which albums",
    type: "albums",
    help: "Tick the albums this section shows. Leave all unticked to show every album, each under its own title.",
    showWhen: WHEN_DASHBOARD,
  },
  {
    name: "homeOnly",
    label: "Only photographs marked “Show on the home page”",
    type: "toggle",
    help: "Shown together, without album titles.",
    showWhen: WHEN_DASHBOARD,
  },
  {
    name: "images",
    label: "Images",
    type: "list",
    min: 0,
    max: 40,
    showWhen: WHEN_MANUAL,
    bulkUpload: { imageField: "src", labelField: "alt", folder: "gallery" },
    of: [
      { name: "src", label: "Image", type: "image", required: true },
      {
        name: "alt",
        label: "Alt text",
        type: "text",
        maxLength: 200,
        required: true,
        help: "Describe what the photograph shows. Required.",
      },
      { name: "caption", label: "Caption", type: "text", maxLength: 160 },
    ],
  },
  { name: "lightbox", label: "Open full size on click", type: "toggle" },
  { name: "cta", label: "Button beside the heading", type: "link" },
];
