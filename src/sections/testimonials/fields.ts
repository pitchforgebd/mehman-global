import type { Fields } from "@/sections/fields";

export const testimonialsFields: Fields = [
  {
    name: "items",
    label: "Quotes",
    type: "list",
    min: 1,
    max: 6,
    of: [
      { name: "quote", label: "Quote", type: "textarea", maxLength: 400, required: true },
      { name: "name", label: "Name", type: "text", maxLength: 60, required: true },
      { name: "role", label: "Role", type: "text", maxLength: 60 },
      { name: "company", label: "Company", type: "text", maxLength: 60 },
      {
        name: "lang",
        label: "Language tag",
        type: "text",
        maxLength: 12,
        help: "For a quote not in English, e.g. bn.",
      },
    ],
  },
  {
    name: "autoplaySeconds",
    label: "Seconds per quote",
    type: "number",
    min: 4,
    max: 20,
    showWhen: { variant: ["carousel"] },
  },
];
