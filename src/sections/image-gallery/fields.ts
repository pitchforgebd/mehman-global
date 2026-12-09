import type { Fields } from "@/sections/fields";

export const imageGalleryFields: Fields = [
  {
    name: "images",
    label: "Images",
    type: "list",
    min: 1,
    max: 40,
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
];
