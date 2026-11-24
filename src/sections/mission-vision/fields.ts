import type { Fields } from "@/sections/fields";

export const missionVisionFields: Fields = [
  {
    name: "mission",
    label: "Mission",
    type: "group",
    of: [
      { name: "title", label: "Title", type: "text", maxLength: 60, required: true },
      { name: "body", label: "Body", type: "textarea", maxLength: 600, required: true },
    ],
  },
  {
    name: "vision",
    label: "Vision",
    type: "group",
    of: [
      { name: "title", label: "Title", type: "text", maxLength: 60, required: true },
      { name: "body", label: "Body", type: "textarea", maxLength: 600, required: true },
    ],
  },
  {
    name: "values",
    label: "Values",
    type: "list",
    max: 6,
    of: [
      { name: "icon", label: "Icon", type: "icon" },
      { name: "title", label: "Title", type: "text", maxLength: 48, required: true },
      { name: "text", label: "Text", type: "text", maxLength: 180 },
    ],
  },
];
