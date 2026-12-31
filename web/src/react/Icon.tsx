import { type CSSProperties, memo, type ReactNode } from "react";
import type { IconName, Icon as IconSource, Stroke } from "../core/types.ts";
import { icons } from "../generated/icons.ts";

const on = (cx: number, cy: number, r: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${+(cx + Math.sin(angle) * r).toFixed(3)} ${+(cy - Math.cos(angle) * r).toFixed(3)}`;
};

/** Degrees are clockwise from the top. */
export function arcPath(cx: number, cy: number, r: number, from: number, to: number): string {
  if (to - from >= 359.99) {
    return `M${on(cx, cy, r, from)}A${r} ${r} 0 0 1 ${on(cx, cy, r, from + 180)}A${r} ${r} 0 0 1 ${on(cx, cy, r, from)}`;
  }
  return `M${on(cx, cy, r, from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${on(cx, cy, r, to)}`;
}

/** An icon as paths: lines, wide lines that fill a shape, and dots. */
export function drawing(strokes: readonly Stroke[]): { thin: string; wide: string; dots: (readonly [number, number, number])[] } {
  let thin = "";
  let wide = "";
  const dots: (readonly [number, number, number])[] = [];
  for (const stroke of strokes) {
    if ("dot" in stroke) {
      dots.push(stroke.dot);
      continue;
    }
    const path = "arc" in stroke ? arcPath(...stroke.arc) : `M${stroke.line.map((point) => point.join(" ")).join("L")}`;
    if (stroke.wide) {
      wide += path;
    } else {
      thin += path;
    }
  }
  return { thin, wide, dots };
}

export interface IconProps {
  icon: IconSource;
  /** In the kit's units, of which the shorter side of a screen has 466. */
  size?: number;
  weight?: number;
  filled?: boolean;
}

/** One of the kit's icons, in the colour and the stroke of what it is in. */
export const Icon = memo(function Icon({ icon, size = 34, weight = 1, filled = false }: IconProps): ReactNode {
  const strokes: readonly Stroke[] = typeof icon === "string" ? icons[icon as IconName] : icon;
  const { thin, wide, dots } = drawing(strokes);
  return (
    <svg
      className="arx-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ "--size": size, "--weight": weight * (size > 52 ? 1.6 : 1) } as CSSProperties}
    >
      {thin && <path d={thin} fill={filled ? "currentColor" : "none"} />}
      {wide && <path d={wide} className="arx-icon-wide" />}
      {dots.map(([x, y, r]) => (
        <circle key={`${x}.${y}`} cx={x} cy={y} r={r} />
      ))}
    </svg>
  );
});
