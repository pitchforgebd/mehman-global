import type { Metadata } from "next";

import { ServiceOrderList } from "@/components/admin/ServiceOrderList";
import { EmptyState, PageHeader } from "@/components/admin/Shell";
import { ButtonLink } from "@/components/ui/Button";
import { requireScreen } from "@/server/auth/guards";
import { listServicePages } from "@/server/repositories/pages";

export const instant = false;

export const metadata: Metadata = { title: "Services" };

/**
 * `/admin/services` — docs/06 section 1: "service order, icons, summaries
 * (shortcut over service pages)."
 *
 * A service *is* a page with `isServicePage: true` (the Settings tab's own
 * checkbox), not a second content type — so this screen is a filtered,
 * reorderable view of the same pages list, and every field it shows is
 * edited back on that page's own Settings tab rather than here. Drag to
 * reorder; nothing else is editable on this screen.
 */
export default async function ServicesPage() {
  await requireScreen("pages:view");
  const services = await listServicePages();

  return (
    <>
      <PageHeader
        title="Services"
        description="The order, icon and summary service pages show on the public site. Edit the page itself to change which one is a service, or its icon and summary."
      />

      {services.length === 0 ? (
        <EmptyState
          title="No service pages yet"
          description={
            'Open a page’s Settings tab and tick "List this page in the services manager."'
          }
          icon="suitcase"
          action={<ButtonLink href="/admin/pages">Go to Pages</ButtonLink>}
        />
      ) : (
        <ServiceOrderList services={services} />
      )}
    </>
  );
}
