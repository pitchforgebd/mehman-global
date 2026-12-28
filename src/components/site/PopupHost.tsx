"use client";

import { lazy, Suspense, useCallback, useEffect, useState } from "react";

import { Dialog } from "@/components/ui/Dialog";
import { FormFrame, type FormContact } from "@/forms/FormFrame";

/**
 * The two conversion popups — docs/10 section 7.
 *
 * It listens rather than being wired to each link, because the links are
 * content: `ActionLink` renders any stored `kind: "popup"` link with the real
 * page as its href and a `data-popup` attribute, and this intercepts the
 * click. That means:
 *
 *  - without JavaScript, or in a new tab, the link still works — it goes to
 *    the full form page
 *  - a popup is linkable: `#job-order` and `#submit-cv` open one on load,
 *    which is how a campaign link can point at it
 *  - no form opens by itself. The one thing that does is the welcome picture,
 *    which the owner asked for and switches on and off (`WelcomePopup`, D-168)
 *
 * The form code is lazy: a visitor who never opens a popup never downloads
 * react-hook-form.
 */
const QuickJobDemandForm = lazy(() =>
  import("@/forms/ShortForms").then((module) => ({ default: module.QuickJobDemandForm })),
);
const CandidateCvForm = lazy(() =>
  import("@/forms/ShortForms").then((module) => ({ default: module.CandidateCvForm })),
);

type Popup = "job-order" | "cv";

const HASHES: Record<string, Popup> = {
  "#job-order": "job-order",
  "#submit-cv": "cv",
};

export type PopupCopy = {
  jobOrder: { title: string; description: string };
  cv: { title: string; description: string };
};

export function PopupHost({
  popups,
  trades,
  countries,
  contact,
}: {
  popups: PopupCopy;
  /** What the CV form offers under "Trade" and "Preferred country". */
  trades: readonly string[];
  countries: readonly string[];
  contact: FormContact;
}) {
  const [open, setOpen] = useState<Popup | null>(null);
  const copy = { "job-order": popups.jobOrder, cv: popups.cv } as const;

  const close = useCallback(() => {
    setOpen(null);
    if (window.location.hash in HASHES) {
      // Clear the hash so closing does not leave a URL that reopens on reload.
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    const fromHash = () => {
      const match = HASHES[window.location.hash];
      if (match) setOpen(match);
    };
    fromHash();

    const onClick = (event: MouseEvent) => {
      // Let the browser handle anything that is not a plain left click: a
      // middle click or ctrl-click should open the fallback page in a tab.
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const trigger = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-popup]");
      const kind = trigger?.dataset["popup"];
      if (kind !== "job-order" && kind !== "cv") return;

      event.preventDefault();
      setOpen(kind);
    };

    // Capture phase, on window: Next's <Link> calls preventDefault in its own
    // click handler to navigate on the client, so by the bubble phase every
    // internal link already looks "handled". Intercepting first, and calling
    // preventDefault ourselves, is also what makes <Link> stand down.
    window.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", fromHash);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", fromHash);
    };
  }, []);

  if (!open) return null;

  return (
    <Dialog open onClose={close} title={copy[open].title} description={copy[open].description}>
      <FormFrame contact={contact}>
        <Suspense fallback={<p className="py-6 text-sm text-ink-3">Loading the form…</p>}>
          {open === "job-order" ? (
            <QuickJobDemandForm />
          ) : (
            <CandidateCvForm inPopup trades={trades} countries={countries} />
          )}
        </Suspense>
      </FormFrame>
    </Dialog>
  );
}
