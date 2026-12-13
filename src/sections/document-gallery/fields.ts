import type { Fields } from "@/sections/fields";
import { sourceField, WHEN_MANUAL } from "@/sections/source";

export const documentGalleryFields: Fields = [
  sourceField("Licences & certificates"),
  {
    name: "groups",
    label: "Groups",
    type: "list",
    min: 0,
    max: 8,
    showWhen: WHEN_MANUAL,
    of: [
      { name: "title", label: "Group title", type: "text", maxLength: 80, required: true },
      {
        name: "items",
        label: "Documents",
        type: "list",
        min: 1,
        max: 20,
        of: [
          { name: "title", label: "Title", type: "text", maxLength: 120, required: true },
          { name: "issuer", label: "Issued by", type: "text", maxLength: 80 },
          { name: "number", label: "Reference number", type: "text", maxLength: 40 },
          { name: "year", label: "Year", type: "text", maxLength: 8 },
          {
            name: "pages",
            label: "Pages",
            type: "list",
            min: 1,
            max: 12,
            help: "Redact personal data before uploading. Names, passport numbers and salaries must not be legible.",
            of: [
              { name: "src", label: "Scan", type: "image", required: true },
              { name: "alt", label: "Alt text", type: "text", maxLength: 200, required: true },
            ],
          },
          { name: "pdf", label: "PDF", type: "file", accept: "application/pdf" },
          { name: "note", label: "Note", type: "text", maxLength: 160 },
        ],
      },
    ],
  },
];
