import type { Fields } from "@/sections/fields";

export const cardGridFields: Fields = [
  {
    name: "source",
    label: "Where the cards come from",
    type: "select",
    options: [
      { value: "manual", label: "Typed into this section" },
      { value: "job-categories", label: "The Job categories screen" },
      { value: "for-employers", label: "The Investors and employers screen" },
      { value: "services", label: "The Services screen" },
    ],
    help: "From a screen: the first four marked “Show on the home page” (six for services). The cards typed below are used until that screen has an entry.",
  },
  {
    name: "columns",
    label: "Columns",
    type: "select",
    options: [
      { value: "2", label: "Two" },
      { value: "3", label: "Three" },
      { value: "4", label: "Four" },
    ],
  },
  {
    name: "cards",
    label: "Cards",
    type: "list",
    min: 2,
    max: 8,
    of: [
      {
        name: "icon",
        label: "Icon",
        type: "icon",
        showWhen: { variant: ["icon", "compact"] },
      },
      {
        name: "media",
        label: "Photograph",
        type: "image",
        help: "In the icon layout, give every card one and they become photograph tiles.",
        showWhen: { variant: ["icon", "image", "link-tile", "compact"] },
      },
      {
        name: "tag",
        label: "Tag",
        type: "text",
        maxLength: 24,
        // The icon and numbered layouts have no place for it (D-162).
        showWhen: { variant: ["image", "link-tile", "compact"] },
      },
      { name: "title", label: "Title", type: "text", maxLength: 60, required: true },
      { name: "text", label: "Text", type: "textarea", maxLength: 220 },
      { name: "link", label: "Link", type: "link" },
    ],
  },
  {
    name: "actions",
    label: "Buttons under the cards",
    type: "list",
    max: 2,
    of: [{ name: "link", label: "Button", type: "link" }],
  },
];
