"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import {
  deleteNotFoundFormAction,
  resolveNotFoundFormAction,
  type FormState,
} from "@/actions/not-found";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

/**
 * The 404 monitor's row actions — docs/08 section B5: turn a 404 into a
 * redirect (prefills `NewRedirectForm` via `?from=`, the same GET-prefill
 * link shape every other "jump here with context" admin link already uses),
 * mark it resolved, or remove the row outright.
 */
export function NotFoundRowActions({ path }: { path: string }) {
  const router = useRouter();
  const toast = useToast();

  const [resolveState, resolveAction, resolvePending] = useActionState<FormState, FormData>(
    resolveNotFoundFormAction,
    null,
  );
  const seenResolve = useRef<FormState>(null);
  useEffect(() => {
    if (!resolveState || resolveState === seenResolve.current) return;
    seenResolve.current = resolveState;
    if (resolveState.notice) {
      toast(resolveState.notice);
      router.refresh();
    } else if (resolveState.error) toast(resolveState.error, "error");
  }, [resolveState, toast, router]);

  const [deleteState, deleteAction, deletePending] = useActionState<FormState, FormData>(
    deleteNotFoundFormAction,
    null,
  );
  const seenDelete = useRef<FormState>(null);
  useEffect(() => {
    if (!deleteState || deleteState === seenDelete.current) return;
    seenDelete.current = deleteState;
    if (deleteState.notice) {
      toast(deleteState.notice);
      router.refresh();
    } else if (deleteState.error) toast(deleteState.error, "error");
  }, [deleteState, toast, router]);

  return (
    <div className="flex items-center justify-end gap-2">
      <ButtonLink
        href={`/admin/seo/redirects?from=${encodeURIComponent(path)}`}
        variant="secondary"
        size="sm"
      >
        Create redirect
      </ButtonLink>

      <form action={resolveAction}>
        <input type="hidden" name="path" value={path} />
        <Button type="submit" variant="ghost" size="sm" disabled={resolvePending}>
          {resolvePending ? "Resolving…" : "Resolve"}
        </Button>
      </form>

      <form action={deleteAction}>
        <input type="hidden" name="path" value={path} />
        <Button type="submit" variant="ghost" size="sm" disabled={deletePending}>
          {deletePending ? "Removing…" : "Remove"}
        </Button>
      </form>
    </div>
  );
}
