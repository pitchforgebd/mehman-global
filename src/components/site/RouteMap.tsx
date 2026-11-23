import { cx } from "@/lib/cx";

/**
 * The route map — the one bright element on the home page.
 *
 * An abstract departures chart, not a geographic map: we have no map data and a
 * fake coastline would be a lie. What is true is the direction of travel, so the
 * Gulf corridors fan west from Dhaka and Kuala Lumpur sits south-east, which is
 * where those places actually are relative to DAC.
 *
 * Server component. No JavaScript, no glow, thin solid strokes only.
 */
export type Destination = {
  code: string;
  city: string;
  country: string;
  /** Position in the 600x440 viewBox. */
  x: number;
  y: number;
  /** Which side the label sits on, so nothing collides with the arcs. */
  side: "left" | "right";
};

const ORIGIN = { code: "DAC", city: "Dhaka", x: 398, y: 214 };

export const DESTINATIONS: Destination[] = [
  { code: "KWI", city: "Kuwait City", country: "Kuwait", x: 96, y: 86, side: "left" },
  { code: "DXB", city: "Dubai", country: "UAE", x: 168, y: 136, side: "left" },
  { code: "RUH", city: "Riyadh", country: "Saudi Arabia", x: 78, y: 170, side: "left" },
  { code: "DOH", city: "Doha", country: "Qatar", x: 150, y: 214, side: "left" },
  { code: "MCT", city: "Muscat", country: "Oman", x: 196, y: 286, side: "left" },
  { code: "KUL", city: "Kuala Lumpur", country: "Malaysia", x: 470, y: 368, side: "right" },
];

/** A quadratic arc that bows away from the straight line, like a flight path. */
function arcPath(toX: number, toY: number): string {
  const midX = (ORIGIN.x + toX) / 2;
  const midY = (ORIGIN.y + toY) / 2;
  // Perpendicular offset, scaled by distance so long routes bow more.
  const dx = toX - ORIGIN.x;
  const dy = toY - ORIGIN.y;
  const distance = Math.hypot(dx, dy);
  const bow = distance * 0.16;
  const normalX = -dy / distance;
  const normalY = dx / distance;
  const controlX = midX + normalX * bow;
  const controlY = midY + normalY * bow;
  return `M ${ORIGIN.x} ${ORIGIN.y} Q ${controlX.toFixed(1)} ${controlY.toFixed(1)} ${toX} ${toY}`;
}

export function RouteMap({ className }: { className?: string | undefined }) {
  return (
    <figure className={cx("relative", className)}>
      <svg
        viewBox="0 0 600 440"
        role="img"
        aria-labelledby="routemap-title routemap-desc"
        className="h-auto w-full"
      >
        <title id="routemap-title">Deployment corridors from Dhaka</title>
        <desc id="routemap-desc">
          Routes from Dhaka to {DESTINATIONS.map((d) => d.city).join(", ")}.
        </desc>

        {/* Graticule — map furniture, kept almost invisible so the arcs lead. */}
        <g stroke="currentColor" strokeWidth="1" opacity="0.07">
          {[88, 176, 264, 352].map((y) => (
            <line key={y} x1="0" y1={y} x2="600" y2={y} />
          ))}
          {[120, 240, 360, 480].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="440" />
          ))}
        </g>

        {/* Corridors */}
        <g fill="none" stroke="var(--color-accent-bright)" strokeLinecap="round">
          {DESTINATIONS.map((destination) => (
            <path
              key={destination.code}
              d={arcPath(destination.x, destination.y)}
              strokeWidth="1.5"
              opacity="0.85"
            />
          ))}
        </g>

        {/* Destination nodes */}
        <g>
          {DESTINATIONS.map((destination) => {
            const anchor = destination.side === "left" ? "end" : "start";
            const labelX = destination.side === "left" ? destination.x - 14 : destination.x + 14;
            return (
              <g key={destination.code}>
                <circle
                  cx={destination.x}
                  cy={destination.y}
                  r="3.5"
                  fill="var(--color-accent-bright)"
                />
                <text
                  x={labelX}
                  y={destination.y - 3}
                  textAnchor={anchor}
                  className="fill-paper font-mono text-[13px] tracking-[0.08em]"
                >
                  {destination.code}
                </text>
                <text
                  x={labelX}
                  y={destination.y + 13}
                  textAnchor={anchor}
                  className="fill-paper/55 font-sans text-[12px]"
                >
                  {destination.city}
                </text>
              </g>
            );
          })}
        </g>

        {/* Origin, marked differently because it is the one fixed point */}
        <g>
          <circle
            cx={ORIGIN.x}
            cy={ORIGIN.y}
            r="9"
            fill="none"
            stroke="var(--color-brand-bright)"
            strokeWidth="1.5"
          />
          <circle cx={ORIGIN.x} cy={ORIGIN.y} r="4" fill="var(--color-brand-bright)" />
          <text
            x={ORIGIN.x}
            y={ORIGIN.y - 22}
            textAnchor="middle"
            className="fill-paper font-mono text-[14px] tracking-[0.08em]"
          >
            {ORIGIN.code}
          </text>
          <text
            x={ORIGIN.x}
            y={ORIGIN.y + 30}
            textAnchor="middle"
            className="fill-paper/55 font-sans text-[12px]"
          >
            {ORIGIN.city}
          </text>
        </g>
      </svg>
    </figure>
  );
}
