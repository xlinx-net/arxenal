import { type CSSProperties, type PointerEvent, type ReactNode, type SVGProps, useEffect, useLayoutEffect, useRef } from "react";
import type { Control, Touch } from "../core/control.ts";
import { isElement } from "../core/dom.ts";
import type { DisabledPart } from "../generated/options.ts";
import { arcPath } from "./Icon.tsx";

export const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");
export const vars = (all: Record<`--${string}`, string | number | undefined>) => all as CSSProperties;

interface NativeRangeProps<O extends object> {
  model: Control<O>;
  stop?: number;
  part?: number;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  text: string;
  onSet: (value: number) => void;
  /** The id of what else there is to say about it. */
  about?: string;
  upright?: boolean;
  tabIndex?: number;
  /** Why this part of it can't be changed now, while others can. */
  off?: DisabledPart | undefined;
}

/**
 * What a keyboard and a screen reader get of something that is drawn: the browser's own range. A screen reader changes it
 * directly, and so do Home, End and the page keys. The arrows go through the dial, which holds it as soon as Tab came here.
 */
export function NativeRange<O extends object>({ model, stop = 0, part = 0, label, value, min, max, step, text, onSet, about, upright = false, tabIndex, off }: NativeRangeProps<O>): ReactNode {
  return (
    <input
      type="range"
      className="arx-native"
      ref={model.stopRef(stop, part)}
      tabIndex={tabIndex}
      aria-label={label || undefined}
      aria-valuetext={text}
      aria-orientation={upright ? "vertical" : undefined}
      aria-describedby={model.describedBy(about)}
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={!model.enabled() || off !== undefined}
      aria-description={off?.why || undefined}
      onChange={(event) => model.usable() && !off && onSet(Number(event.currentTarget.value))}
    />
  );
}

/**
 * A screen reader's own tap comes as a pointer, too, and has neither a size nor a pressure: TalkBack and VoiceOver send such a one, and after it a click. It isn't
 * held for as long as a person means, so what counts of it is the click. A mouse that is down has a pressure of 0.5.
 */
export const isTold = ({ pointerType, pressure, width, height }: PointerEvent<HTMLElement>): boolean => pointerType === "mouse" && pressure === 0 && width <= 1 && height <= 1;

interface PartMarkProps<O extends object> {
  model: Control<O>;
  part: string;
  /** What it lies around: the line that a part goes along, a handle, the bar of an amount, a band, or the row in the middle of a wheel. */
  around: "across" | "upright" | "thumb" | "bar" | "band" | "row";
  style?: CSSProperties;
}
/** The mark that somebody else gave a part which has no place of its own for the dial: `markedPart`. */
export function PartMark<O extends object>({ model, part, around, style }: PartMarkProps<O>): ReactNode {
  const mark = model.partMark(part);
  return mark && <span className="arx-part-mark" data-around={around} data-arx-mark={mark} aria-hidden="true" style={style} />;
}

/** What this finger does is for that element from now on. It may be gone already by the time that somebody asks. */
export function capture(element: Element, pointerId: number): void {
  try {
    element.setPointerCapture?.(pointerId);
  } catch {
    // Its end comes as an event of its own
  }
}

/**
 * What came down on something that has no words to mark marks none beside it either, however far it is dragged. Safari begins with that all the same, at the first text that the
 * pointer comes to. Until this press is over, and nothing else is kept from marking.
 */
function marksNothing(from: Element): void {
  const { userSelect, webkitUserSelect } = getComputedStyle(from); // Safari knows both, and says the truth only in its own
  if (![userSelect, webkitUserSelect].includes("none") || from.matches("input, textarea")) {
    return;
  }
  const over = new AbortController();
  const how = { capture: true, signal: over.signal };
  const page = from.ownerDocument;
  for (const around of new Set([page, from.getRootNode()])) {
    around.addEventListener("selectstart", (event) => event.preventDefault(), how);
  }
  for (const end of ["pointerup", "pointercancel", "pointerdown"]) {
    page.defaultView?.addEventListener(end, () => over.abort(), how);
  }
}

/**
 * Drags on a component. `touch` says whether it takes the drag; until then the page under it can scroll. The click that a
 * browser sends after a drag isn't one.
 */
