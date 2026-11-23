"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * A minimal toast for the public site. `sonner` stays an admin dependency
 * (docs/02 section 2), so the public bundle does not carry it.
 *
 * Announcements use aria-live="polite" rather than role="alert" so a success
 * message does not interrupt whatever the user is reading.
 */
type Toast = { id: number; message: string; tone: "success" | "error" };

const ToastContext = createContext<((message: string, tone?: Toast["tone"]) => void) | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message, tone }]);
    // Not an in-process timer in the docs/12 section 5 sense: it is per-toast,
    // in the browser, and cleared when the component unmounts with the page.
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 5000);
  }, []);

  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cx(
              "pointer-events-auto flex items-center gap-2 rounded-sm border px-4 py-3 text-sm shadow-(--shadow-paper)",
              toast.tone === "success"
                ? "border-success/30 bg-paper text-ink"
                : "border-danger/40 bg-paper text-danger",
            )}
          >
            <Icon
              name={toast.tone === "success" ? "checkCircle" : "warning"}
              size="sm"
              decorative
            />
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>");
  return context;
}
