import type { Fields } from "@/sections/fields";
import { sourceField, WHEN_MANUAL } from "@/sections/source";

export const logoWallFields: Fields = [
  sourceField("Clients"),
  {
    name: "logos",
    label: "Logos",
    type: "list",
    min: 0,
    max: 40,
    showWhen: WHEN_MANUAL,
    bulkUpload: { imageField: "src", labelField: "name", folder: "clients", allowSvg: true },
    of: [
      {
        name: "name",
        label: "Name",
        type: "text",
        maxLength: 60,
        required: true,
        help: "Used as the image's alt text.",
      },
      { name: "src", label: "Logo", type: "image" },
      { name: "link", label: "Link", type: "link" },
    ],
  },
  { name: "note", label: "Note", type: "text", maxLength: 160 },
];
