import type { Fields } from "@/sections/fields";

export const leaderMessageFields: Fields = [
  { name: "media", label: "Photograph", type: "image", ratio: "3/4", required: true },
  { name: "name", label: "Name", type: "text", maxLength: 60, required: true },
  { name: "title", label: "Title", type: "text", maxLength: 60, required: true },
  { name: "message", label: "Message", type: "richtext", required: true },
  { name: "signoff", label: "Sign-off", type: "text", maxLength: 80 },
];
