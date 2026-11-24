import type { Fields } from "@/sections/fields";

export const statsFields: Fields = [
  {
    name: "items",
    label: "Figures",
    type: "list",
    min: 2,
    max: 6,
    of: [
      {
        name: "value",
        label: "Value (number)",
        type: "number",
        required: true,
        help: "The number the count-up animates to.",
      },
      {
        name: "display",
        label: "Shown as",
        type: "text",
        maxLength: 16,
        required: true,
        help: "e.g. 12,400 or 18+",
      },
      { name: "label", label: "Label", type: "text", maxLength: 40, required: true },
      { name: "note", label: "Note", type: "text", maxLength: 60 },
      {
        name: "unconfirmed",
        label: "Mark as unconfirmed",
        type: "toggle",
        help: "Shows a 'to confirm' pill until the figure is verified.",
      },
    ],
  },
  {
    name: "credentials",
    label: "Credentials",
    type: "list",
    max: 3,
    of: [
      { name: "label", label: "Label", type: "text", maxLength: 24 },
      { name: "value", label: "Value", type: "text", maxLength: 32 },
    ],
  },
  { name: "footnote", label: "Footnote", type: "text", maxLength: 140 },
];
