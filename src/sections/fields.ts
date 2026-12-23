/**
 * Editor field descriptors — docs/04 section 4.
 *
 * Each section type ships a `fields.ts` describing how its `data` is edited.
 * Phase 7's `SectionEditor` renders any section from these descriptors, so
 * there is no hand-written editor per section — add a section type, get an
 * editor. Nothing renders them yet; they are written beside the schema because
 * that is the only way the two stay in step, and `tests/unit/sections.test.ts`
 * fails when a descriptor names a key the schema does not have.
 */
export type FieldCondition =
  /** Shown only for these variants. */
  | { variant: string[] }
  /** Shown when a sibling field has one of these values. */
  | { field: string; equals: (string | number | boolean)[] };

type Base = {
  /** Key in the section's `data` object. */
  name: string;
  label: string;
  help?: string;
  required?: boolean;
  showWhen?: FieldCondition;
};

export type Field =
  | (Base & { type: "text"; placeholder?: string; maxLength?: number })
  | (Base & { type: "textarea"; placeholder?: string; maxLength?: number; rows?: number })
  | (Base & { type: "richtext" })
  | (Base & { type: "number"; min?: number; max?: number; step?: number })
  | (Base & { type: "select"; options: { value: string; label: string }[] })
  /** `defaultOn`: a row added to a list starts switched on. */
  | (Base & { type: "toggle"; defaultOn?: boolean })
  /** Media picker. Alt text is required by the picker itself (docs/11). */
  | (Base & { type: "image"; ratio?: string })
  | (Base & { type: "file"; accept?: string })
  | (Base & { type: "icon" })
  | (Base & { type: "link" })
  /** Paste a YouTube URL, store the id. */
  | (Base & { type: "youtube" })
  | (Base & { type: "reference"; to: "page" | "post" | "office" | "service" | "category" })
  /** Tick albums from the Gallery screen; stores their slugs. None ticked = every album. */
  | (Base & { type: "albums" })
  /** Repeatable group: drag to reorder, duplicate, collapse. `bulkUpload` adds a
      drop-many-files control that appends one row per file: `imageField` takes
      the stored image, `labelField` the file's name (alt text / logo name). */
  | (Base & {
      type: "list";
      min?: number;
      max?: number;
      of: Field[];
      bulkUpload?: { imageField: string; labelField: string; folder: string; allowSvg?: boolean };
    })
  | (Base & { type: "group"; of: Field[] });

export type Fields = Field[];

/** Every `name` a descriptor set declares, including nested lists and groups. */
export function fieldNames(fields: Fields): string[] {
  return fields.flatMap((field) =>
    field.type === "list" || field.type === "group"
      ? [field.name, ...fieldNames(field.of).map((child) => `${field.name}[].${child}`)]
      : [field.name],
  );
}
