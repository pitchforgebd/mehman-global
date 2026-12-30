import type { LeadFile } from "@/server/repositories/lead-files";

/** What came with the lead, each opening in a tab of its own. */
export function LeadFiles({ files }: { files: readonly LeadFile[] }) {
  if (files.length === 0) return null;
  return (
    <section className="rounded-md border border-rule bg-paper p-4">
      <h2 className="mb-3 text-sm font-medium text-ink">Files sent with it</h2>
      <ul className="flex flex-col gap-2 text-sm">
        {files.map((file) => (
          <li key={file.id}>
            <a
              href={`/api/private/${file.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand underline underline-offset-4 hover:no-underline"
            >
              {file.label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
