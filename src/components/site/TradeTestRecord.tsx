import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * A trade-test record, drawn as the document it actually is.
 *
 * This is the second hero slide's bright element. It shows the thing the copy
 * claims — that every worker is tested against the employer's criteria before
 * travel — rather than illustrating it with a stock photograph.
 *
 * Built in markup rather than as an image so the text stays selectable, scales
 * cleanly and carries no download cost.
 */
const CHECKS = [
  { label: "Root run, 6G position", result: "Pass" },
  { label: "Hot pass and capping", result: "Pass" },
  { label: "Visual weld inspection", result: "Pass" },
  { label: "Bend test, face and root", result: "Pass" },
] as const;

export function TradeTestRecord({ className }: { className?: string | undefined }) {
  return (
    <figure
      className={cx("rounded-lg border border-paper/15 bg-paper/5 p-5 sm:p-6", className)}
      aria-label="Example trade test record showing four passed checks"
    >
      <div className="flex items-start justify-between gap-4 border-b border-paper/15 pb-4">
        <div>
          <span className="block text-label text-paper/70">Trade test record</span>
          <span className="mt-1 block text-lg font-medium text-paper">
            Welder &mdash; 6G certified
          </span>
        </div>
        <span className="rounded-xs border border-brand-on-band/40 px-2 py-1 text-code text-brand-on-band">
          Verified
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        {[
          ["Reference", "TT-2026-0418"],
          ["Assessed", "Dhaka centre"],
          ["Witnessed by", "Employer QC"],
          ["Valid until", "Apr 2027"],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-code text-paper/70">{label}</dt>
            <dd className="mt-0.5 text-sm text-paper">{value}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-5 flex flex-col gap-2.5 border-t border-paper/15 pt-4">
        {CHECKS.map((check) => (
          <li key={check.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5 text-sm text-paper/80">
              <Icon name="checkCircle" size="sm" decorative className="text-brand-on-band" />
              {check.label}
            </span>
            <span className="text-code text-brand-on-band">{check.result}</span>
          </li>
        ))}
      </ul>

      <figcaption className="mt-5 text-xs text-paper/70">
        Illustrative record. Real test sheets are issued per candidate and shared with the employer.
      </figcaption>
    </figure>
  );
}
