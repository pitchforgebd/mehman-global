import { twMerge } from "tailwind-merge";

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
 * twMerge is what makes a `className` prop on a component actually override the
 * component's own utilities instead of fighting them on specificity.
 */
export function cx(...inputs: ClassValue[]): string {
  const parts: string[] = [];
  for (const input of inputs) flatten(input, parts);
  return twMerge(parts.join(" "));
}
