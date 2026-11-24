import type { Fields } from "@/sections/fields";

export const faqFields: Fields = [
  {
    name: "items",
    label: "Questions",
    type: "list",
    min: 1,
    max: 12,
    help: "These are published as structured data, so answer plainly and completely.",
    of: [
      { name: "question", label: "Question", type: "text", maxLength: 160, required: true },
      { name: "answer", label: "Answer", type: "textarea", maxLength: 600, required: true },
    ],
  },
];
