"use client";

import { useModalDialog } from "@/components/ui/use-modal-dialog";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * Modal built on the native <dialog> element — D-022.
 *
 * showModal() gives us the focus trap, Esc handling, the top layer and
 * ::backdrop from the browser, which is both smaller and more correct than a
 * hand-rolled trap. What the platform does not do is lock background scroll or
 * reliably return focus across React re-renders, so this component adds those
 * two things and nothing else.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string | undefined;
}) {
  const { ref, dismissProps } = useModalDialog({ open, onClose });

  const sizes = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      {...(description ? { "aria-describedby": "dialog-description" } : {})}
      {...dismissProps}
      className={cx(
        "m-auto w-[calc(100%-2rem)] rounded-md bg-paper p-0 text-ink",
        "backdrop:bg-ink/60 open:flex open:flex-col",
        sizes[size],
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-rule p-5 md:p-6">
        <div className="flex flex-col gap-1">
          <h2 id="dialog-title" className="text-h3">
            {title}
          </h2>
          {description ? (
            <p id="dialog-description" className="text-sm text-ink-2">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="-m-1 rounded-xs p-1 text-ink-3 transition-colors duration-(--dur-fast) hover:text-ink"
        >
          <Icon name="close" size="md" label="Close dialog" />
        </button>
      </div>

      <div className="overflow-y-auto p-5 md:p-6">{children}</div>

      {footer ? <div className="border-t border-rule p-5 md:p-6">{footer}</div> : null}
    </dialog>
  );
}
