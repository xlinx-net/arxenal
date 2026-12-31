import type { ReactNode } from "react";
import type { Parted } from "../core/parted.ts";
import { NativeRange } from "../react/parts.tsx";

/** What a keyboard and a screen reader get of the numbers of a component with several: one range for each, by its steps where it has some. */
export const PieceInputs = <O extends object>({ model }: { model: Parted<O> }): ReactNode =>
  model.places().map((place, stop) =>
    place.map((index, part) => {
      const one = model.piece(index);
      if (one?.kind !== "range") {
        return null;
      }
      const { way, value } = one;
      const at = way.scaled ? { value: way.at(value), min: 0, max: way.steps, step: 1 } : { value, min: way.min, max: way.max, step: way.step };
      return (
        <NativeRange
          key={one.ending}
          model={model}
          stop={stop}
          part={part}
          label={model.pieceName(index)}
          {...at}
          text={model.heard(index)}
          off={model.off(model.partName(index))}
          onSet={(to) => model.put(index, way.scaled ? way.value(to) : way.fit(to))}
        />
      );
    }),
  );

/** So many pixels of a tiny screen, or units of a larger one. */
export const thin = (tiny: boolean, scale: number, pixels: number, units: number): number => (tiny ? pixels / scale : units);
