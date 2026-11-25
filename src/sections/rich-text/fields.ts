import type { Fields } from "@/sections/fields";

export const richTextFields: Fields = [
  {
    name: "blocks",
    label: "Blocks",
    type: "list",
    min: 1,
    max: 6,
    of: [
      { name: "title", label: "Heading", type: "text", maxLength: 120 },
      { name: "body", label: "Body", type: "richtext", required: true },
    ],
  },
];
