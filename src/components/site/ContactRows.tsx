import { Icon } from "@/icons/Icon";
import type { PublicSettings } from "@/content/contract";

/**
 * Phone, email and hours beside a form. The values come from settings, so a
 * number is written down once (D-057).
 *
 * dt and dd sit directly inside each div, which is the only wrapper a `<dl>`
 * allows; nesting them deeper fails axe's dlitem rule.
 */
export function ContactRows({
  contact,
  showHours = true,
}: {
  contact: PublicSettings["contact"];
  showHours?: boolean;
}) {
  const rows = [
    {
      icon: "phone",
      label: "Give us a call",
      value: contact.phone,
      href: `tel:${contact.phone.replace(/\s+/g, "")}`,
    },
    {
      icon: "email",
      label: "Send us mail",
      value: contact.email,
      href: `mailto:${contact.email}`,
    },
    ...(showHours
      ? [{ icon: "duration", label: "Office hours", value: contact.hours, href: null } as const]
      : []),
  ] as const;

  return (
    <dl className="w-full border-t border-ink/12 [[data-theme='inverse']_&]:border-paper/20">
      {rows.map((row) => (
        <div
          key={row.label}
          className="relative flex min-h-[5.25rem] flex-col justify-center border-b border-ink/12 py-[1.125rem] pl-16 [[data-theme='inverse']_&]:border-paper/20"
        >
          <dt className="text-[0.98rem] text-ink-2 [[data-theme='inverse']_&]:text-paper/75">
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-0 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-brand-band text-sun [[data-theme='inverse']_&]:bg-band-2"
            >
              <Icon name={row.icon} size="lg" decorative />
            </span>
            {row.label}
          </dt>
          <dd className="text-[1.14rem] font-[650] wrap-anywhere">
            {row.href ? (
              <a
                href={row.href}
                className="transition-colors duration-(--dur-fast) hover:text-brand-deep [[data-theme='inverse']_&]:hover:text-sun"
              >
                {row.value}
              </a>
            ) : (
              row.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
