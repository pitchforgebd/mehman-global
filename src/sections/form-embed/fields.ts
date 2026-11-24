import type { Fields } from "@/sections/fields";

export const formEmbedFields: Fields = [
  {
    name: "form",
    label: "Form",
    type: "select",
    required: true,
    options: [
      { value: "job-order", label: "Job order (employers)" },
      { value: "candidate-cv", label: "Candidate CV" },
    ],
  },
  { name: "intro", label: "Intro", type: "textarea", maxLength: 320 },
];
