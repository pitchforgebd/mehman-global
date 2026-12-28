"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { addClientLogos, removeClient, saveClient, saveClientOrder } from "@/actions/clients";
import { BulkImageUpload } from "@/components/admin/managed/BulkImageUpload";
import {
  FormButtons,
  FormError,
  HiddenPill,
  Thumb,
  firstError,
} from "@/components/admin/managed/FormParts";
import { ManagedRows } from "@/components/admin/managed/ManagedRows";
import { PageFields, pageFieldsOf } from "@/components/admin/managed/PageFields";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import type { FieldErrors } from "@/lib/result";
import type { ClientRow } from "@/server/repositories/managed-admin";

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
            const result = await addClientLogos({
              items: items.map((item) => ({
                name: item.label || "Client",
                logoMediaId: item.mediaId,
              })),
            });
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
  const toast = useToast();
  const [name, setName] = useState(row.name);
  const [logoMediaId, setLogoMediaId] = useState<string | null>(row.logoMediaId);
  const [websiteUrl, setWebsiteUrl] = useState(row.websiteUrl ?? "");
  const [page, setPage] = useState(() => pageFieldsOf(row));
  const [isVisible, setIsVisible] = useState(row.isVisible);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors | undefined>(undefined);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await saveClient({
      id: row.id,
      name,
      logoMediaId,
      websiteUrl: websiteUrl.trim() ? websiteUrl : null,
      ...page,
      isVisible,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors);
      return;
    }
    toast("Client saved.");
    done();
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-6">
      <Field
        id={`client-name-${row.id}`}
        label="Name"
        required
        help="Also the logo's alt text on the website."
        error={firstError(fieldErrors, "name")}
      >
        {(props) => (
          <Input
            {...props}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
          />
        )}
      </Field>

      <MediaPicker
        id={`client-logo-${row.id}`}
        label="Logo"
        value={logoMediaId}
        onChange={setLogoMediaId}
        canUpload={canUpload}
        allowSvg={canUploadSvg}
        folder="clients"
      />

      <Field
        id={`client-site-${row.id}`}
        label="Website"
        help="Optional. Linked from the client's own page."
        error={firstError(fieldErrors, "websiteUrl")}
      >
        {(props) => (
          <Input
            {...props}
            value={websiteUrl}
            onChange={(event) => setWebsiteUrl(event.target.value)}
            placeholder="https://example.com"
            inputMode="url"
            autoComplete="off"
          />
        )}
      </Field>

      <PageFields
        canUpload={canUpload}
        id={`client-${row.id}`}
        base="/clients/"
        values={page}
        onChange={setPage}
        errorOf={(name) => firstError(fieldErrors, name)}
      />

      <Checkbox
        id={`client-visible-${row.id}`}
        label="Show this client on the website"
        checked={isVisible}
        onChange={(event) => setIsVisible(event.target.checked)}
      />

      <FormError message={error} />
      <FormButtons pending={pending} submitLabel="Save client" />
    </form>
  );
}