export function useDrag<O extends object>(model: Control<O>) {
  const from = useRef<{ id: number; x: number; y: number; dragging: boolean } | null>(null);
  const dragged = useRef(false);
  useLayoutEffect(() => {
    model.dragLost = () => {
      const now = from.current;
      if (now) {
        from.current = null; // First, as what comes of it may lead here again
        dragged.current = true; // The click that comes when the finger goes isn't one
        model.touch({ phase: "cancel", x: now.x, y: now.y, dx: 0, dy: 0 });
        model.fingerGone();
      }
    };
    return () => {
      model.dragLost = null;
    };
  }, [model]);
  const at = (event: PointerEvent<HTMLElement>, phase: Touch["phase"]): Touch => ({
    phase,
    x: event.clientX,
    y: event.clientY,
    dx: event.clientX - (from.current?.x ?? event.clientX),
    dy: event.clientY - (from.current?.y ?? event.clientY),
    taken: from.current?.dragging ?? false,
  });
  const end = (event: PointerEvent<HTMLElement>, phase: "up" | "cancel") => {
    const now = from.current;
    if (now?.id !== event.pointerId) {
      return;
    }
    dragged.current = now.dragging;
    const last = at(event, now.dragging ? phase : "cancel");
    from.current = null;
    model.touch(last);
    model.fingerGone(); // From now on it is what the app says
  };
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      dragged.current = false;
      if (!model.usable() || event.button > 0 || !isElement(event.target) || !event.currentTarget.contains(event.target)) {
        return;
      }
      from.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
      if (event.pointerType !== "touch") {
        marksNothing(event.target);
      }
      model.touch(at(event, "down"));
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const now = from.current;
      if (now?.id !== event.pointerId) {
        return;
      }
      if (!model.usable()) {
        end(event, "cancel"); // It was disabled, or something came over it, while the finger was on it
        return;
      }
      const drag = at(event, "drag");
      if (!now.dragging && Math.max(Math.abs(drag.dx), Math.abs(drag.dy)) <= 6) {
        return;
      }
      if (model.onStage.dragged(event.pointerType === "mouse", () => model.touch(drag)) && !now.dragging && from.current === now) {
        now.dragging = true;
        capture(event.currentTarget, event.pointerId);
      }
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => end(event, model.usable() ? "up" : "cancel"),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => end(event, "cancel"),
    onClickCapture: (event: { detail: number; stopPropagation(): void; preventDefault(): void }) => {
      if (dragged.current && event.detail !== 0) {
        dragged.current = false;
        event.stopPropagation();
        event.preventDefault();
      }
    },
  };
}

/** A mouse's wheel turns it, a row at a time. `upIsMore`: as with a number, and not as with what scrolls. `when` says whether it is for this and not for the page. */
export function useScrollWheel<O extends object>(model: Control<O>, pitch: number, when: () => boolean, upIsMore = false): void {
  const now = useRef({ pitch, when });
  useEffect(() => {
    now.current = { pitch, when };
  });
  useEffect(() => {
    const element = model.element;
    if (!element) {
      return;
    }
    let rest = 0;
    const roll = (event: WheelEvent) => {
      if (!model.usable() || !now.current.when()) {
        return;
      }
      event.preventDefault(); // React's own listener couldn't
      rest += event.deltaMode === 0 ? event.deltaY : event.deltaY * now.current.pitch;
      const steps = Math.trunc(rest / now.current.pitch);
      if (steps) {
        rest -= steps * now.current.pitch;
        model.turned(upIsMore ? -steps : steps);
      }
    };
    element.addEventListener("wheel", roll, { passive: false });
    return () => element.removeEventListener("wheel", roll);
  }, [model, upIsMore]);
}

/** Looks again whenever one of these gets another size. `key` says when they may be others. */
export function useSizes(look: () => void, of: () => Iterable<Element | null>, key?: unknown): void {
  const now = useRef({ look, of });
  useLayoutEffect(() => {
    now.current = { look, of };
  });
  useLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const watch = new ResizeObserver(() => now.current.look());
    for (const one of now.current.of()) {
      if (one) {
        watch.observe(one);
      }
    }
    return () => watch.disconnect();
  }, [key]);
}

