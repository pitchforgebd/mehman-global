import type { Fields } from "@/sections/fields";

export const blogFeedFields: Fields = [
  { name: "count", label: "How many posts", type: "number", min: 3, max: 6 },
  {
    name: "categoryId",
    label: "Category",
    type: "reference",
    to: "category",
    help: "Leave empty for the latest posts from anywhere.",
  },
];
