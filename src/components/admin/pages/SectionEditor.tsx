"use client";

import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Controller,
  useController,
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type UseFormGetValues,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import {
  listAlbumsForPicker,
  searchCategoriesForLink,
  searchPagesForLink,
  searchPostsForLink,
  searchServicesForLink,
  type AlbumOption,
  type ServiceOption,
} from "@/actions/link-search";
import { LinkValuePicker } from "@/components/admin/LinkValuePicker";
import { SortableList } from "@/components/admin/SortableList";
import { acceptFor, nameFromFile, uploadMediaFile } from "@/components/admin/media/uploadMediaFile";
import { RichTextField } from "@/components/admin/pages/RichTextField";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Icon } from "@/icons/Icon";
import { iconNames } from "@/icons/registry";
import { cx } from "@/lib/cx";
import { thumbSrc } from "@/lib/media-url";
import { extractYouTubeId } from "@/lib/youtube";
import type { Result } from "@/lib/result";
import type { LinkValue } from "@/sections/link";
import { sectionSchema, type Section, type SectionType } from "@/sections/section";
import { SECTION_SPACINGS } from "@/sections/types";
import type { CategoryOption } from "@/server/repositories/link-search";
import type { StoredMedia } from "@/server/services/media";
import type { PageOption } from "@/server/repositories/pages";
import type { PostOption } from "@/server/repositories/link-search";
import type { SectionDefinition } from "@/sections/registry";
import type { Field as FieldDescriptor, FieldCondition, Fields } from "@/sections/fields";

/**
 * The generic, descriptor-driven section form — docs/04 section 4.
 *
 * One component renders every one of the 27 section types from its own
 * `fields.ts` plus its own zod schema (the exact member `parseSections` and
 * `getPageDetail` already use for that type), so a new section type gets an
 * editor the day its descriptor is written, never by hand.
 *
 * `react-hook-form` holds the whole `Section` object — envelope, variant,
 * `data`, all of it — validated by that member schema via `zodResolver`. The
 * form's value type is deliberately the loose `FormValues` below rather than
 * `Section` itself: `Section` is a 27-way discriminated union whose `data`
 * shape differs by member, and a form engine that walks arbitrary
 * `fields.ts` paths (`data.cards.3.media.alt`, `data.mission.body`, …) has no
 * single concrete TypeScript type to bind those paths to. The real type
 * safety here is the zod schema — both this form's resolver and
 * `saveSectionsAction`'s server-side `parseSections` run the *same* one, so
 * whatever shape this engine lets the editor build is exactly what the
 * public reader already knows how to render.
 */
type FormValues = Record<string, unknown>;

/** The exact per-type schema `parseSections` uses — envelope, variant, data. */
function memberSchemaFor(type: SectionType): z.ZodType<FormValues, FormValues> {
  const member = sectionSchema.options.find((option) => option.shape.type.value === type);
  if (!member) throw new Error(`No schema for section type "${type}"`);
  return member as z.ZodType<FormValues, FormValues>;
}

type FormEngine = {
  control: Control<FormValues>;
  getValues: UseFormGetValues<FormValues>;
  /** `MediaPicker`'s own gate, threaded through context rather than as a prop
      on every intermediate field: `MediaField` sits several `FieldRenderer`/
      `ListField` layers below `SectionEditor`, and this is the one field type
      among dozens that needs it. Checked server-side once, in the page's own
      `page.server.tsx`, the same way `BrandingSettingsForm` already does. */
  canUpload: boolean;
  /** `media:upload_svg` — only the logo wall's uploader offers SVG. */
  canUploadSvg: boolean;
};
const FormEngineContext = createContext<FormEngine | null>(null);

function useFormEngine(): FormEngine {
  const engine = useContext(FormEngineContext);
  if (!engine) throw new Error("SectionEditor's fields must render inside its own form");
  return engine;
}

/**
 * `useFieldArray` needs its `name` to provably point at an array in its
 * `TFieldValues` generic, which `FormValues`'s `Record<string, unknown>`
 * cannot prove for an arbitrary dynamic path (`unknown` is not an array to
 * the type checker, even though every `list` field's path is one at
 * runtime). This is the one place that gap is bridged — a locally-scoped
 * reinterpretation of the same `control`, not `any`, and not reused anywhere
 * else: every other read or write in this file goes through `FormValues`.
 */
function arrayControlFor(control: Control<FormValues>): Control<Record<string, unknown[]>> {
  return control as unknown as Control<Record<string, unknown[]>>;
}

export function SectionEditor({
  section,
  definition,
  onChange,
  canUpload,
  canUploadSvg = false,
}: {
  section: Section;
  definition: SectionDefinition;
  onChange: (next: Section) => void;
  canUploadSvg?: boolean;
  /** Gallery, hero, card and document-gallery images all go through the one
      `MediaField` below; this is its only caller-supplied input. */
  canUpload: boolean;
}) {
  const schema = useMemo(() => memberSchemaFor(section.type), [section.type]);
  const { control, subscribe, getValues } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: section as unknown as FormValues,
    mode: "onChange",
  });

  // Every change reaches `ContentTab` immediately — it is `ContentTab` that
  // debounces the network call, not local state, so nothing typed in the 3
  // seconds before a save is ever at risk of being lost to a stale snapshot.
  useEffect(() => {
    // `subscribe`, not `watch(callback)`: same stream of changes, but it is not
    // a function React Compiler refuses to memoise around.
    return subscribe({
      formState: { values: true },
      callback: ({ values }) => onChange(values as unknown as Section),
    });
  }, [subscribe, onChange]);

  const variant =
    (useWatch({ control, name: "variant" }) as string | undefined) ?? definition.variants[0];

  return (
    <FormEngineContext.Provider value={{ control, getValues, canUpload, canUploadSvg }}>
      <div className="flex flex-col gap-6">
        <EnvelopeFields variants={definition.variants} showHeading={definition.heading !== false} />
        <div className="flex flex-col gap-6">
          {definition.fields.map((field) => (
            <FieldRenderer
              key={field.name}
              descriptor={field}
              path={`data.${field.name}`}
              parentPath="data"
              variant={variant}
            />
          ))}
        </div>
      </div>
    </FormEngineContext.Provider>
  );
}

