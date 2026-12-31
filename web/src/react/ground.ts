import { createContext, useContext, useLayoutEffect, useState } from "react";
import type { Control } from "../core/control.ts";
import type { GroundName } from "../core/cells.ts";
import { columnOf } from "../core/theme.ts";

/** What a component is on. For the colours that are too many to be properties of the stylesheet. */
export const GroundContext = createContext<GroundName>("background");
export const useGround = (): GroundName => useContext(GroundContext);

/**
 * How wide a component is, in units. Until it is on the page, and on a server, it is taken for as wide as the column or what the app says. For what is
 * drawn by numbers, as a picture that is only stretched would have letters that are, too.
 */
export function useUnits<O extends object>(model: Control<O>): number {
  const { metrics } = model.onStage;
  const own = model.width();
  const guess = (typeof own === "number" ? own : columnOf(metrics)) / metrics.scale;
  const [measured, setMeasured] = useState(0);
  useLayoutEffect(() => {
    const { element } = model;
    if (!element) {
      return;
    }
    const look = () => setMeasured(element.clientWidth);
    look();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const watch = new ResizeObserver(look);
    watch.observe(element);
    return () => watch.disconnect();
  }, [model]);
  return measured > 0 ? measured / metrics.scale : guess;
}
