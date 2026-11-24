import type { Fields } from "@/sections/fields";

export const officesFields: Fields = [
  {
    name: "mode",
    label: "Which offices",
    type: "select",
    options: [
      { value: "all", label: "All offices" },
      { value: "selected", label: "Only the ones I pick" },
    ],
  },
  {
    name: "officeIds",
    label: "Offices",
    type: "list",
    max: 12,
    showWhen: { field: "mode", equals: ["selected"] },
    of: [{ name: "id", label: "Office", type: "reference", to: "office" }],
  },
];
