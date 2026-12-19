import Link from "next/link";

import { Icon } from "@/icons/Icon";
import type { ShownOnPage } from "@/server/repositories/managed-admin";

/**
 * Says whether anything on the website is showing this screen's list.
 *
 * Shown above Gallery, Videos, Clients and Licences & certificates. Without it
 * an editor can add a dozen photographs, see them in the admin, and find the
 * website unchanged with no hint that a page has to be set to read them.
 */
export function ShownOn({
  pages,
  screen,
  sectionName,
}: {
  pages: readonly ShownOnPage[];
  /** What the screen is called in a section's source choice. */
  screen: string;
  sectionName: string;
}) {
  if (pages.length === 0) {
    return (
      <div className="mb-6 flex gap-3 rounded-sm border-l-2 border-danger bg-paper px-4 py-3 text-sm text-ink">
        <Icon name="warning" size="sm" decorative className="mt-0.5 shrink-0 text-danger" />
        <p className="measure">
          <strong className="font-medium">Not on the website yet.</strong> No published page shows
          this list. Open{" "}
          <Link href="/admin/pages" className="underline underline-offset-4">
            Pages
          </Link>
          , choose the page it belongs on, add an “{sectionName}” section, set{" "}
          <em>Where the items come from</em> to “The {screen} screen”, then publish.
        </p>
      </div>
    );
  }

  return (
    <p className="mb-6 text-sm text-ink-2">
      Shown on the website at{" "}
      {pages.map((page, index) => (
        <span key={page.id}>
          {index > 0 ? ", " : ""}
          <Link href={`/admin/pages/${page.id}`} className="text-ink underline underline-offset-4">
            {page.title}
          </Link>{" "}
          <span className="text-ink-3">({page.path})</span>
        </span>
      ))}
      .
    </p>
  );
}
