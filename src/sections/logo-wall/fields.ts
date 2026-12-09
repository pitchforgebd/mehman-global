import type { Fields } from "@/sections/fields";

export const logoWallFields: Fields = [
  {
    name: "logos",
    label: "Logos",
    type: "list",
    min: 1,
    max: 40,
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
