"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { removePage, saveServiceOrder } from "@/actions/pages";
import { restoreServiceSectionsAction, saveServiceAction } from "@/actions/service-details";
import { EntryFields, useEntry } from "@/components/admin/managed/EntryFields";
import { ModuleForm, useModuleForm } from "@/components/admin/managed/ModuleForm";
import { ModuleList } from "@/components/admin/managed/ModuleList";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import type { ServiceRow } from "@/server/repositories/services";

/** `/admin/services`: the same list and form as every other screen (D-170). */
export function ServicesManager({
  rows,
  canEdit,
  canAdd,
  canUpload,
}: {
  rows: readonly ServiceRow[];
  canEdit: boolean;
  canAdd: boolean;
  canUpload: boolean;
}) {
  return (
    <ModuleList
      rows={rows}
      noun="service"
      empty="No services yet."
      canEdit={canEdit}
      canAdd={canAdd}
      nameOf={(row) => row.title}
      detailOf={(row) => `/${row.slug}`}
      imageOf={(row) => row.imageSrc}
      icon="suitcase"
      badgeOf={(row) =>
        !row.isSimple ? "Older page layout" : row.showOnHome ? "On the home page" : null
      }
      onReorder={(ids) => saveServiceOrder({ ids })}
      onDelete={(id) => removePage({ id })}
      form={(row, done) => <ServiceForm row={row} canUpload={canUpload} done={done} />}
    />
  );
}

function ServiceForm({
  row,
  canUpload,
  done,
}: {
  row: ServiceRow | null;
  canUpload: boolean;
  done: () => void;
}) {
  const form = useModuleForm(done);
  const entry = useEntry(row, { showOnHome: true });

  return (
    <ModuleForm
      form={form}
      submitLabel={row ? "Save service" : "Add service"}
      onSubmit={() =>
        void form.save(
          () => saveServiceAction({ id: row?.id ?? null, ...entry.values }),
          row ? "Service saved." : `Added “${entry.values.title.trim()}”.`,
        )
      }
    >
      {row && !row.isSimple ? (
        <p className="rounded-sm border-l-2 border-brand bg-paper-2 px-4 py-3 text-sm text-ink">
          This service still uses its older page. The text of that page has been placed below.
          Saving switches the website to the simple page; the older one is kept and can be brought
          back under More options.
        </p>
      ) : null}
      <EntryFields
        id={`service-${row?.id ?? "new"}`}
        noun="service"
        base="/"
        isNew={!row}
        entry={entry}
        errorOf={form.errorOf}
        canUpload={canUpload}
        withSubtitle
        image={{ folder: "services" }}
        homeLabel="Show on the home page (the first six are shown)"
        seoMax={{ title: 70, description: 170 }}
        moreExtra={row?.isSimple && row.hasSections ? <Restore id={row.id} done={done} /> : null}
      />
    </ModuleForm>
  );
}

/** Nothing is lost either way: the sections were never changed. */
function Restore({ id, done }: { id: string; done: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);

  async function restore() {
    setPending(true);
    const result = await restoreServiceSectionsAction({ id });
    setPending(false);
    if (!result.ok) {
      toast(result.error, "error");
      return;
    }
    toast("The older page is back on the website.");
    done();
    router.refresh();
  }

  return (
    <div className="flex flex-col items-start gap-2 border-t border-rule pt-4">
      <p className="text-sm text-ink-2">
        The page this service had before is kept. Going back to it removes what is written in this
        form.
      </p>
      {asking ? (
        <div className="flex gap-2">
          <Button type="button" size="sm" disabled={pending} onClick={() => void restore()}>
            {pending ? "Going back…" : "Yes, use the older page"}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setAsking(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <Button type="button" size="sm" variant="secondary" onClick={() => setAsking(true)}>
          Use the older page again
        </Button>
      )}
    </div>
  );
}
