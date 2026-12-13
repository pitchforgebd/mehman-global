import { z } from "zod";

import type { Field, FieldCondition } from "@/sections/fields";

/**
 * Where a gallery-style section gets its items.
 *
 * `manual` is the original behaviour: the items are typed into the section.
 * `dashboard` reads the list kept on the matching admin screen (Gallery,
 * Videos, Clients, Company documents), so adding an item there updates every
 * page that shows it with no page edit. Defaults to `manual`, so every section
 * already saved keeps rendering exactly what it did.
 */
export const sourceSchema = z.enum(["manual", "dashboard"]).default("manual");

export type Source = z.infer<typeof sourceSchema>;

export function sourceField(screen: string): Field {
  return {
    name: "source",
    label: "Where the items come from",
    type: "select",
    options: [
      { value: "dashboard", label: `The ${screen} screen (updates automatically)` },
      { value: "manual", label: "Typed into this section" },
    ],
    help: `Choose the ${screen} screen to manage these from the sidebar instead of editing the page.`,
  };
}

/** Shown only while the items are typed into the section. */
export const WHEN_MANUAL: FieldCondition = { field: "source", equals: ["manual"] };
export const WHEN_DASHBOARD: FieldCondition = { field: "source", equals: ["dashboard"] };
