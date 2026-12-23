import type { Fields } from "@/sections/fields";
import { sourceField } from "@/sections/source";

export const logoWallFields: Fields = [
  {
    ...sourceField("Clients"),
    help: "Add or change logos under Library > Clients and every page showing this section updates. Until the first client is added, the logos typed below are shown.",
  },
  {
    name: "logos",
    label: "Logos (shown until a client is added)",
    type: "list",
    min: 0,
    max: 40,
    // Shown for both, because the typed logos are the fallback until the Clients
    // screen has an entry.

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
  {
    name: "note",
    label: "Note",
    type: "text",
    maxLength: 160,
    help: "Small print under the logos. Clear it once real client logos are in, if it still talks about placeholders.",
  },
];
