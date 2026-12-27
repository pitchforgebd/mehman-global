"use client";

import { useModalDialog } from "@/components/ui/use-modal-dialog";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * Full-height side drawer for the mobile menu — docs/03 section 2.
 *
 * Same native <dialog> foundation as Dialog (D-022), so the focus trap and Esc
 * handling are the browser's. The panel slides from the right on transform and
 * opacity only (docs/09 section 8) and is disabled under reduced motion by the
 * global rule in globals.css.
 */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string | undefined;
}) {
  const { ref, dismissProps } = useModalDialog({ open, onClose });

  return (
    <dialog
      ref={ref}
      aria-label={title}
      {...dismissProps}
      className={cx(
        "m-0 ml-auto h-dvh max-h-dvh w-full max-w-sm bg-paper p-0 text-ink",
        "backdrop:bg-ink/60 open:flex open:flex-col",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-4 border-b-[3px] border-sun px-5 py-4">
        <span className="text-[1.1rem] font-bold text-ink">{title}</span>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="-m-2 rounded-xs p-2 text-ink-3 transition-colors duration-(--dur-fast) hover:text-ink"
        >
          <Icon name="close" size="md" label="Close menu" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-2">{children}</div>

      {footer ? <div className="border-t border-rule px-5 py-4">{footer}</div> : null}
    </dialog>
  );
}
