import { Button } from "@/components/ui/Button";

/**
 * The Revisions button — placeholder. The list and restore are Phase 7a
 * Stage 2's own piece of work (docs/04 section 6).
 */
export function RevisionsPanel({ revisionCount }: { revisionCount: number }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      icon="history"
      disabled
      title="Coming in the next step"
    >
      Revisions{revisionCount > 0 ? ` (${revisionCount})` : ""}
    </Button>
  );
}
