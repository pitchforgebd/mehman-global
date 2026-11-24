import type { Fields } from "@/sections/fields";

export const relatedServicesFields: Fields = [
  {
    name: "mode",
    label: "Choose how",
    type: "select",
    options: [
      { value: "auto", label: "Automatically, excluding this page" },
      { value: "manual", label: "The ones I pick" },
    ],
  },
  {
    name: "serviceIds",
    label: "Services",
    type: "list",
    max: 6,
    showWhen: { field: "mode", equals: ["manual"] },
    of: [{ name: "id", label: "Service", type: "reference", to: "service" }],
  },
  {
    name: "count",
    label: "How many",
    type: "number",
    min: 2,
    max: 6,
    showWhen: { field: "mode", equals: ["auto"] },
  },
];
