import type { Fields } from "@/sections/fields";

export const featureListFields: Fields = [
  {
    name: "items",
    label: "Points",
    type: "list",
    min: 2,
    max: 8,
    of: [
      { name: "icon", label: "Icon", type: "icon" },
      { name: "title", label: "Title", type: "text", maxLength: 60, required: true },
      { name: "text", label: "Text", type: "textarea", maxLength: 220 },
    ],
  },
  { name: "media", label: "Photograph", type: "image", showWhen: { variant: ["with-image"] } },
];
