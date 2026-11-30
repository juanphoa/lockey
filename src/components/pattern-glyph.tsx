import { CENTERS, VB } from "@/lib/dots";
import { keyColor } from "@/lib/scales";

type Point = { x: number; y: number };

export function PatternGlyph({
  dots,
  ink = 0,
  finger = null,
  className = "h-full w-full",
}: {
  dots: number[];
  ink?: number;
  finger?: Point | null;
  className?: string;
}) {
  const last = dots.length > 0 ? CENTERS[dots[dots.length - 1]] : null;
  const color = keyColor(ink);

  return (
    <svg viewBox={`0 0 ${VB} ${VB}`} className={className} aria-hidden="true">
      {dots.slice(1).map((dot, index) => {
        const from = CENTERS[dots[index]];
        const to = CENTERS[dot];
        return (
          <g key={`${dots[index]}-${dot}`}>
            <line
              x1={from[0]}
              y1={from[1]}
              x2={to[0]}
              y2={to[1]}
              stroke={color}
              strokeWidth={28}
              strokeLinecap="round"
              opacity={0.28}
            />
            <line
              x1={from[0]}
              y1={from[1]}
              x2={to[0]}
              y2={to[1]}
              stroke={color}
              strokeWidth={16}
              strokeLinecap="round"
            />
          </g>
        );
      })}
      {finger && last && (
        <line
          x1={last[0]}
          y1={last[1]}
          x2={finger.x}
          y2={finger.y}
          stroke={color}
          strokeWidth={16}
          strokeLinecap="round"
          opacity={0.55}
        />
      )}
      {CENTERS.map(([x, y], i) => {
        const on = dots.includes(i);
        return (
          <g key={i}>
            {on && <circle cx={x} cy={y} r={34} fill={color} opacity={0.2} />}
            <circle cx={x} cy={y} r={on ? 16 : 11} className={on ? undefined : "fill-dot"} fill={on ? color : undefined} />
          </g>
        );
      })}
    </svg>
  );
}
