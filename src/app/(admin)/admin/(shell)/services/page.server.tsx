import type { Metadata } from "next";

import { NewServiceForm } from "@/components/admin/NewServiceForm";
import { ServiceOrderList } from "@/components/admin/ServiceOrderList";
import { EmptyState, PageHeader } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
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
  const user = await requireScreen("pages:view");
  const services = await listServicePages();
  const canCreate = can(user, "pages:create");

  return (
    <>
      <PageHeader
        title="Services"
        description="The order, icon and summary service pages show on the public site. Edit the page itself to change its icon and summary, or drag to reorder."
        {...(canCreate ? { actions: <NewServiceForm /> } : {})}
      />

      {services.length === 0 ? (
        <EmptyState
          title="No service pages yet"
          description={
            canCreate
              ? 'Add one below, or open an existing page\'s Settings tab and tick "List this page in the services manager."'
              : 'Ask someone with permission to add one, or to tick "List this page in the services manager" on an existing page.'
          }
          icon="suitcase"
          {...(canCreate ? { action: <NewServiceForm /> } : {})}
        />
      ) : (
        <ServiceOrderList services={services} />
      )}
    </>
  );
}