/** A straight track with a part of it filled, both as fractions. */
export function Track({ from = 0, to, still = false, upright = false }: { from?: number; to: number; still?: boolean; upright?: boolean }): ReactNode {
  return (
    <span className="arx-track" data-arx-upright={upright || undefined} data-arx-gliding={still ? undefined : ""} style={vars({ "--from": Math.min(from, to), "--to": Math.max(from, to) })}>
      <span className="arx-track-fill" />
    </span>
  );
}

interface ArcTrackProps {
  cx: number;
  cy: number;
  /** Its outer edge. */
  radius: number;
  width: number;
  start: number;
  sweep: number;
  from?: number;
  to: number;
  kind: "solid" | "thin" | "segments" | "hatched";
  still?: boolean;
}

/** A track along an arc, in the skin's kind. */
export function ArcTrack({ cx, cy, radius, width, start, sweep, from = 0, to, kind, still = false }: ArcTrackProps): ReactNode {
  const middle = radius - width / 2;
  const [low, high] = [Math.min(from, to), Math.max(from, to)];
  if (kind === "segments") {
    const count = Math.max(6, Math.trunc((2 * Math.PI * radius * sweep) / 360 / 13));
    const last = sweep >= 360 ? count - 1 : count;
    return (
      <g className="arx-arc-segments">
        {Array.from({ length: last + 1 }, (_, i) => {
          const at = i / count;
          const lit = high > low && at >= low - 0.001 && at <= high + 0.001;
          return (
            <line
              key={at}
              x1={cx}
              x2={cx}
              y1={cy - radius + 1}
              y2={cy - radius + width}
              strokeWidth={7}
              transform={`rotate(${start + sweep * at} ${cx} ${cy})`}
              data-arx-lit={lit || undefined}
            />
          );
        })}
      </g>
    );
  }
  // One path with a dash that moves along it, so that it can glide
  const fill: SVGProps<SVGPathElement> = {
    pathLength: 1,
    strokeDasharray: `${high - low} 2`,
    strokeDashoffset: -low,
  };
  const path = arcPath(cx, cy, middle, start, start + sweep);
  return (
    <g data-arx-gliding={still ? undefined : ""}>
      {kind === "hatched" ? (
        <>
          <path className="arx-arc-edge" d={arcPath(cx, cy, radius - 1, start, start + sweep)} />
          <path className="arx-arc-edge" d={arcPath(cx, cy, radius - width + 1, start, start + sweep)} />
          {sweep < 360 &&
            [start, start + sweep].map((angle) => (
              <line key={angle} className="arx-arc-edge" x1={cx} x2={cx} y1={cy - radius} y2={cy - radius + width} transform={`rotate(${angle} ${cx} ${cy})`} />
            ))}
        </>
      ) : (
        <path className="arx-arc-empty" d={path} strokeWidth={width} />
      )}
      {high > low && <path className="arx-arc-fill" d={path} strokeWidth={width} {...fill} />}
    </g>
  );
}

/** Where a point is around a middle, in degrees clockwise from the top, and how far away. */
export function polar(box: DOMRect, x: number, y: number): { angle: number; away: number; middle: number } {
  const middle = box.width / 2;
  const dx = x - box.left - middle;
  const dy = y - box.top - box.height / 2;
  return { angle: (Math.atan2(dx, -dy) * 180) / Math.PI, away: Math.hypot(dx, dy), middle };
}

/** How much of something is in view, and from where, both as fractions. null: all of it. */
export interface Extent {
  from: number;
  share: number;
}
export function extentOf(box: HTMLElement | null): Extent | null {
  return box && box.clientHeight > 0 && box.scrollHeight - box.clientHeight > 1 ? { from: box.scrollTop / (box.scrollHeight - box.clientHeight), share: box.clientHeight / box.scrollHeight } : null;
}
/** Beside what scrolls: always there, as nobody would know otherwise that there is more. */
export const ScrollMark = ({ extent }: { extent: Extent | null }): ReactNode =>
  extent && <span className="arx-scroll-mark" aria-hidden="true" style={vars({ "--from": extent.from, "--share": extent.share })} />;
/** So many lines on, as far as there are any. `line`: how high one is, if the page can't say. */
export function scrollLines(box: HTMLElement | null, steps: number, line: number): void {
  if (box) {
    const high = Number.parseFloat(getComputedStyle(box).lineHeight) || line;
    box.scrollTop = Math.min(Math.max(0, box.scrollTop + steps * high), Math.max(0, box.scrollHeight - box.clientHeight));
  }
}
