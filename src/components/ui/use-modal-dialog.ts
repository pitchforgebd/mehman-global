"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Shared behaviour for every native <dialog> overlay — D-022.
 *
 * showModal() gives us the focus trap, Esc handling, the top layer and
 * ::backdrop for free. What the platform does not do is lock background scroll
 * or reliably return focus to whatever opened the dialog, so this hook adds
 * exactly those two things, once, for Dialog, Drawer and Lightbox.
 *
 * On focus return and Safari: WebKit does not focus a <button> when it is
 * clicked, so after a click `document.activeElement` is <body> and there is no
 * previously-focused element to return to. That is deliberate platform
 * behaviour rather than a defect here, and it does not affect WCAG 2.4.3: a
 * keyboard user reaches the control with Tab first (buttons are in Safari's tab
 * order even though links are not), which makes the capture below work.
 * Verified on mobile WebKit — focus, Enter, Escape restores correctly.
 */
export type ModalDialog = {
  ref: React.RefObject<HTMLDialogElement | null>;
  /** Esc and backdrop-click both dismiss through the element's own close(). */
  dismissProps: {
    onCancel: (event: React.SyntheticEvent<HTMLDialogElement>) => void;
    onClick: (event: React.MouseEvent<HTMLDialogElement>) => void;
  };
};

export function useModalDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}): ModalDialog {
  const ref = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<Element | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (open && !node.open) {
      const active = document.activeElement;
      openerRef.current =
        active && active !== document.body && active !== document.documentElement ? active : null;
      node.showModal();
      document.body.style.overflow = "hidden";
    } else if (!open && node.open) {
      node.close();
    }
  }, [open]);

  const restore = useCallback(() => {
    document.body.style.overflow = "";
    const opener = openerRef.current;
    openerRef.current = null;
    if (!(opener instanceof HTMLElement)) return;

    // Deferred by a frame on purpose: WebKit runs its own focus handling after
    // the `close` event and blanks focus to <body>, so focusing synchronously
    // here would be undone.
    requestAnimationFrame(() => {
      if (opener.isConnected) opener.focus();
    });
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // The browser also fires `close` when Esc is pressed, which React does not
    // know about, so restoring here covers both paths.
    const handleClose = () => {
      restore();
      onClose();
    };

    node.addEventListener("close", handleClose);
    return () => {
      node.removeEventListener("close", handleClose);
      document.body.style.overflow = "";
    };
  }, [onClose, restore]);

  // Built here rather than in a helper the component calls with the ref:
  // passing a ref to a function during render trips react-hooks/refs, and the
  // hook already owns the ref so the handlers can simply close over it.
  const onCancel = useCallback((event: React.SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    ref.current?.close();
  }, []);

  const onClick = useCallback((event: React.MouseEvent<HTMLDialogElement>) => {
    // The dialog element fills the viewport, so a click whose target is the
    // dialog itself landed outside the panel.
    if (event.target === ref.current) ref.current.close();
  }, []);

  return { ref, dismissProps: { onCancel, onClick } };
}
