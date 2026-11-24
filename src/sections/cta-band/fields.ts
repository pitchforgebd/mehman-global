import type { Fields } from "@/sections/fields";

export const ctaBandFields: Fields = [
  { name: "title", label: "Title", type: "text", maxLength: 120, required: true },
  { name: "text", label: "Text", type: "textarea", maxLength: 240 },
  {
    name: "ctas",
    label: "Buttons",
    type: "list",
    min: 1,
    max: 2,
    of: [{ name: "link", label: "Link", type: "link" }],
  },
  { name: "media", label: "Photograph", type: "image", showWhen: { variant: ["split"] } },
];
