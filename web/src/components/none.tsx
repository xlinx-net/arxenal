// The place for none of a picker that has no box (319): a cross, and the word. It is there as long as there is something, and its room always, so that nothing moves.
import type { ReactNode } from "react";
import { Control } from "../core/control.ts";
import { sizes } from "../generated/metrics.ts";
import { define, PartContext, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { partOf } from "./sensed.tsx";

/** What such a picker has for it. */
export interface MayHaveNone extends Control {
  /** There may be none, so there is room for it. */
  allowsNone(): boolean;
  isEmpty(): boolean;
  /** A person says that there is none, in one go: they are done with it, too. */
  takesNone(): void;
}
interface NonePlaceOptions {
  onPress: () => void;
}

/** For the dial it is a component of its own, <id>-none. Others say it of the picker, and hear nothing of this. */
class NonePlaceModel extends Control<NonePlaceOptions> {
  override wants(): string {
    return "none";
  }
  protected override ownName(): string {
    const { onStage: stage } = this;
    const [label, part] = [this.partOf?.whole.label(), stage.word("none")];
    return label ? stage.word("label_and_part", { label, part }) : part;
  }
  override stops(): number {
    return 1;
  }
  override activate(): void {
    this.options.onPress();
  }
}
const NonePlaceView = ({ model }: ViewProps<NonePlaceModel>): ReactNode => (
  <button type="button" {...rootProps(model, 0, true)} className="arx-none" aria-label={model.label()} disabled={!model.enabled()} {...pressProps(model, () => model.tapped(0))}>
    <Icon icon="cross" size={sizes.icon.small} />
    {model.onStage.word("none")}
  </button>
);
const NonePlace = /* @__PURE__ */ define<NonePlaceOptions, object, NonePlaceModel>("none_place", NonePlaceModel, NonePlaceView, {});

/** `says`: the word stands where the place was. A picker may have said it elsewhere. */
export function NoneRow({ model, says }: { model: MayHaveNone; says: boolean }): ReactNode {
  return (
    model.allowsNone() && (
      <span className="arx-none-row">
        <PartContext value={partOf(model, "-none")}>
          <NonePlace hidden={model.isEmpty()} onPress={() => model.takesNone()} />
        </PartContext>
        {model.isEmpty() && says && (
          <span className="arx-none" data-arx-alone="" aria-hidden="true">
            <Icon icon="cross" size={sizes.icon.small} />
            {model.onStage.word("none")}
          </span>
        )}
      </span>
    )
  );
}
