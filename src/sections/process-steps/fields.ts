import type { Fields } from "@/sections/fields";

export const processStepsFields: Fields = [
  {
    name: "steps",
    label: "Steps",
    type: "list",
    min: 3,
    max: 8,
    help: "Shown in order, numbered automatically.",
    of: [
      { name: "title", label: "Title", type: "text", maxLength: 48, required: true },
      { name: "text", label: "Text", type: "textarea", maxLength: 180, required: true },
      { name: "icon", label: "Icon", type: "icon", showWhen: { variant: ["cards"] } },
    ],
  },
];
