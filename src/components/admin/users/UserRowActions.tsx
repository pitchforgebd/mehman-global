"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { userRowFormAction, type FormState } from "@/actions/users";
import type { AssignableRole } from "@/components/admin/users/InviteUserForm";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Select } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { Icon } from "@/icons/Icon";
import type { IconName } from "@/icons/registry";
import { cx } from "@/lib/cx";

/**
 * What can be done to one account, from its row — docs/06 sections 3 and 4.
 *
 * The menu is a native `<details>`, not the effect-driven popover `UserMenu`
 * uses. There is one of these per row, so fifty of them on a page: fifty
 * `pointerdown` listeners and fifty pieces of open state is a real cost for a
 * disclosure the browser already implements, including Escape and the
 * keyboard. The top bar's menu has to sit in a flex header and close on an
 * outside click, which is why that one is hand-built and this one is not.
 *
 * **Every destructive action goes through a dialog that names the person**
 * (docs/06 section 4), and the submit button lives inside that dialog. So with
 * no JavaScript the menu still opens, and nothing can be triggered at all —
 * the buttons that open the dialogs do nothing without React. That is the
 * right failure: safe, if not usable, which is what D-102 says these screens
 * are.
 *
 * Type-to-confirm is not here, because **delete is not here**. docs/06 section
 * 4 requires typing the name to delete a user, and this phase deliberately has
 * no delete: `AuditLog.userId` is `onDelete: SetNull`, so removing an account
 * erases who did what and leaves a log that proves less than it did.
 * Suspension is the reversible equivalent, it ends every session, and it is
 * what the service offers. When delete arrives it needs the typed name and a
 * decision about the audit trail first.
 */
type Intent = "suspend" | "reactivate" | "reset-2fa" | "force-logout" | "change-role";

export type RowUser = {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly status: "ACTIVE" | "SUSPENDED" | "INVITED";
  readonly totpEnabled: boolean;
  readonly sessionCount: number;
};

/**
 * Why an action is not on offer, worked out on the server.
 *
 * `removal` is `removalProblem()`'s own sentence, so the reason shown under a
 * greyed item is the reason the action would have given. `isSelf` covers the
 * two rules that are about identity rather than about the last Super Admin.
 *
 * None of this is the authorisation. Every item posts to an action that runs
 * the same rules again; this only stops the screen offering a button it knows
 * will be refused.
 */
export type RowBlocks = {
  readonly removal: string | null;
  readonly isSelf: boolean;
};

