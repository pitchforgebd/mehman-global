import type { Fields } from "@/sections/fields";

export const pageHeroFields: Fields = [
  { name: "eyebrow", label: "Eyebrow", type: "text", maxLength: 60 },
  { name: "title", label: "Title", type: "text", maxLength: 120, required: true },
  { name: "intro", label: "Intro", type: "textarea", maxLength: 320 },
  {
    name: "media",
    label: "Photograph",
    type: "image",
    // Shown for the text-only layout too: adding a photograph there turns it
    // into the picture layout (see render.tsx), rather than the field being
    // hidden and the picture going into the faint background slot instead.
    showWhen: { variant: ["default", "with-image"] },
  },
  {
    name: "ctas",
    label: "Buttons",
    type: "list",
    max: 2,
    of: [{ name: "link", label: "Link", type: "link" }],
  },
  {
    name: "badges",
    label: "Badges",
    type: "list",
    max: 4,
    of: [
      { name: "label", label: "Label", type: "text", maxLength: 24 },
      { name: "value", label: "Value", type: "text", maxLength: 32 },
    ],
  },
  {
    name: "route",
    label: "Route code",
    type: "group",
    of: [
      { name: "from", label: "From", type: "text", maxLength: 3 },
      { name: "to", label: "To", type: "text", maxLength: 3 },
    ],
  },
  { name: "showBreadcrumb", label: "Show breadcrumb", type: "toggle" },
];