/* ── the envelope every section carries (docs/04 section 2) ──────────────── */

function spacingLabel(spacing: string): string {
  switch (spacing) {
    case "spacious":
      return "Spacious";
    case "compact":
      return "Compact";
    case "none-top":
      return "No space above";
    case "none-bottom":
      return "No space below";
    case "none":
      return "No space either side";
    default:
      return "Default";
  }
}

function EnvelopeFields({
  variants,
  showHeading,
}: {
  variants: readonly string[];
  showHeading: boolean;
}) {
  const { control } = useFormEngine();
  const baseId = useId();

  return (
    <div className="flex flex-col gap-4 rounded-md border border-rule bg-paper-2 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {variants.length > 1 ? (
          <Controller
            control={control}
            name="variant"
            render={({ field: rhf }) => (
              <Field id={`${baseId}-variant`} label="Layout">
                {(props) => (
                  <Select
                    {...props}
                    value={asString(rhf.value)}
                    onChange={(e) => rhf.onChange(e.target.value)}
                  >
                    {variants.map((option) => (
                      <option key={option} value={option}>
                        {variantLabel(option)}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            )}
          />
        ) : null}

        <Controller
          control={control}
          name="theme"
          render={({ field: rhf }) => (
            <Field id={`${baseId}-theme`} label="Theme">
              {(props) => (
                <Select
                  {...props}
                  value={asString(rhf.value) || "default"}
                  onChange={(e) => rhf.onChange(e.target.value)}
                >
                  <option value="default">Default</option>
                  <option value="muted">Muted</option>
                  <option value="inverse">Inverse</option>
                </Select>
              )}
            </Field>
          )}
        />

        <Controller
          control={control}
          name="spacing"
          render={({ field: rhf }) => (
            <Field id={`${baseId}-spacing`} label="Spacing">
              {(props) => (
                <Select
                  {...props}
                  value={asString(rhf.value) || "default"}
                  onChange={(e) => rhf.onChange(e.target.value)}
                >
                  {SECTION_SPACINGS.map((option) => (
                    <option key={option} value={option}>
                      {spacingLabel(option)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
        />

        <Controller
          control={control}
          name="anchor"
          render={({ field: rhf }) => (
            <Field
              id={`${baseId}-anchor`}
              label="Anchor"
              help="For a 'Jump links' section elsewhere on this page to point at. No '#'."
            >
              {(props) => (
                <Input
                  {...props}
                  value={asString(rhf.value)}
                  onChange={(e) => rhf.onChange(e.target.value || undefined)}
                />
              )}
            </Field>
          )}
        />
      </div>

      {showHeading ? (
        <fieldset className="flex flex-col gap-4 rounded-md border border-rule p-4">
          <legend className="px-1 text-sm font-medium text-ink">Heading</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={control}
              name="heading.eyebrow"
              render={({ field: rhf }) => (
                <Field id={`${baseId}-eyebrow`} label="Eyebrow">
                  {(props) => (
                    <Input
                      {...props}
                      value={asString(rhf.value)}
                      maxLength={60}
                      onChange={(e) => rhf.onChange(e.target.value)}
                    />
                  )}
                </Field>
              )}
            />
            <Controller
              control={control}
              name="heading.align"
              render={({ field: rhf }) => (
                <Field id={`${baseId}-align`} label="Alignment">
                  {(props) => (
                    <Select
                      {...props}
                      value={asString(rhf.value) || "start"}
                      onChange={(e) => rhf.onChange(e.target.value)}
                    >
                      <option value="start">Start</option>
                      <option value="center">Center</option>
                    </Select>
                  )}
                </Field>
              )}
            />
          </div>
          <Controller
            control={control}
            name="heading.title"
            render={({ field: rhf }) => (
              <Field id={`${baseId}-heading-title`} label="Title">
                {(props) => (
                  <Input
                    {...props}
                    value={asString(rhf.value)}
                    maxLength={160}
                    onChange={(e) => rhf.onChange(e.target.value)}
                  />
                )}
              </Field>
            )}
          />
          <Controller
            control={control}
            name="heading.subtitle"
            render={({ field: rhf }) => (
              <Field id={`${baseId}-subtitle`} label="Subtitle">
                {(props) => (
                  <Textarea
                    {...props}
                    rows={2}
                    value={asString(rhf.value)}
                    maxLength={320}
                    onChange={(e) => rhf.onChange(e.target.value)}
                  />
                )}
              </Field>
            )}
          />
        </fieldset>
      ) : null}

      <Controller
        control={control}
        name="backgroundImage"
        render={({ field: rhf }) => (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-ink">Background photograph</p>
            <p className="text-sm text-ink-3">
              Shown as a faint texture behind the whole section. For a visible picture, use the
              section&apos;s own photograph field.
            </p>
            <MediaField
              kind="image"
              value={rhf.value}
              onChange={rhf.onChange}
              emptyShape="string"
            />
          </div>
        )}
      />
    </div>
  );
}

/** "image-right" → "Image right" — the only massaging a variant slug needs. */
function variantLabel(variant: string): string {
  const spaced = variant.replace(/-/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/* ── the showWhen condition (docs/04 section 4's `FieldCondition`) ───────── */

function useShowWhen(
  control: Control<FormValues>,
  parentPath: string,
  condition: FieldCondition | undefined,
  variant: string,
): boolean {
  const siblingPath =
    condition && "field" in condition ? `${parentPath}.${condition.field}` : parentPath;
  // Always called, so the hook order never depends on which branch of
  // `condition` is present. The value is simply ignored when it is not a
  // sibling-field condition.
  const siblingValue = useWatch({ control, name: siblingPath });

  if (!condition) return true;
  if ("variant" in condition) return condition.variant.includes(variant);
  return condition.equals.includes(siblingValue as string | number | boolean);
}

/* ── small value helpers ──────────────────────────────────────────────────  */

function asString(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asLinkValue(value: unknown): LinkValue {
  if (isRecord(value) && typeof value["kind"] === "string") return value as LinkValue;
  return { kind: "url", href: "", newTab: false, label: "", style: "primary" };
}

const EMPTY_RICH_DOC = { type: "doc", content: [{ type: "paragraph" }] };

/** A fresh value for one field descriptor, used when a list grows a row. */
function blankLeaf(descriptor: FieldDescriptor): unknown {
  switch (descriptor.type) {
    case "toggle":
      return descriptor.defaultOn === true;
    case "number":
      return undefined;
    case "select":
      return descriptor.options[0]?.value ?? "";
    case "link":
      return { kind: "url", href: "", newTab: false, label: "", style: "primary" };
    case "richtext":
      return EMPTY_RICH_DOC;
    case "list":
    case "albums":
      return [];
    case "group":
      return blankValueFor(descriptor.of);
    default:
      return "";
  }
}

function blankValueFor(fields: Fields): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of fields) out[field.name] = blankLeaf(field);
  return out;
}

/** Reorders a `useFieldArray` array to match `order`, by id. */
function reorderByIds(
  order: string[],
  move: (from: number, to: number) => void,
  currentIds: string[],
): void {
  const ids = [...currentIds];
  for (let index = 0; index < order.length; index += 1) {
    if (ids[index] === order[index]) continue;
    const from = ids.indexOf(order[index]!);
    if (from === -1) continue;
    move(from, index);
    ids.splice(index, 0, ids.splice(from, 1)[0]!);
  }
}

/* ── the recursive renderer ───────────────────────────────────────────────  */

function FieldRenderer({
  descriptor,
  path,
  parentPath,
  variant,
}: {
  descriptor: FieldDescriptor;
  path: string;
  parentPath: string;
  variant: string;
}) {
  const { control } = useFormEngine();
  const visible = useShowWhen(control, parentPath, descriptor.showWhen, variant);
  if (!visible) return null;

  if (descriptor.type === "group") {
    return (
      <fieldset className="flex flex-col gap-4 rounded-md border border-rule p-4">
        <legend className="px-1 text-sm font-medium text-ink">{descriptor.label}</legend>
        {descriptor.help ? <p className="text-sm text-ink-3">{descriptor.help}</p> : null}
        <div className="flex flex-col gap-4">
          {descriptor.of.map((sub) => (
            <FieldRenderer
              key={sub.name}
              descriptor={sub}
              path={`${path}.${sub.name}`}
              parentPath={path}
              variant={variant}
            />
          ))}
        </div>
      </fieldset>
    );
  }

  if (descriptor.type === "list") {
    return <ListField descriptor={descriptor} path={path} variant={variant} />;
  }

  if (descriptor.type === "albums") {
    return <AlbumsField descriptor={descriptor} path={path} parentPath={parentPath} />;
  }

  return <LeafField descriptor={descriptor} path={path} />;
}

/**
 * The image gallery's album picker (D-161): one checkbox per album on the
 * Gallery screen, storing slugs. It also owns the older free-text `album`
 * beside it, which editors filled with a title as often as a slug: that value
 * pre-ticks whichever album it names, and the first change moves the choice
 * into `albums` and clears `album`, so one field decides from then on.
 */
function AlbumsField({
  descriptor,
  path,
  parentPath,
}: {
  descriptor: FieldDescriptor;
  path: string;
  parentPath: string;
}) {
  const { control } = useFormEngine();
  const { field } = useController({ control, name: path });
  const { field: legacy } = useController({ control, name: `${parentPath}.album` });
  const [options, setOptions] = useState<AlbumOption[] | null>(null);
  const [failed, setFailed] = useState(false);
  const groupId = useId();

  useEffect(() => {
    let active = true;
    void listAlbumsForPicker({}).then(
      (result) => {
        if (!active) return;
        if (result.ok) setOptions(result.data);
        else setFailed(true);
      },
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, []);

  const stored = Array.isArray(field.value)
    ? field.value.filter((slug): slug is string => typeof slug === "string")
    : [];
  const legacyValue: unknown = legacy.value;
  const legacyName = typeof legacyValue === "string" ? legacyValue.trim().toLowerCase() : "";
  const ticked = (album: AlbumOption) =>
    stored.length > 0
      ? stored.includes(album.slug)
      : legacyName !== "" &&
        (album.slug.toLowerCase() === legacyName ||
          album.title.trim().toLowerCase() === legacyName);

  function toggle(album: AlbumOption, on: boolean) {
    const current = (options ?? []).filter(ticked).map((option) => option.slug);
    const next = on
      ? [...new Set([...current, album.slug])]
      : current.filter((s) => s !== album.slug);
    field.onChange(next);
    if (legacyValue !== undefined) legacy.onChange(undefined);
  }

  const chosen = options?.filter(ticked).length ?? 0;

  return (
    <fieldset
      className="flex flex-col gap-3 rounded-md border border-rule p-4"
      aria-describedby={`${groupId}-help`}
    >
      <legend className="px-1 text-sm font-medium text-ink">{descriptor.label}</legend>
      <p id={`${groupId}-help`} className="text-sm text-ink-3">
        {descriptor.help}
      </p>
      {failed ? (
        <p className="text-sm text-danger">
          The albums could not be loaded. Reload the page to try again.
        </p>
      ) : options === null ? (
        <p className="text-sm text-ink-3">Loading albums…</p>
      ) : options.length === 0 ? (
        <p className="text-sm text-ink-2">
          No albums yet. Make one under Library → Gallery; this section shows it as soon as it has a
          visible photograph.
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {options.map((album) => {
              const note = !album.isVisible
                ? "hidden, not shown on the site"
                : album.imageCount === 0
                  ? "no photographs yet"
                  : `${album.imageCount} photograph${album.imageCount === 1 ? "" : "s"}`;
              return (
                <li key={album.slug}>
                  <Checkbox
                    id={`${groupId}-${album.slug}`}
                    label={
                      <>
                        {album.title} <span className="text-ink-3">({note})</span>
                      </>
                    }
                    checked={ticked(album)}
                    onChange={(e) => toggle(album, e.target.checked)}
                  />
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-ink-2" aria-live="polite">
            {chosen === 0
              ? "Showing every album."
              : `Showing ${chosen} of ${options.length} albums.`}
          </p>
        </>
      )}
    </fieldset>
  );
}

/**
 * Dispatches a `list` field to one of two unrelated implementations.
 *
 * `fields.ts`'s convention (confirmed against every one of the 27 types'
 * schemas) is: a single-field `of` means the array holds that one field's
 * bare value directly (`bullets: string[]`, `officeIds: string[]`, …), and a
 * multi-field `of` means it holds objects keyed by each field's `name`
 * (`cards: { title, text, … }[]`). The two need different plumbing —
 * `useFieldArray` spreads each row to add its tracking id, which corrupts a
 * primitive (`{...'abc'}` is `{0:'a',1:'b',2:'c'}`, not `'abc'`), so a
 * primitive list manages its own array through a single `Controller`
 * instead.
 */
function ListField({
  descriptor,
  path,
  variant,
}: {
  descriptor: FieldDescriptor & { type: "list" };
  path: string;
  variant: string;
}) {
  return descriptor.of.length === 1 ? (
    <PrimitiveListField descriptor={descriptor} path={path} />
  ) : (
    <ObjectListField descriptor={descriptor} path={path} variant={variant} />
  );
}

let rowKeySeed = 0;
/** A React/`SortableList` key for one row — never written to the form. */
function newRowKey(): string {
  rowKeySeed += 1;
  return `row-${rowKeySeed}`;
}

function PrimitiveListField({
  descriptor,
  path,
}: {
  descriptor: FieldDescriptor & { type: "list" };
  path: string;
}) {
  const { control } = useFormEngine();
  return (
    <Controller
      control={control}
      name={path}
      render={({ field: rhf }) => (
        <PrimitiveListBody
          descriptor={descriptor}
          value={Array.isArray(rhf.value) ? rhf.value : []}
          onChange={rhf.onChange}
        />
      )}
    />
  );
}

function PrimitiveListBody({
  descriptor,
  value,
  onChange,
}: {
  descriptor: FieldDescriptor & { type: "list" };
  value: unknown[];
  onChange: (next: unknown[]) => void;
}) {
  const singleField = descriptor.of[0]!;
  const [keys, setKeys] = useState<string[]>(() => value.map(() => newRowKey()));

  // "Adjusting state during render" (React's own sanctioned pattern for
  // exactly this: https://react.dev/reference/react/useState — storing
  // information from previous renders), not a ref, for the one case none of
  // this component's own handlers below causes: `value` arriving with a
  // different length from outside, which only an external form reset could
  // do. Every handler below keeps `keys` and `value` the same length on
  // purpose, so this never fires in the ordinary add/remove/reorder path.
  if (keys.length !== value.length) {
    setKeys(value.map((_, index) => keys[index] ?? newRowKey()));
  }

  const atMax = descriptor.max !== undefined && value.length >= descriptor.max;
  const atMin = descriptor.min !== undefined && value.length <= descriptor.min;

  function addRow() {
    if (atMax) return;
    setKeys((current) => [...current, newRowKey()]);
    onChange([...value, blankLeaf(singleField)]);
  }

  function removeRow(index: number) {
    if (atMin) return;
    setKeys((current) => current.filter((_, i) => i !== index));
    onChange(value.filter((_, i) => i !== index));
  }

  function duplicateRow(index: number) {
    if (atMax) return;
    setKeys((current) => {
      const next = [...current];
      next.splice(index + 1, 0, newRowKey());
      return next;
    });
    const nextValue = [...value];
    nextValue.splice(index + 1, 0, structuredClone(value[index]));
    onChange(nextValue);
  }

  function updateRow(index: number, next: unknown) {
    const nextValue = [...value];
    nextValue[index] = next;
    onChange(nextValue);
  }

  function handleReorder(newIds: string[]) {
    const order = newIds.map((id) => keys.indexOf(id));
    setKeys(newIds);
    onChange(order.map((index) => value[index]));
  }

  const rows = value.map((item, index) => ({ id: keys[index]!, item, index }));

  return (
    <div className="flex flex-col gap-3 rounded-md border border-rule p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink">
            {descriptor.label}
            {descriptor.required ? <span className="text-danger"> *</span> : null}
          </p>
          {descriptor.help ? <p className="text-sm text-ink-3">{descriptor.help}</p> : null}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon="plus"
          disabled={atMax}
          onClick={addRow}
        >
          Add
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-ink-3">Nothing here yet.</p>
      ) : (
        <SortableList
          items={rows}
          label={descriptor.label}
          onReorder={handleReorder}
          renderItem={(row) => (
            <RowChrome
              index={row.index}
              onDuplicate={() => duplicateRow(row.index)}
              onRemove={() => removeRow(row.index)}
              removeDisabled={atMin}
              duplicateDisabled={atMax}
            >
              <PrimitiveRow
                descriptor={singleField}
                value={row.item}
                onChange={(next) => updateRow(row.index, next)}
              />
            </RowChrome>
          )}
        />
      )}
    </div>
  );
}

function PrimitiveRow({
  descriptor,
  value,
  onChange,
}: {
  descriptor: FieldDescriptor;
  value: unknown;
  onChange: (next: unknown) => void;
}) {
  const fieldId = useId();
  return <LeafInput descriptor={descriptor} id={fieldId} value={value} onChange={onChange} />;
}

function ObjectListField({
  descriptor,
  path,
  variant,
}: {
  descriptor: FieldDescriptor & { type: "list" };
  path: string;
  variant: string;
}) {
  const { control, getValues, canUpload, canUploadSvg } = useFormEngine();
  const {
    fields: rows,
    append,
    remove,
    insert,
    move,
  } = useFieldArray({
    control: arrayControlFor(control),
    name: path,
  });

  const atMax = descriptor.max !== undefined && rows.length >= descriptor.max;
  const atMin = descriptor.min !== undefined && rows.length <= descriptor.min;

  function addRow() {
    if (atMax) return;
    append(blankValueFor(descriptor.of));
  }

  const bulk = descriptor.bulkUpload;
  const remaining = descriptor.max === undefined ? Infinity : descriptor.max - rows.length;

  /** One stored file becomes one new row: the image goes in the descriptor's
      image field, its name (or the file's own, tidied) in the label field. */
  function appendStored(stored: StoredMedia, file: File) {
    if (!bulk) return;
    append({
      ...blankValueFor(descriptor.of),
      [bulk.imageField]: stored.src,
      [bulk.labelField]: stored.alt || nameFromFile(file.name),
    });
  }

  function duplicateRow(index: number) {
    if (atMax) return;
    const current = getValues(`${path}.${index}`);
    insert(index + 1, structuredClone(current));
  }

  function handleReorder(newIds: string[]) {
    reorderByIds(
      newIds,
      move,
      rows.map((row) => row.id),
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border border-rule p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink">
            {descriptor.label}
            {descriptor.required ? <span className="text-danger"> *</span> : null}
          </p>
          {descriptor.help ? <p className="text-sm text-ink-3">{descriptor.help}</p> : null}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon="plus"
          disabled={atMax}
          onClick={addRow}
        >
          Add
        </Button>
      </div>

      {bulk && canUpload ? (
        <BulkImageUpload
          folder={bulk.folder}
          allowSvg={Boolean(bulk.allowSvg) && canUploadSvg}
          remaining={remaining}
          onStored={appendStored}
        />
      ) : null}

      {rows.length === 0 ? (
        <p className="text-sm text-ink-3">Nothing here yet.</p>
      ) : (
        <SortableList
          items={rows}
          label={descriptor.label}
          onReorder={handleReorder}
          renderItem={(row) => {
            const index = rows.findIndex((candidate) => candidate.id === row.id);
            const itemPath = `${path}.${index}`;

            return (
              <RowChrome
                index={index}
                onDuplicate={() => duplicateRow(index)}
                onRemove={() => remove(index)}
                removeDisabled={atMin}
                duplicateDisabled={atMax}
              >
                <div className="flex flex-col gap-4">
                  {descriptor.of.map((sub) => (
                    <FieldRenderer
                      key={sub.name}
                      descriptor={sub}
                      path={`${itemPath}.${sub.name}`}
                      parentPath={itemPath}
                      variant={variant}
                    />
                  ))}
                </div>
              </RowChrome>
            );
          }}
        />
      )}
    </div>
  );
}

/**
 * Drop several images at once into a list of image rows — the gallery and the
 * client-logo wall. Files go up one after another (each is resized in this
 * browser first), and every one that is stored becomes a row straight away, so
 * a failure on the fifth file leaves the first four in place.
 */
function BulkImageUpload({
  folder,
  allowSvg,
  remaining,
  onStored,
}: {
  folder: string;
  allowSvg: boolean;
  remaining: number;
  onStored: (stored: StoredMedia, file: File) => void;
}) {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const full = remaining <= 0;

  async function run(picked: File[]): Promise<void> {
    if (picked.length === 0 || progress !== null) return;
    const files = picked.slice(0, Math.max(remaining, 0));
    const notes: string[] = [];
    if (files.length < picked.length) {
      notes.push(`The list is full, so ${picked.length - files.length} file(s) were not added.`);
    }
    for (const [index, file] of files.entries()) {
      setProgress({ done: index, total: files.length });
      const result = await uploadMediaFile(file, { kind: "image", folder, allowSvg });
      if (result.ok) onStored(result.data, file);
      else notes.push(`${file.name}: ${result.error}`);
    }
    setProgress(null);
    setProblems(notes);
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!full) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!full) void run([...event.dataTransfer.files]);
        }}
        className={cx(
          "flex flex-wrap items-center gap-3 rounded-sm border border-dashed px-4 py-4",
          "transition-colors duration-(--dur-fast)",
          dragging ? "border-brand bg-brand/5" : "border-ink/25",
        )}
      >
        <Icon name="upload" size="md" decorative className="shrink-0 text-ink-3" />
        <label htmlFor={inputId} className="min-w-0 flex-1 text-sm text-ink-2">
          {progress
            ? `Uploading ${progress.done + 1} of ${progress.total}…`
            : full
              ? "This list is full."
              : "Drop several images here, or choose them. Each one becomes a row."}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={acceptFor({ kind: "image", allowSvg })}
          disabled={progress !== null || full}
          onChange={(event) => {
            void run([...(event.target.files ?? [])]);
            if (inputRef.current) inputRef.current.value = "";
          }}
          className="max-w-56 cursor-pointer text-sm text-ink-2 file:mr-2 file:rounded-xs file:border-0 file:bg-paper-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-ink disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>
      {problems.length > 0 ? (
        <ul role="alert" className="flex flex-col gap-1 text-sm text-danger">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** The collapse toggle, duplicate and remove buttons shared by both list kinds. */
function RowChrome({
  index,
  onDuplicate,
  onRemove,
  removeDisabled,
  duplicateDisabled,
  children,
}: {
  index: number;
  onDuplicate: () => void;
  onRemove: () => void;
  removeDisabled: boolean;
  duplicateDisabled: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="flex items-center gap-1.5 text-sm font-medium text-ink"
        >
          <Icon name={open ? "caretDown" : "caretRight"} size="sm" decorative />
          Item {index + 1}
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`Duplicate item ${index + 1}`}
            disabled={duplicateDisabled}
            onClick={onDuplicate}
            className="rounded-xs p-1.5 text-ink-3 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="copy" size="sm" decorative />
          </button>
          <button
            type="button"
            aria-label={`Remove item ${index + 1}`}
            disabled={removeDisabled}
            onClick={onRemove}
            className="rounded-xs p-1.5 text-ink-3 transition-colors duration-(--dur-fast) hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="trash" size="sm" decorative />
          </button>
        </div>
      </div>
      {open ? <div className="border-s border-rule ps-4">{children}</div> : null}
    </div>
  );
}

/** A `list` field's own `Controller`; every other leaf type binds here too. */
function LeafField({ descriptor, path }: { descriptor: FieldDescriptor; path: string }) {
  const { control } = useFormEngine();
  const fieldId = useId();

  return (
    <Controller
      control={control}
      name={path}
      render={({ field: rhf, fieldState }) => (
        <LeafInput
          descriptor={descriptor}
          id={fieldId}
          value={rhf.value}
          onChange={rhf.onChange}
          onBlur={rhf.onBlur}
          {...(fieldState.error?.message ? { error: fieldState.error.message } : {})}
        />
      )}
    />
  );
}

/**
 * One field's actual control, for whichever `type` it is — independent of
 * *how* its value gets here. `LeafField` wires this to a form path through
 * `Controller`; `PrimitiveRow` wires the exact same component straight to a
 * plain array slot, with no path at all, because that array is managed by
 * hand (see `ListField`'s comment).
 */
function LeafInput({
  descriptor,
  id,
  value,
  onChange,
  onBlur,
  error,
}: {
  descriptor: FieldDescriptor;
  id: string;
  value: unknown;
  onChange: (next: unknown) => void;
  onBlur?: () => void;
  error?: string;
}) {
  // `Field`'s `required`/`help` are optional props and `exactOptionalPropertyTypes`
  // treats "present but `undefined`" differently from "absent" — so a
  // descriptor's own optional `required?: boolean` cannot be handed straight
  // through. Normalising it to a real boolean here, once, is simpler than a
  // conditional spread on every one of the cases below.
  const required = descriptor.required ?? false;

  switch (descriptor.type) {
    case "text":
      return (
        <Field
          id={id}
          label={descriptor.label}
          required={required}
          {...(descriptor.help ? { help: descriptor.help } : {})}
          {...(error ? { error } : {})}
        >
          {(props) => (
            <Input
              {...props}
              value={asString(value)}
              maxLength={descriptor.maxLength}
              placeholder={descriptor.placeholder}
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
            />
          )}
        </Field>
      );

    case "textarea":
      return (
        <Field
          id={id}
          label={descriptor.label}
          required={required}
          {...(descriptor.help ? { help: descriptor.help } : {})}
          {...(error ? { error } : {})}
        >
          {(props) => (
            <Textarea
              {...props}
              rows={descriptor.rows}
              value={asString(value)}
              maxLength={descriptor.maxLength}
              placeholder={descriptor.placeholder}
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
            />
          )}
        </Field>
      );

    case "number":
      return (
        <Field
          id={id}
          label={descriptor.label}
          required={required}
          {...(descriptor.help ? { help: descriptor.help } : {})}
          {...(error ? { error } : {})}
        >
          {(props) => (
            <Input
              {...props}
              type="number"
              min={descriptor.min}
              max={descriptor.max}
              step={descriptor.step}
              value={typeof value === "number" ? value : ""}
              onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
              onBlur={onBlur}
            />
          )}
        </Field>
      );

    case "select":
      return (
        <Field id={id} label={descriptor.label} required={required}>
          {(props) => (
            <Select
              {...props}
              value={asString(value)}
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
            >
              {descriptor.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      );

    case "toggle":
      return (
        <Checkbox
          id={id}
          label={descriptor.label}
          checked={!!value}
          onChange={(e) => onChange(e.target.checked)}
        />
      );

    case "icon":
      return (
        <Field id={id} label={descriptor.label} required={required}>
          {(props) => (
            <Select
              {...props}
              value={asString(value)}
              onChange={(e) => onChange(e.target.value || undefined)}
            >
              <option value="">No icon</option>
              {iconNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      );

    case "youtube":
      return (
        <Field
          id={id}
          label={descriptor.label}
          required={required}
          help="A full YouTube link or just the video id."
          {...(error ? { error } : {})}
        >
          {(props) => (
            <Input
              {...props}
              value={asString(value)}
              placeholder="youtube.com/watch?v=… "
              onChange={(e) => onChange(extractYouTubeId(e.target.value))}
              onBlur={onBlur}
            />
          )}
        </Field>
      );

    case "link":
      return (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-ink">
            {descriptor.label}
            {required ? <span className="text-danger"> *</span> : null}
          </p>
          <LinkValuePicker id={id} value={asLinkValue(value)} onChange={onChange} />
        </div>
      );

    case "richtext":
      return (
        <div className="flex flex-col gap-2">
          <label htmlFor={id} className="text-sm font-medium text-ink">
            {descriptor.label}
            {required ? <span className="text-danger"> *</span> : null}
          </label>
          <RichTextField id={id} value={value} onChange={onChange} />
        </div>
      );

    case "image":
    case "file":
      return (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-ink">
            {descriptor.label}
            {required ? <span className="text-danger"> *</span> : null}
          </p>
          {descriptor.help ? <p className="text-sm text-ink-3">{descriptor.help}</p> : null}
          <MediaField
            kind={descriptor.type}
            value={value}
            onChange={onChange}
            {...(descriptor.type === "image" && descriptor.ratio
              ? { ratio: descriptor.ratio }
              : {})}
          />
        </div>
      );

    case "reference": {
      const help = referenceHelp(descriptor);
      return (
        <Field
          id={id}
          label={descriptor.label}
          required={required}
          {...(help ? { help } : {})}
          {...(error ? { error } : {})}
        >
          {(props) => (
            <ReferencePicker
              id={props.id}
              aria-describedby={props["aria-describedby"]}
              aria-invalid={props["aria-invalid"]}
              to={descriptor.to}
              value={value}
              onChange={onChange}
            />
          )}
        </Field>
      );
    }

    case "group":
    case "list":
    case "albums":
      // Never reached: all three are handled in `FieldRenderer`/`ListField`
      // before anything gets this far down.
      return null;
  }
}

/* ── image / file picker ──────────────────────────────────────────────────  */

/**
 * The value an `image` field edits is not one shape across every section:
 * most store a bare media src string (`hero-slider.slides[].image`,
 * `image-gallery.images[].src`, …), but a few store the richer
 * `{ brief, ratio, src, alt, caption }` object from `src/sections/media.ts`
 * (`rich-split.media`, `page-hero.media`, …) — and neither the field
 * descriptor nor the section type says which, only the value already there
 * does. So this picker does not choose a shape: it reads whichever shape the
 * current value already has and patches `src` (and `alt`, for an image, if
 * the field doesn't have one of its own yet) into it, leaving every other key
 * — `brief` among them — exactly as it was. A brand new row in a `list`
 * always starts from the plain string case (`blankLeaf`'s default is `""`),
 * which is safe because no `list`'s `of` in any of the 27 types uses the
 * object shape — only top-level fields do, and those already arrive with a
 * full default from the type's own `defaults.ts`.
 */
function MediaField({
  kind,
  value,
  onChange,
  ratio = "4/3",
  emptyShape = "object",
}: {
  kind: "image" | "file";
  value: unknown;
  onChange: (next: unknown) => void;
  ratio?: string;
  /**
   * What an unset field becomes when a file is chosen. A section's own
   * `media` slot is an object (`brief`, `ratio`, `src`, `alt`) and starts out
   * `undefined` on a page that never had a photograph; storing a bare string
   * there saved a value the section's schema then rejected, so the picture
   * never showed. The envelope's background photograph is a plain string.
   */
  emptyShape?: "object" | "string";
}) {
  const { canUpload } = useFormEngine();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const uploadInputId = useId();
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const currentSrc =
    typeof value === "string"
      ? value
      : isRecord(value)
        ? (value["src"] as string | undefined)
        : undefined;
  const currentAlt = isRecord(value) ? (value["alt"] as string | undefined) : undefined;
  // Only an object-shaped value owns its alt text; a plain string leaf (a
  // gallery row's `src`) has an `alt` field of its own right beside it.
  const altMissing = kind === "image" && isRecord(value) && !!currentSrc && !currentAlt;

  function clear() {
    onChange(isRecord(value) ? { ...value, src: undefined } : "");
  }

  /** Image fields set by sending a file (D-154): no library search. */
  async function handleFile(file: File | undefined): Promise<void> {
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    const result = await uploadMediaFile(file, { kind: kind === "file" ? "pdf" : "image" });
    setUploading(false);
    if (!result.ok) {
      setUploadError(result.error);
      return;
    }
    const stored = result.data;
    if (isRecord(value)) {
      onChange({ ...value, src: stored.src, alt: value["alt"] || stored.alt || "" });
    } else if (
      kind === "image" &&
      emptyShape === "object" &&
      (value === undefined || value === null)
    ) {
      onChange({ brief: "Photograph", ratio, src: stored.src, alt: stored.alt || "" });
    } else {
      onChange(stored.src);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {currentSrc ? (
        <div className="flex items-center gap-3 rounded-sm border border-rule bg-paper p-2">
          {kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview of a stored variant
            <img
              src={thumbSrc(currentSrc)}
              alt=""
              className="size-14 shrink-0 rounded-xs bg-paper-2 object-contain"
            />
          ) : (
            <span className="flex size-14 shrink-0 items-center justify-center rounded-xs bg-paper-2 text-ink-3">
              <Icon name="upload" size="md" decorative />
            </span>
          )}
          <span className="min-w-0 flex-1 truncate text-sm text-ink">
            {currentSrc.split("/").pop()}
          </span>
          <button
            type="button"
            onClick={clear}
            aria-label="Remove file"
            className="shrink-0 rounded-xs p-2 text-ink-3 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-danger"
          >
            <Icon name="trash" size="sm" decorative />
          </button>
        </div>
      ) : null}

      {altMissing ? (
        <p className="flex items-center gap-1.5 text-sm text-danger">
          <Icon name="warning" size="sm" decorative />
          This photograph has no alt text yet.
        </p>
      ) : null}

      {canUpload ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void handleFile(event.dataTransfer.files[0]);
          }}
          className={cx(
            "flex flex-wrap items-center gap-3 rounded-sm border border-dashed px-3 py-3",
            "transition-colors duration-(--dur-fast)",
            dragging ? "border-brand bg-brand/5" : "border-ink/25",
          )}
        >
          <Icon name="upload" size="md" decorative className="shrink-0 text-ink-3" />
          <label htmlFor={uploadInputId} className="min-w-0 flex-1 text-sm text-ink-2">
            {uploading
              ? "Uploading…"
              : kind === "file"
                ? `Drop a PDF here, or choose one${currentSrc ? " to replace it" : ""}.`
                : `Drop an image here, or choose one${currentSrc ? " to replace it" : ""}.`}
          </label>
          <input
            ref={uploadInputRef}
            id={uploadInputId}
            type="file"
            accept={acceptFor({ kind: kind === "file" ? "pdf" : "image" })}
            disabled={uploading}
            onChange={(event) => {
              void handleFile(event.target.files?.[0]);
              if (uploadInputRef.current) uploadInputRef.current.value = "";
            }}
            className="max-w-48 cursor-pointer text-sm text-ink-2 file:mr-2 file:rounded-xs file:border-0 file:bg-paper-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-ink disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      ) : !currentSrc ? (
        <p className="text-sm text-ink-3">Nothing set. Your account cannot upload files.</p>
      ) : null}
      {uploadError ? (
        <p role="alert" className="text-sm text-danger">
          {uploadError}
        </p>
      ) : null}
    </div>
  );
}

/* ── the four searchable reference kinds, plus the office fallback ────────  */

type ReferenceTo = "page" | "post" | "office" | "service" | "category";

function referenceHelp(descriptor: FieldDescriptor & { type: "reference" }): string | undefined {
  if (descriptor.to === "office") {
    return "The office's id in Settings (for example dhaka, riyadh, dammam, jeddah, dubai, doha). Settings has no admin screen yet (Phase 9), so there is nothing to search here — ask whoever manages Settings for the exact id.";
  }
  return descriptor.help;
}

type SearchOption = { readonly id: string };

const REFERENCE_SEARCH: Record<
  Exclude<ReferenceTo, "office">,
  {
    search: (input: { q?: string }) => Promise<Result<SearchOption[]>>;
    labelFor: (option: SearchOption) => string;
    noun: string;
  }
> = {
  page: {
    search: searchPagesForLink,
    labelFor: (option) => {
      const page = option as PageOption;
      return `${page.title} (/${page.slug})`;
    },
    noun: "page",
  },
  post: {
    search: searchPostsForLink,
    labelFor: (option) => (option as PostOption).title,
    noun: "post",
  },
  service: {
    search: searchServicesForLink,
    labelFor: (option) => (option as ServiceOption).title,
    noun: "service",
  },
  category: {
    search: searchCategoriesForLink,
    labelFor: (option) => (option as CategoryOption).name,
    noun: "category",
  },
};

/**
 * A thin, hook-free dispatcher. `to === "office"` needs no hooks at all —
 * see `referenceHelp`'s comment for why there is nothing to search — and a
 * component may not call `useState`/`useEffect` only on *some* renders, so
 * the four searchable kinds get their own component (`SearchReferencePicker`)
 * instead of an early return part-way through this one.
 */
function ReferencePicker({
  id,
  to,
  value,
  onChange,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
}: {
  id: string;
  to: ReferenceTo;
  value: unknown;
  onChange: (next: string) => void;
  "aria-describedby": string | undefined;
  "aria-invalid": boolean | undefined;
}) {
  if (to === "office") {
    return (
      <Input
        id={id}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        value={asString(value)}
        placeholder="e.g. dhaka"
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  return (
    <SearchReferencePicker
      id={id}
      to={to}
      value={value}
      onChange={onChange}
      aria-describedby={describedBy}
      aria-invalid={invalid}
    />
  );
}

function SearchReferencePicker({
  id,
  to,
  value,
  onChange,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
}: {
  id: string;
  to: Exclude<ReferenceTo, "office">;
  value: unknown;
  onChange: (next: string) => void;
  "aria-describedby": string | undefined;
  "aria-invalid": boolean | undefined;
}) {
  const { search, labelFor, noun } = REFERENCE_SEARCH[to];
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchOption[]>([]);
  const [chosenLabel, setChosenLabel] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const chosenId = asString(value);

  useEffect(() => {
    const handle = setTimeout(() => {
      const trimmed = q.trim();
      void search(trimmed ? { q: trimmed } : {}).then((result) => {
        if (result.ok) setResults(result.data);
      });
    }, 250);
    return () => clearTimeout(handle);
  }, [q, search]);

  const matched = chosenId ? results.find((option) => option.id === chosenId) : undefined;
  const displayLabel = chosenLabel ?? (matched ? labelFor(matched) : null);

  return (
    <div className="relative flex flex-col gap-2">
      <Input
        id={id}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        value={open ? q : (displayLabel ?? q)}
        placeholder={`Search ${noun}s by name…`}
        onFocus={() => {
          setOpen(true);
          setQ("");
        }}
        onChange={(e) => setQ(e.target.value)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />

      {chosenId && !open ? (
        <p className="text-xs text-ink-3">
          {displayLabel ?? `Chosen (id: ${chosenId})`} — type to search for a different {noun}.
        </p>
      ) : null}

      {open && results.length > 0 ? (
        <ul className="absolute top-full z-10 mt-1 w-full rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)">
          {results.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(option.id);
                  setChosenLabel(labelFor(option));
                  setOpen(false);
                }}
                className={cx(
                  "flex w-full items-center gap-2 rounded-sm px-3 py-2 text-start text-sm text-ink-2",
                  "transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink",
                  option.id === chosenId && "bg-paper-2 text-ink",
                )}
              >
                {option.id === chosenId ? <Icon name="check" size="sm" decorative /> : null}
                {labelFor(option)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
