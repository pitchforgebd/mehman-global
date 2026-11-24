import type { Fields } from "@/sections/fields";

export const spacerDividerFields: Fields = [
  {
    name: "size",
    label: "Size",
    type: "select",
    options: [
      { value: "small", label: "Small" },
      { value: "medium", label: "Medium" },
      { value: "large", label: "Large" },
    ],
  },
];
