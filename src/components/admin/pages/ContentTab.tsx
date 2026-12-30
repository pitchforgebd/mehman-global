"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { saveSectionsAction } from "@/actions/page-sections";
import { EmptyState } from "@/components/admin/Shell";
import { SortableList } from "@/components/admin/SortableList";
import { registerDraft } from "@/components/admin/pages/draft-saves";
import { SectionEditor } from "@/components/admin/pages/SectionEditor";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import { settled } from "@/lib/result";
import { sectionRegistry, sectionTypes } from "@/sections/registry";
import { sectionSchema, type Section, type SectionType } from "@/sections/section";

/**
 * The Content tab — the section list, docs/04 section 4 and docs/06 section
 * 1: add, remove, duplicate, show/hide, reorder, and the generic
 * `SectionEditor` for whichever section is open.
 *
 * Autosave is debounced three seconds from the last edit and also fires on
 * `Ctrl`/`Cmd`+S. It is draft-only — `saveSectionsAction` never publishes —
 * so there is nothing here an editor can break that Publish does not still
 * gate.
 */
const SAVE_DEBOUNCE_MS = 3000;

/**
 * An id for a section this browser just created.
 *
 * It becomes that section's real, permanent database id on the very first
 * save (`saveSectionsAction`'s own comment explains why), not a placeholder
 * swapped out afterwards — so it has to fit the same `VarChar(30)` column a
 * `cuid()` does.
 */
