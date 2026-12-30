"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { rolePermissionsFormAction, type FormState } from "@/actions/users";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { cx } from "@/lib/cx";
import { keepValues } from "@/lib/keep-values";

/**
 * One role's permissions, grouped by module — docs/06 section 3.
 *
 * **A column per module rather than a grid of every role at once.** The
 * obvious reading of "permission matrix" is permissions down, roles across,
 * and it was built that way first: thirty-six rows by six columns of
 * checkboxes. Two things sank it. A checkbox grid of six roles cannot be one
 * form — saving it means one action call and one audit row per role, so a
 * single mistyped click writes six rows and the audit log stops saying what
 * anybody did. And "select all in module" has to mean a column, not a cell, so
 * the grid needs a control per module per role, which is another thirty-six
 * boxes in the header. One role at a time is one form, one action, one audit
 * entry, and the comparison between roles is what the roles list above it is
 * for.
 *
 * The group checkbox is `indeterminate` when a module is part-selected, which
 * is the only way a tri-state checkbox can be set: it is a DOM property with
 * no HTML attribute, so it is written through a ref.
 *
 * Nothing here enforces anything. The server refuses a system role, refuses a
 * set this person could not assign, and refuses to let somebody take role
 * management off their own role. This is the form, not the rule.
 */
export type PermissionItem = {
  readonly key: string;
  readonly label: string;
};

export type PermissionGroup = {
  readonly key: string;
  readonly label: string;
  readonly items: readonly PermissionItem[];
};

export function PermissionMatrix({
  roleId,
  roleName,
  granted,
  groups,
  readOnly,
  readOnlyReason,
}: {
  roleId: string;
  roleName: string;
  granted: readonly string[];
  groups: readonly PermissionGroup[];
  readOnly: boolean;
  readOnlyReason?: string | undefined;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    rolePermissionsFormAction,
    null,
  );
  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set(granted));
  const toast = useToast();

  // The role is chosen with a link, and the page gives this component
  // `key={role.id}` so a different role is a different instance. That is what
  // resets the boxes; synchronising them here from the props instead would be
  // a ref read during render, which React's own lint rule refuses — and
  // rightly, because the version that nearly shipped kept the previous role's
  // answers for one render, which looks exactly like a save sent to the wrong
  // role.
  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    if (state.notice) toast(state.notice);
    else if (state.error) toast(state.error, "error");
  }, [state, toast]);

  const dirty = checked.size !== granted.length || granted.some((key) => !checked.has(key));

  function toggle(key: string, on: boolean) {
    setChecked((current) => {
      const next = new Set(current);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  function toggleGroup(group: PermissionGroup, on: boolean) {
    setChecked((current) => {
      const next = new Set(current);
      for (const item of group.items) {
        if (on) next.add(item.key);
        else next.delete(item.key);
      }
      return next;
    });
  }

  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-6">
      <input type="hidden" name="roleId" value={roleId} />

      {readOnly && readOnlyReason ? (
        <p className="rounded-sm border-l-2 border-brand bg-paper-2 px-4 py-3 text-sm text-ink-2">
          {readOnlyReason}
        </p>
      ) : null}

      {state?.error ? (
        <p
          role="alert"
          className="rounded-sm border-l-2 border-danger bg-paper-2 px-4 py-3 text-sm text-ink"
        >
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-x-8 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => (
          <ModuleBlock
            key={group.key}
            group={group}
            checked={checked}
            readOnly={readOnly}
            onToggle={toggle}
            onToggleGroup={toggleGroup}
          />
        ))}
      </div>

      {readOnly ? null : (
        <div className="sticky bottom-0 flex flex-wrap items-center gap-4 border-t border-rule bg-paper py-4">
          <Button type="submit" disabled={pending || !dirty}>
            {pending ? "Saving…" : `Save ${roleName}`}
          </Button>
          <p className="text-sm text-ink-3">
            {checked.size} of {groups.reduce((total, group) => total + group.items.length, 0)}{" "}
            permissions
            {dirty ? " · unsaved changes" : ""}
          </p>
        </div>
      )}
    </form>
  );
}

function ModuleBlock({
  group,
  checked,
  readOnly,
  onToggle,
  onToggleGroup,
}: {
  group: PermissionGroup;
  checked: ReadonlySet<string>;
  readOnly: boolean;
  onToggle: (key: string, on: boolean) => void;
  onToggleGroup: (group: PermissionGroup, on: boolean) => void;
}) {
  const count = group.items.filter((item) => checked.has(item.key)).length;
  const all = count === group.items.length;
  const some = count > 0 && !all;
  const box = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (box.current) box.current.indeterminate = some;
  }, [some]);

  return (
    <fieldset className="flex flex-col gap-2 border-t border-rule pt-3">
      <legend className="sr-only">{group.label}</legend>

      <label className="flex cursor-pointer items-center gap-3 pb-1">
        <input
          ref={box}
          type="checkbox"
          checked={all}
          disabled={readOnly}
          onChange={(event) => onToggleGroup(group, event.currentTarget.checked)}
          className="size-5 shrink-0 rounded-xs border border-ink/25 accent-brand disabled:opacity-60"
        />
        <span className="text-sm font-medium text-ink">{group.label}</span>
        <span className="text-label text-ink-3 tabular-nums">
          {count}/{group.items.length}
        </span>
      </label>

      <div className="flex flex-col">
        {group.items.map((item) => (
          <label
            key={item.key}
            className={cx(
              "flex cursor-pointer items-center gap-3 rounded-sm py-1.5 ps-8 pe-2",
              "transition-colors duration-(--dur-fast) hover:bg-paper-2",
            )}
          >
            <input
              type="checkbox"
              name="permissions"
              value={item.key}
              checked={checked.has(item.key)}
              disabled={readOnly}
              onChange={(event) => onToggle(item.key, event.currentTarget.checked)}
              className="size-4 shrink-0 rounded-xs border border-ink/25 accent-brand disabled:opacity-60"
            />
            <span className="text-sm text-ink-2">{item.label}</span>
            {/* The key itself, because two permissions in a module can read
                the same way in prose and the key is what the audit log and
                the code both use. */}
            <span className="ms-auto font-mono text-xs text-ink-3">{item.key}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
