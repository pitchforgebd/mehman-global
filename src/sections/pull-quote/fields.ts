import type { Fields } from "@/sections/fields";

export const pullQuoteFields: Fields = [
  { name: "quote", label: "Quote", type: "textarea", maxLength: 280, required: true },
  { name: "attribution", label: "Attribution", type: "text", maxLength: 80 },
];
