import { Logo } from "@/components/site/Logo";

/**
 * Rendered instead of the whole public site while `maintenance.enabled` is
 * on — Phase 9a. A signed-in admin never sees this (`site-layout.tsx`); every
 * other visitor, on every public route, does.
 *
 * One centred block, no gradients or filler (docs/09): the mark, a heading
 * and the configured message. Nothing else, because there is nothing else to
 * do here.
 */
export function MaintenancePage({ siteName, message }: { siteName: string; message: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-paper px-6 text-center">
      <Logo showWordmark={false} siteName={siteName} href={null} size="lg" />
      <div className="flex max-w-md flex-col gap-2">
        <h1 className="text-h2 text-ink">Back shortly</h1>
        <p className="text-sm text-ink-2">
          {message || `${siteName} is undergoing scheduled maintenance. Please check back soon.`}
        </p>
      </div>
    </main>
  );
}
