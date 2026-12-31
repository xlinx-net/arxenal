import { type CSSProperties, type RefObject, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import { type Around, aroundWords, fitsBy, type FitsIn, forget, guessed, measuredIn, type Measure, type Names, type Room, type Sized, wordsGapOf } from "../core/fits.ts";
import type { StageCore } from "../core/stage.ts";
import { useSizes } from "./parts.tsx";
import { useStage } from "./Stage.tsx";

/** For the styles of one of these components: the same numbers that `fits` goes by. */
export function besideWords(stage: StageCore, component: FitsIn): CSSProperties {
  const { edge, beside, between }: Around = aroundWords(stage, component);
  return { "--in": `${edge}px`, "--beside": `${beside}px`, "--between": `${between}px` } as CSSProperties;
}

/**
 * Whether every name of these options is seen whole in this component where there is so much room, without making it: by the skin, the sizes and the letters of the stage. With false show
 * something else, such as a plain row. `measure` says how wide names are, for who has measured them.
 *
 * It needs no stage: `sizedAs` has what it asks of one, and then names are measured in the letters of the page (301).
 *
 * It says what is so now. Ask again when the options, the room, the skin or the sizes are others, and once a font is there that the page was waiting for: `useFits` does all of that.
 */
export const fits = (on: StageCore | Sized, component: FitsIn, options: Names, room: Room = {}, measure: Measure = measuredIn(on, "root" in on ? on.root : null)): boolean => fitsBy(on, component, options, room, measure);

/** Calls it whenever the letters of a stage may be others: by its skin or its sizes, or because a font came that the page was waiting for. */
function onLetters(stage: StageCore, look: () => void): () => void {
  const leave = stage.onStyle(look);
  const { fonts } = stage.root?.ownerDocument ?? document;
  const came = () => {
    forget(stage.root);
    look();
  };
  fonts?.addEventListener?.("loadingdone", came);
  return () => {
    leave();
    fonts?.removeEventListener?.("loadingdone", came);
  };
}

/** Whether a value in small letters goes below its name, as `room` hasn't got enough for both beside each other (286). */
export function useBelow(stage: StageCore, room: RefObject<HTMLElement | null>, name: string, value: string): boolean {
  const [below, setBelow] = useState(false);
  const look = () => {
    const { current: element } = room;
    const wide = element?.clientWidth ?? 0;
    if (element && wide > 0) {
      const measure = measuredIn(stage, stage.root);
      const [a = 0, b = 0] = [...measure([name], "text"), ...measure([value], "small")];
      setBelow(value !== "" && a + b + wordsGapOf(stage.metrics) > wide);
    }
  };
  useLayoutEffect(look);
  useSizes(look, () => [room.current]);
  useLayoutEffect(() => onLetters(stage, look), [stage, name, value]);
  return below;
}

/** The same inside of a <Stage>. It draws anew when the answer is another one, also because a font came. */
export function useFits(component: FitsIn, options: Names, room: Room = {}): boolean {
  const stage = useStage();
  const listen = useMemo(() => (look: () => void) => onLetters(stage, look), [stage]);
  return useSyncExternalStore(
    listen,
    () => fits(stage, component, options, room),
    () => fits(stage, component, options, room, guessed(stage)),
  );
}