function newSectionId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}${Math.random()}`;
  return `c${random.replace(/[^a-z0-9]/gi, "").slice(0, 24)}`;
}

type SaveState = "idle" | "saving" | "saved" | "error";

export function ContentTab({
  pageId,
  initialSections,
  canEdit,
  canUpload,
  canUploadSvg = false,
}: {
  pageId: string;
  canUploadSvg?: boolean;
  initialSections: readonly Section[];
  canEdit: boolean;
  /** `media:upload`, checked server-side — `SectionEditor`'s own `MediaField`. */
  canUpload: boolean;
}) {
  const [sections, setSections] = useState<Section[]>(() => [...initialSections]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<Section | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);

  // The latest `sections`, read from inside a timer or a `fetch` callback —
  // neither is a render, so writing to a ref there is fine; writing to one
  // *during* render is not (react-hooks/refs), hence the effect rather than
  // a bare assignment in the component body.
  const sectionsRef = useRef(sections);
  useEffect(() => {
    sectionsRef.current = sections;
  }, [sections]);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Bumped on every `runSave` call and checked when one resolves, so a save
  // that was superseded by a newer one (an edit arrived, or `Ctrl`/`Cmd`+S
  // fired, while the request was in flight) never overwrites the state a
  // later request already set — without the two ever needing to call each
  // other.
  const requestIdRef = useRef(0);
  /** The save under way, so Publish can wait for it. True when it was stored. */
  const savingRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const router = useRouter();
  const refreshedRef = useRef(false);

  function runSave(): Promise<boolean> {
    const requestId = (requestIdRef.current += 1);
    setSaveState("saving");
    const saving = settled(() =>
      saveSectionsAction({ pageId, sections: sectionsRef.current }),
    ).then((result) => {
      if (requestId !== requestIdRef.current) return result.ok;
      if (result.ok) {
        setSaveState("saved");
        setError(null);
        // Once, so the status beside Publish says "Changed since publish".
        if (!refreshedRef.current) {
          refreshedRef.current = true;
          router.refresh();
        }
      } else {
        setSaveState("error");
        setError(result.error);
      }
      return result.ok;
    });
    savingRef.current = saving;
    return saving;
  }

  function saveNow(): Promise<boolean> {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    return runSave();
  }

  function scheduleSave() {
    if (!canEdit) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void runSave();
    }, SAVE_DEBOUNCE_MS);
  }

  // Publish saves first (`draft-saves.ts`). A failed save is tried again, so
  // Publish never goes ahead on the strength of an older draft.
  useEffect(() =>
    registerDraft(async () => {
      if (timerRef.current) return await saveNow();
      return (await savingRef.current) || (await runSave());
    }),
  );

  // Another tab of this screen, or another screen: what is waiting is saved on
  // the way out instead of being dropped with the timer.
  useEffect(() => {
    return () => {
      if (!timerRef.current) return;
      clearTimeout(timerRef.current);
      timerRef.current = null;
      void settled(() => saveSectionsAction({ pageId, sections: sectionsRef.current }));
    };
  }, [pageId]);

  // Closing the browser tab cannot wait for a save, so it asks.
  useEffect(() => {
    function onLeave(event: BeforeUnloadEvent) {
      if (timerRef.current) event.preventDefault();
    }
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!canEdit) return;
      const isSave = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s";
      if (!isSave) return;
      event.preventDefault();
      void saveNow();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // `saveNow` is a plain function, recreated every render rather than
    // memoized, so it is listed here like any other value the effect
    // closes over — the cost of re-registering one `keydown` listener a
    // render is not worth fighting for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canEdit]);

  function updateSection(next: Section) {
    setSections((current) => current.map((section) => (section.id === next.id ? next : section)));
    scheduleSave();
  }

  function addSection(type: SectionType) {
    const definition = sectionRegistry[type];
    const parsed = sectionSchema.safeParse({
      id: newSectionId(),
      type,
      variant: definition.variants[0],
      data: definition.defaults,
    });
    // Every type's own defaults parse against its own schema —
    // `tests/unit/sections.test.ts` fails the build otherwise — so this
    // only fails if that guarantee itself has been broken.
    if (!parsed.success) return;

    const created = parsed.data;
    setSections((current) => [...current, created]);
    setPickerOpen(false);
    setOpenId(created.id);
    scheduleSave();
  }

  function duplicateSection(id: string) {
    setSections((current) => {
      const index = current.findIndex((section) => section.id === id);
      const original = current[index];
      if (!original) return current;
      // Without its anchor: two of the same would send a jump link to the first.
      const { anchor: _anchor, ...rest } = structuredClone(original);
      const copy = { ...rest, id: newSectionId() } as Section;
      const next = [...current];
      next.splice(index + 1, 0, copy);
      return next;
    });
    scheduleSave();
  }

  function removeSection(id: string) {
    setSections((current) => current.filter((section) => section.id !== id));
    setRemoveTarget(null);
    if (openId === id) setOpenId(null);
    scheduleSave();
  }

  function toggleVisible(id: string) {
    setSections((current) =>
      current.map((section) =>
        section.id === id ? { ...section, isVisible: !section.isVisible } : section,
      ),
    );
    scheduleSave();
  }

  function handleReorder(ids: string[]) {
    setSections((current) => {
      const byId = new Map(current.map((section) => [section.id, section]));
      return ids.map((id) => byId.get(id)).filter((section): section is Section => !!section);
    });
    scheduleSave();
  }

  return (
    <div className="flex flex-col gap-6 py-6">
      <div className="flex items-center justify-between gap-3">
        <SaveIndicator state={saveState} error={error} />
        {canEdit ? (
          <Button type="button" icon="plus" size="sm" onClick={() => setPickerOpen(true)}>
            Add section
          </Button>
        ) : null}
      </div>

      {sections.length === 0 ? (
        <EmptyState
          title="No sections yet"
          description="Add a section to start building this page."
          icon="plus"
        />
      ) : (
        <SortableList
          items={sections}
          label="Page sections"
          onReorder={handleReorder}
          renderItem={(section) => {
            const definition = sectionRegistry[section.type];
            const isOpen = openId === section.id;

            return (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : section.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-start"
                  >
                    <Icon
                      name={definition.icon}
                      size="sm"
                      decorative
                      className="shrink-0 text-ink-3"
                    />
                    <span className="truncate text-sm font-medium text-ink">
                      {definition.label}
                    </span>
                    {definition.variants.length > 1 ? (
                      <span className="shrink-0 text-xs text-ink-3">{section.variant}</span>
                    ) : null}
                    {!section.isVisible ? (
                      <span className="shrink-0 rounded-xs bg-paper-2 px-1.5 py-0.5 text-xs text-ink-3">
                        Hidden
                      </span>
                    ) : null}
                  </button>

                  {canEdit ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={section.isVisible ? "Hide section" : "Show section"}
                        onClick={() => toggleVisible(section.id)}
                        className={cx(
                          "rounded-xs p-1.5 transition-colors duration-(--dur-fast)",
                          section.isVisible
                            ? "text-ink-3 hover:bg-paper-2 hover:text-ink"
                            : "text-brand",
                        )}
                      >
                        <Icon name="preview" size="sm" decorative />
                      </button>
                      <button
                        type="button"
                        aria-label="Duplicate section"
                        onClick={() => duplicateSection(section.id)}
                        className="rounded-xs p-1.5 text-ink-3 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink"
                      >
                        <Icon name="copy" size="sm" decorative />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove section"
                        onClick={() => setRemoveTarget(section)}
                        className="rounded-xs p-1.5 text-ink-3 transition-colors duration-(--dur-fast) hover:bg-danger/10 hover:text-danger"
                      >
                        <Icon name="trash" size="sm" decorative />
                      </button>
                    </div>
                  ) : null}
                </div>

                {isOpen ? (
                  canEdit ? (
                    <div className="border-t border-rule pt-4">
                      <SectionEditor
                        key={section.id}
                        section={section}
                        definition={definition}
                        onChange={updateSection}
                        canUpload={canUpload}
                        canUploadSvg={canUploadSvg}
                      />
                    </div>
                  ) : (
                    <p className="border-t border-rule pt-4 text-sm text-ink-3">
                      You do not have permission to edit this page.
                    </p>
                  )
                ) : null}
              </div>
            );
          }}
        />
      )}

      {pickerOpen ? (
        <Dialog open onClose={() => setPickerOpen(false)} title="Add a section">
          <ul className="grid gap-1 sm:grid-cols-2">
            {sectionTypes.map((type) => {
              const definition = sectionRegistry[type];
              return (
                <li key={type}>
                  <button
                    type="button"
                    onClick={() => addSection(type)}
                    className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-start text-sm text-ink-2 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink"
                  >
                    <Icon
                      name={definition.icon}
                      size="md"
                      decorative
                      className="shrink-0 text-ink-3"
                    />
                    {definition.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </Dialog>
      ) : null}

      {removeTarget ? (
        <Dialog
          open
          onClose={() => setRemoveTarget(null)}
          title="Remove this section?"
          description={`"${sectionRegistry[removeTarget.type].label}" and its content will come out of the draft.`}
          size="sm"
          footer={
            <div className="flex items-center gap-3">
              <Button type="button" onClick={() => removeSection(removeTarget.id)}>
                Remove
              </Button>
              <Button type="button" variant="ghost" onClick={() => setRemoveTarget(null)}>
                Cancel
              </Button>
            </div>
          }
        >
          <p className="text-sm text-ink-2">
            This takes effect once the draft saves. Nothing is published until Publish is pressed.
          </p>
        </Dialog>
      ) : null}
    </div>
  );
}

function SaveIndicator({ state, error }: { state: SaveState; error: string | null }) {
  if (state === "saving") return <p className="text-sm text-ink-3">Saving…</p>;

  if (state === "error") {
    return (
      <p className="flex items-center gap-1.5 text-sm text-danger">
        <Icon name="warning" size="sm" decorative />
        {error ?? "Could not save."}
      </p>
    );
  }

  if (state === "saved") {
    return (
      <p className="flex items-center gap-1.5 text-sm text-ink-2">
        <Icon name="checkCircle" size="sm" decorative />
        Saved
      </p>
    );
  }

  return <p className="text-sm text-ink-3">Changes save automatically.</p>;
}
