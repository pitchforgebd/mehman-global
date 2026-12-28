"use client";

import NextLink from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useModalDialog } from "@/components/ui/use-modal-dialog";
import type { WelcomePopupContent } from "@/content/contract";
import { Icon } from "@/icons/Icon";
import { mediaImgProps } from "@/lib/media-url";

/**
 * The picture shown on arriving at the home page (D-168).
 *
 * It opens when a visitor arrives or refreshes, and not when they come back to
 * Home from another page of the site. Coming back is either a client-side
 * navigation, where this document was not loaded at "/", or a full load whose
 * referrer is this site.
 *
 * Nothing is in the page until it opens, so it costs a visitor who never sees
 * it one small script and no picture.
 */
const OPEN_DELAY_MS = 600;
let seenInThisDocument = false;

function isArrival(): boolean {
  if (seenInThisDocument) return false;
  const entry = performance.getEntriesByType("navigation")[0] as
    PerformanceNavigationTiming | undefined;
  if (entry && new URL(entry.name).pathname !== "/") return false;
  if (entry?.type === "reload") return true;
  if (entry?.type === "back_forward") return false;
  return !document.referrer || new URL(document.referrer).origin !== window.location.origin;
}

export function WelcomePopup({ popup }: { popup: WelcomePopupContent }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const arrival = isArrival();
    if (!arrival || window.location.hash) return;
    const timer = window.setTimeout(() => {
      seenInThisDocument = true;
      if (popup.endsAt && Date.parse(popup.endsAt) <= Date.now()) return;
      // Whatever the visitor opened first wins.
      if (document.querySelector("dialog[open]")) return;
      setOpen(true);
    }, OPEN_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [popup.endsAt]);

  return open ? <PopupDialog popup={popup} onClose={close} /> : null;
}

function PopupDialog({ popup, onClose }: { popup: WelcomePopupContent; onClose: () => void }) {
  const { ref, dismissProps } = useModalDialog({ open: true, onClose });
  const desktop = mediaImgProps(popup.desktop);
  const mobile = popup.mobile ? mediaImgProps(popup.mobile) : null;

  const picture = (
    <picture>
      {mobile ? (
        <source
          media="(max-width: 799px)"
          srcSet={mobile.srcSet ?? mobile.src}
          sizes="94vw"
          width={960}
          height={1200}
        />
      ) : null}
      <img
        {...desktop}
        sizes="(min-width: 1200px) 1120px, 94vw"
        width={1600}
        height={960}
        alt={popup.alt}
        className="block h-auto w-full rounded-lg"
      />
    </picture>
  );

  return (
    <dialog
      ref={ref}
      aria-label={popup.alt}
      {...dismissProps}
      className="welcome-popup m-auto overflow-visible bg-transparent p-0 backdrop:bg-ink/70"
      data-tall={mobile ? "" : undefined}
    >
      {popup.link ? (
        <NextLink href={popup.link} onClick={() => ref.current?.close()} className="block">
          {picture}
        </NextLink>
      ) : (
        picture
      )}
      <button
        type="button"
        onClick={() => ref.current?.close()}
        className="absolute top-2.5 right-2.5 grid size-13 place-items-center rounded-full bg-paper text-ink shadow-(--shadow-lift) transition-colors duration-(--dur-fast) hover:bg-sun"
      >
        <Icon name="close" size="md" label="Close" />
      </button>
    </dialog>
  );
}
