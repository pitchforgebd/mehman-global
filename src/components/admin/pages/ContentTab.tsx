import { EmptyState } from "@/components/admin/Shell";
import { sectionRegistry } from "@/sections/registry";
import type { Section } from "@/sections/section";

/**
 * The Content tab, for now a read-out of the working draft's sections.
 *
 * A placeholder on purpose, not a first attempt at the real thing: the
 * generic, descriptor-driven form is Phase 7a Stage 2's own piece of work
 * (docs/04 section 4 — "no hand-written editor per section"), and this file
 * is what it replaces wholesale. What is here is real data through the real
 * repository, so the shell this sits inside does not have to be rebuilt once
 * the editor lands.
 */
export function ContentTab({ sections }: { sections: readonly Section[] }) {
  if (sections.length === 0) {
    return (
      <div className="py-6">
        <EmptyState
          title="No sections yet"
          description="This page has nothing to show. The section editor is coming in the next step."
          icon="plus"
        />
      </div>
    );
  }

  return (
    <ol className="flex flex-col gap-2 py-6">
      {sections.map((section, index) => (
        <li
          key={section.id}
          className="flex items-center justify-between gap-3 rounded-md border border-rule bg-paper px-4 py-3 text-sm"
        >
          <span className="text-ink">
            {index + 1}. {sectionRegistry[section.type].label}{" "}
            <span className="text-ink-3">· {section.variant}</span>
          </span>
          {!section.isVisible ? <span className="text-xs text-ink-3">Hidden</span> : null}
        </li>
      ))}
    </ol>
  );
}
