import { extendTailwindMerge } from "tailwind-merge";

/**
 * Class joining with Tailwind conflict resolution.
 *
 * The custom type scale has to be declared. Out of the box, tailwind-merge sees
 * `text-label` or `text-body-lg` beside `text-ink-3` and cannot tell a size
 * from a colour, so it treats them as one group and silently deletes one. That
 * stripped `text-label` from 20 section eyebrows and removed `text-body-lg`
 * from the build entirely — every section subtitle was rendering at the wrong
 * size. Registering them in `font-size` makes them conflict with each other and
 * with `text-sm` and friends, but never with a colour.
 */
const merge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        "text-display-xl",
        "text-display-lg",
        "text-h2",
        "text-h3",
        "text-body-lg",
        "text-body",
        "text-label",
        "text-code",
      ],
    },
  },
});

type ClassValue = string | number | null | undefined | false | ClassValue[];

function flatten(input: ClassValue, out: string[]): void {
  if (!input && input !== 0) return;
  if (Array.isArray(input)) {
    for (const item of input) flatten(item, out);
    return;
  }
  out.push(String(input));
}

/**
 * Join class names and let later Tailwind utilities win over earlier ones.
 *
 * This is what makes a `className` prop on a component actually override the
 * component's own utilities instead of fighting them on specificity.
 */
export function cx(...inputs: ClassValue[]): string {
  const parts: string[] = [];
  for (const input of inputs) flatten(input, parts);
  return merge(parts.join(" "));
}