export function UserRowActions({
  user,
  roles,
  blocks,
}: {
  user: RowUser;
  roles: readonly AssignableRole[];
  blocks: RowBlocks;
}) {
  const [intent, setIntent] = useState<Intent | null>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(userRowFormAction, null);
  const toast = useToast();
  const router = useRouter();
  const details = useRef<HTMLDetailsElement>(null);

  // The dialog closes when the form is submitted, not when the answer comes
  // back. Closing it from the result would mean a `setState` inside an effect,
  // which React's lint rule refuses as a cascading render — and the optimistic
  // version is better anyway: the dialog has done its job once the confirm
  // button is pressed, and the toast below reports what happened whether it
  // worked or not.
  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    if (state.notice) {
      toast(state.notice);
      router.refresh();
    } else if (state.error) toast(state.error, "error");
  }, [state, toast, router]);

  const items = itemsFor(user, roles, blocks);
  if (items.length === 0) return <span className="text-ink-3">—</span>;

  function choose(next: Intent) {
    if (details.current) details.current.open = false;
    setIntent(next);
  }

  const chosen = items.find((item) => item.intent === intent) ?? null;

  return (
    <>
      <details ref={details} className="relative">
        <summary
          className={cx(
            "flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-sm",
            "text-ink-3 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink",
            // `list-none` removes the triangle everywhere but Safari, which
            // needs the pseudo-element as well.
            "[&::-webkit-details-marker]:hidden",
          )}
        >
          <Icon name="more" size="sm" label={`Actions for ${user.name}`} />
        </summary>

        <div className="absolute end-0 top-9 z-20 w-64 rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)">
          {items.map((item) => (
            <div key={item.intent}>
              <button
                type="button"
                disabled={!!item.blocked}
                onClick={() => choose(item.intent)}
                className={cx(
                  "flex w-full items-center gap-3 rounded-sm px-3 py-2 text-start text-sm",
                  "transition-colors duration-(--dur-fast)",
                  item.blocked
                    ? "cursor-not-allowed text-ink-3"
                    : item.tone === "danger"
                      ? "text-ink-2 hover:bg-danger/10 hover:text-danger"
                      : "text-ink-2 hover:bg-paper-2 hover:text-ink",
                )}
              >
                <Icon name={item.icon} size="sm" decorative className="text-ink-3" />
                {item.label}
              </button>
              {item.blocked ? <p className="px-3 pb-2 text-xs text-ink-3">{item.blocked}</p> : null}
            </div>
          ))}
        </div>
      </details>

      {chosen ? (
        <Dialog
          open={intent !== null}
          onClose={() => setIntent(null)}
          title={chosen.label}
          description={chosen.question(user)}
          size="sm"
        >
          <form
            // The dispatch is called by hand so the dialog can be closed in
            // the same event. Still a real `<form action>`, so the browser
            // owns the values and nothing can be lost to a hydration race
            // (the reason written up in `LoginForm`).
            action={(formData: FormData) => {
              setIntent(null);
              action(formData);
            }}
            className="flex flex-col gap-6"
          >
            <input type="hidden" name="userId" value={user.id} />
            <input type="hidden" name="intent" value={chosen.intent} />

            {chosen.intent === "change-role" ? (
              <Field id={`role-${user.id}`} label="New role" required>
                {(props) => (
                  <Select {...props} name="roleId" defaultValue={roles[0]?.id ?? ""}>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            ) : null}

            {chosen.consequence ? (
              <p className="text-sm text-ink-2">{chosen.consequence(user)}</p>
            ) : null}

            <div className="flex items-center gap-3">
              {/* One variant for both tones. `Button` has no danger fill, and
                  inventing one for two dialogs would be a fifth variant that
                  only these two screens use; the warning is in the words and
                  in the sentence above them. */}
              <Button type="submit" disabled={pending}>
                {pending ? "Working…" : chosen.confirm}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setIntent(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </Dialog>
      ) : null}
    </>
  );
}

type Item = {
  readonly intent: Intent;
  readonly label: string;
  readonly icon: IconName;
  readonly confirm: string;
  readonly tone: "neutral" | "danger";
  /** The dialog's one-line question, naming the person. */
  readonly question: (user: RowUser) => string;
  /** What else will happen, when it is not obvious from the question. */
  readonly consequence?: (user: RowUser) => string;
  /** A reason, when the action is on the menu but not available. */
  readonly blocked?: string | undefined;
};

/**
 * Which actions this row offers.
 *
 * Status-dependent rather than all five greyed out: a suspended account has no
 * sessions to end and an account with no second factor has none to reset, so
 * offering either would be a menu item that can only ever say "nothing to do".
 */
function itemsFor(
  user: RowUser,
  roles: readonly AssignableRole[],
  blocks: RowBlocks,
): readonly Item[] {
  const items: Item[] = [];

  if (user.status === "ACTIVE") {
    items.push({
      intent: "suspend",
      label: "Suspend this account",
      icon: "warning",
      confirm: "Suspend the account",
      tone: "danger",
      question: (target) => `${target.name} (${target.email}) will not be able to sign in.`,
      consequence: (target) =>
        target.sessionCount > 0
          ? `Their ${target.sessionCount} open session${target.sessionCount === 1 ? "" : "s"} end straight away. Nothing is deleted, and the account can be reactivated.`
          : "Nothing is deleted, and the account can be reactivated.",
      ...(blocks.removal ? { blocked: blocks.removal } : {}),
    });
  } else {
    items.push({
      intent: "reactivate",
      label: "Reactivate this account",
      icon: "checkCircle",
      confirm: "Reactivate the account",
      tone: "neutral",
      question: (target) => `${target.name} will be able to sign in again.`,
      consequence: () => "Any lockout from failed sign-ins is cleared at the same time.",
    });
  }

  if (roles.length > 0) {
    items.push({
      intent: "change-role",
      label: "Change role",
      icon: "users",
      confirm: "Change the role",
      tone: "neutral",
      question: (target) => `Choose what ${target.name} may do.`,
      consequence: () =>
        "They are signed out of every device, so the change takes effect as a sign-out rather than as refusals they cannot explain.",
      ...(blocks.isSelf ? { blocked: "You cannot change your own role." } : {}),
    });
  }

  if (user.totpEnabled) {
    items.push({
      intent: "reset-2fa",
      label: "Reset two-factor",
      icon: "security",
      confirm: "Turn two-factor off",
      tone: "danger",
      question: (target) => `${target.name} has lost the device holding their codes.`,
      consequence: () =>
        "Two-factor is turned off and every session ends. They set it up again the next time they sign in.",
      ...(blocks.isSelf
        ? { blocked: "Turn your own off from your profile, where it asks for your password." }
        : {}),
    });
  }

  if (user.sessionCount > 0) {
    items.push({
      intent: "force-logout",
      label: "Sign out everywhere",
      icon: "signOut",
      confirm: "End every session",
      tone: "neutral",
      question: (target) =>
        `${target.name} has ${target.sessionCount} open session${target.sessionCount === 1 ? "" : "s"}.`,
      consequence: () =>
        "They can sign in again immediately; nothing else about the account changes.",
    });
  }

  return items;
}
