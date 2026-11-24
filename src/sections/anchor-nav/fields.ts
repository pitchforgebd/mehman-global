import type { Fields } from "@/sections/fields";

export const anchorNavFields: Fields = [
  {
    name: "links",
    label: "Jump links",
    type: "list",
    min: 2,
    max: 8,
    help: "Each one must match the anchor of a section on this page.",
    of: [
      { name: "label", label: "Label", type: "text", maxLength: 60, required: true },
      { name: "anchor", label: "Anchor", type: "text", maxLength: 60, required: true },
    ],
  },
];
