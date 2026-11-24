import type { Fields } from "@/sections/fields";

export const heroSliderFields: Fields = [
  {
    name: "slides",
    label: "Slides",
    type: "list",
    min: 1,
    max: 5,
    help: "The first slide carries the page heading, so put the strongest claim there.",
    of: [
      {
        name: "routeFrom",
        label: "From (airport code)",
        type: "text",
        maxLength: 3,
        required: true,
      },
      { name: "routeTo", label: "To (airport code)", type: "text", maxLength: 3, required: true },
      { name: "title", label: "Headline", type: "text", maxLength: 90, required: true },
      { name: "intro", label: "Intro", type: "textarea", maxLength: 260, required: true },
      {
        name: "image",
        label: "Background photograph",
        type: "image",
        ratio: "16/9",
        required: true,
      },
      {
        name: "ctas",
        label: "Buttons",
        type: "list",
        min: 1,
        max: 2,
        of: [{ name: "link", label: "Link", type: "link" }],
      },
      {
        name: "badges",
        label: "Badges",
        type: "list",
        max: 3,
        of: [
          { name: "label", label: "Label", type: "text", maxLength: 24 },
          { name: "value", label: "Value", type: "text", maxLength: 24 },
        ],
      },
    ],
  },
  {
    name: "autoplaySeconds",
    label: "Seconds per slide",
    type: "number",
    min: 4,
    max: 15,
    help: "Autoplay is switched off entirely for visitors who ask for reduced motion.",
  },
];
