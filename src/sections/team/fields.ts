import type { Fields } from "@/sections/fields";

export const teamFields: Fields = [
  {
    name: "showAllLink",
    label: "Show the “View all team” button",
    type: "toggle",
    defaultOn: true,
    help: "The people, the heading and their order are kept under Company > Team. The section is left out while no one is added.",
  },
];
