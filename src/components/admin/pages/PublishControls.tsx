import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/admin/Shell";
import type { PageDetail } from "@/server/repositories/pages";

/**
 * The status pill and the Publish button — placeholder.
 *
 * The pill is real: it reads the same three states docs/04 section 5 names
 * (Draft / Published / Changed since publish) off the actual row. Publish
 * itself — snapshot into a `PageRevision`, set `publishedRevisionId`, bump
 * the content version — is Phase 7a Stage 2's own piece of work, so the
 * button is disabled rather than wired to something that does not exist yet.
 */
export function PublishControls({ page, canPublish }: { page: PageDetail; canPublish: boolean }) {
  const label =
    page.status !== "PUBLISHED"
      ? "Draft"
      : page.hasUnpublishedChanges
        ? "Changed since publish"
        : "Published";
  const tone =
    page.status !== "PUBLISHED" ? "neutral" : page.hasUnpublishedChanges ? "warning" : "success";

  return (
    <div className="flex items-center gap-3">
      <StatusPill tone={tone}>{label}</StatusPill>
      {canPublish ? (
        <Button type="button" size="sm" disabled title="Coming in the next step">
          Publish
        </Button>
      ) : null}
    </div>
  );
}
