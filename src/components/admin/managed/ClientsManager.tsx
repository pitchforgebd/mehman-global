"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { addClientLogos, removeClient, saveClient, saveClientOrder } from "@/actions/clients";
import { BulkImageUpload } from "@/components/admin/managed/BulkImageUpload";
import { EntryFields, useEntry } from "@/components/admin/managed/EntryFields";
import { HiddenPill, Thumb } from "@/components/admin/managed/FormParts";
import { ModuleForm, TextRow, useModuleForm } from "@/components/admin/managed/ModuleForm";
import { ManagedRows } from "@/components/admin/managed/ManagedRows";
import { useToast } from "@/components/ui/Toast";
import type { ClientRow } from "@/server/repositories/managed-admin";
import { settled } from "@/lib/result";

/**
 * `/admin/clients` — the logos on the home page's client wall.
 *
 * Drop several logos at once; each becomes a client named after its file, to
 * be renamed afterwards. The name is also the logo's alt text on the website.
 */
export function ClientsManager({
  clients,
  canEdit,
  canUpload,
  canUploadSvg,
}: {
  clients: readonly ClientRow[];
  canEdit: boolean;
  canUpload: boolean;
  canUploadSvg: boolean;
}) {
  const router = useRouter();
  const toast = useToast();

  return (
    <div className="flex flex-col gap-6">
      {canEdit && canUpload ? (
        <BulkImageUpload
          folder="clients"
          max={40}
          allowSvg={canUploadSvg}
          title="Add client logos"
          onUploaded={async (items) => {
            const result = await settled(() =>
              addClientLogos({
                items: items.map((item) => ({
                  // The longest name a client may have; a long file name must
                  // not cost the logos dropped with it.
                  name: item.label.slice(0, 60).trim() || "Client",
                  logoMediaId: item.mediaId,
                })),
              }),
            );
            if (!result.ok) {
              toast(result.error, "error");
              return;
            }
            toast(
              `Added ${result.data.added} client${result.data.added === 1 ? "" : "s"}. Rename them below.`,
            );
            router.refresh();
          }}
        />
      ) : canEdit ? (
        <p className="text-sm text-ink-3">
          Your account cannot upload files, so logos cannot be added.
        </p>
      ) : null}

      {clients.length === 0 ? (
        <p className="text-sm text-ink-2">No clients yet.</p>
      ) : (
        <ManagedRows
          rows={clients}
          label="Clients, in display order"
          canEdit={canEdit}
          nameOf={(row) => row.name}
          editTitle="Edit client"
          onReorder={(ids) => saveClientOrder({ ids })}
          onDelete={(id) => removeClient({ id })}
          searchText={(row) => `${row.name} ${row.websiteUrl ?? ""}`}
          summary={(row) => (
            <div className="flex min-w-0 items-center gap-3">
              <Thumb src={row.logoSrc} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium text-ink">{row.name}</span>
                <span className="truncate text-xs text-ink-3">/clients/{row.slug}</span>
              </span>
              {row.isVisible ? null : <HiddenPill />}
            </div>
          )}
          editor={(row, done) => (
            <ClientForm row={row} canUpload={canUpload} canUploadSvg={canUploadSvg} done={done} />
          )}
        />
      )}
    </div>
  );
}

function ClientForm({
  row,
  canUpload,
  canUploadSvg,
  done,
}: {
  row: ClientRow;
  canUpload: boolean;
  canUploadSvg: boolean;
  done: () => void;
}) {
  const form = useModuleForm(done);
  const entry = useEntry({ ...row, title: row.name, imageMediaId: row.logoMediaId });
  const [websiteUrl, setWebsiteUrl] = useState(row.websiteUrl ?? "");

  return (
    <ModuleForm
      form={form}
      submitLabel="Save client"
      onSubmit={() => {
        const {
          title,
          imageMediaId,
          imageAlt: _alt,
          showOnHome: _home,
          category: _category,
          subtitle: _subtitle,
          ...values
        } = entry.values;
        void form.save(
          () =>
            saveClient({
              id: row.id,
              name: title,
              logoMediaId: imageMediaId,
              websiteUrl: websiteUrl.trim() ? websiteUrl : null,
              ...values,
            }),
          "Client saved.",
        );
      }}
    >
      <EntryFields
        id={`client-${row.id}`}
        noun="client"
        base="/clients/"
        isNew={false}
        entry={entry}
        errorOf={form.errorOf}
        canUpload={canUpload}
        titleLabel="Name"
        titleField="name"
        titleMax={60}
        image={{
          label: "Logo",
          help: "The name is used as its description.",
          folder: "clients",
          allowSvg: canUploadSvg,
          described: false,
        }}
        extra={
          <TextRow
            id={`client-${row.id}-site`}
            label="Website"
            max={255}
            value={websiteUrl}
            onChange={setWebsiteUrl}
            placeholder="https://example.com"
            help="Optional. Linked from the client's own page."
            error={form.errorOf("websiteUrl")}
          />
        }
      />
    </ModuleForm>
  );
}
