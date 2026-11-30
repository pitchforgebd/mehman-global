import { Logo } from "@/components/site/Logo";
import { DataLabel } from "@/components/ui/DataLabel";
import { cx } from "@/lib/cx";

/**
 * The frame every sign-in screen sits in — docs/06 section 4, docs/09.
 *
 * Not a centred card on a wash. The agency's visual language is logistics
 * paperwork, so this is a **sheet with a stub**: a narrow left column carrying
 * the mark, the licence reference and one line saying where you are, and a
 * wider right column holding the form. That is the shape of the documents this
 * office works with all day, and it is the one layout here that another
 * product could not take unchanged.
 *
 * The richness is in the type and the hairlines. No illustration and no
 * photograph: an admin sign-in is seen daily by four people who want to get
 * past it, and a picture there is decoration that costs a request.
 *
 * On a phone the stub becomes a header above the form, in reading order.
 */
export function AuthSheet({
  title,
  intro,
  reference,
  children,
  footer,
}: {
  title: string;
  /** One sentence. What this screen is for, not a welcome. */
  intro: string;
  /** The stub's mono line — which step of which process this is. */
  reference: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main
      id="main"
      className="flex min-h-dvh flex-col items-center justify-center bg-paper-2 px-4 py-12 sm:px-6"
    >
      <div className="w-full max-w-4xl overflow-hidden rounded-lg border border-rule bg-paper shadow-(--shadow-paper)">
        <div className="grid md:grid-cols-[17rem_1fr]">
          {/* The stub. A hairline on the shared edge, which is a border on one
              side only so the two columns read as one sheet rather than two
              cards. */}
          <div className="flex flex-col gap-6 border-b border-rule bg-paper-2 p-6 md:border-r md:border-b-0 md:p-8">
            {/* `Logo` is the link. Wrapping it in another one nests an
                anchor inside an anchor, which is invalid HTML — the parser
                hoists the inner one out, the DOM stops matching what React
                rendered, and hydration fails with React #418. The whole form
                then has no JavaScript attached and the submit button does
                nothing, which is how this was found. */}
            <Logo showWordmark className="w-fit" />

            <div className="flex flex-col gap-3">
              <DataLabel>Administration</DataLabel>
              <p className="text-sm text-ink-2">{intro}</p>
            </div>

            <div className="mt-auto flex flex-col gap-1 border-t border-rule pt-4">
              <span className="font-mono text-xs text-ink-3 tabular-nums">{reference}</span>
              <span className="font-mono text-xs text-ink-3 tabular-nums">
                Govt. licence RL-2337
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-6 p-6 md:p-8">
            <h1 className="text-display-sm text-ink">{title}</h1>
            {children}
          </div>
        </div>
      </div>

      {footer ? <div className="mt-6 text-sm text-ink-3">{footer}</div> : null}
    </main>
  );
}

/**
 * The message strip above a form.
 *
 * `role="alert"` so a screen reader hears a failed sign-in: the message appears
 * after a submit, and without it the only thing announced is that the button
 * stopped being busy.
 */
export function AuthNotice({
  tone,
  children,
}: {
  tone: "error" | "info";
  children: React.ReactNode;
}) {
  return (
    <p
      role="alert"
      className={cx(
        "rounded-sm border-l-2 bg-paper-2 px-4 py-3 text-sm",
        tone === "error" ? "border-danger text-ink" : "border-brand text-ink-2",
      )}
    >
      {children}
    </p>
  );
}
