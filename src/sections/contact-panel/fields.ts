import type { Fields } from "@/sections/fields";

export const contactPanelFields: Fields = [
  {
    name: "form",
    label: "Form",
    type: "select",
    options: [
      { value: "consultation", label: "Consultation request" },
      { value: "contact", label: "General contact" },
      { value: "job-demand-quick", label: "Quick job demand" },
      { value: "none", label: "No form, details only" },
    ],
  },
  { name: "showOffices", label: "Show the office list", type: "toggle" },
  { name: "showHours", label: "Show office hours", type: "toggle" },
  { name: "note", label: "Note", type: "textarea", maxLength: 200 },
];
