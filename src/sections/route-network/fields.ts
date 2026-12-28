import type { Fields } from "@/sections/fields";

export const routeNetworkFields: Fields = [
  {
    name: "origin",
    label: "Origin",
    type: "group",
    showWhen: { variant: ["list"] },
    of: [
      { name: "code", label: "Airport code", type: "text", maxLength: 3, required: true },
      { name: "city", label: "City", type: "text", maxLength: 40, required: true },
    ],
  },
  {
    name: "corridors",
    label: "Corridors",
    type: "list",
    min: 1,
    max: 12,
    of: [
      { name: "country", label: "Country", type: "text", maxLength: 60, required: true },
      {
        name: "code",
        label: "Airport code",
        type: "text",
        maxLength: 3,
        showWhen: { variant: ["list"] },
      },
      {
        name: "cities",
        label: "Cities",
        type: "list",
        max: 5,
        showWhen: { variant: ["list"] },
        of: [{ name: "name", label: "City", type: "text", maxLength: 40 }],
      },
      {
        name: "trades",
        label: "Trades",
        type: "text",
        maxLength: 120,
        showWhen: { variant: ["list"] },
      },
      {
        name: "since",
        label: "Active since",
        type: "text",
        maxLength: 8,
        showWhen: { variant: ["list"] },
      },
      {
        name: "image",
        label: "Picture (only for a country we have no flag for)",
        type: "image",
        showWhen: { variant: ["cards"] },
      },
      {
        name: "note",
        label: "Note",
        type: "text",
        maxLength: 120,
        showWhen: { variant: ["list"] },
      },
    ],
  },
];
