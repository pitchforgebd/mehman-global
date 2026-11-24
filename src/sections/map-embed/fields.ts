import type { Fields } from "@/sections/fields";

export const mapEmbedFields: Fields = [
  { name: "officeId", label: "Office", type: "reference", to: "office", required: true },
  { name: "height", label: "Height (px)", type: "number", min: 240, max: 640 },
];
