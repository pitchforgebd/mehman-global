import type { Fields } from "@/sections/fields";

export const richSplitFields: Fields = [
  {
    name: "media",
    label: "Photograph",
    type: "image",
    showWhen: { variant: ["image-right", "image-left"] },
  },
  {
    name: "body",
    label: "Paragraphs",
    type: "list",
    min: 1,
    max: 4,
    of: [{ name: "text", label: "Paragraph", type: "textarea", maxLength: 600 }],
  },
  {
    name: "bullets",
    label: "Bullets",
    type: "list",
    max: 6,
    of: [{ name: "text", label: "Bullet", type: "text", maxLength: 120 }],
  },
  {
    name: "badges",
    label: "Badges",
    type: "list",
    max: 3,
    of: [
      { name: "label", label: "Label", type: "text", maxLength: 24 },
      { name: "value", label: "Value", type: "text", maxLength: 32 },
    ],
  },
  { name: "cta", label: "Button", type: "link" },
];
