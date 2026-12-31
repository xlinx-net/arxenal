import { createContext, type CSSProperties, type MouseEvent, type ReactNode, type Ref, useContext, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Control, Said } from "../core/control.ts";
import { isElement } from "../core/dom.ts";
import type { StageCore } from "../core/stage.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import { ScopeContext, useStage } from "./Stage.tsx";

/** What a component is a part of, and what that adds to its own id for it. */
export interface PartOf {
  whole: Control;
  ending: string;
}
/** Around a component that another one brings with it, such as the button of a sensor. */
export const PartContext = /* @__PURE__ */ createContext<PartOf | null>(null);

/** What the components in another one are in. `goes`: the app says in this drawing that it can't be used or seen, by itself or with what that is in. */
interface Around {
  control: Control;
  goes: boolean;
}
const AroundContext = /* @__PURE__ */ createContext<Around | null>(null);

type Props<O, H, X> = O & CommonProps & X & { ref?: Ref<H>; children?: ReactNode };

/** What a component has to be drawn. */
export interface ViewProps<M> {
  model: M;
  children?: ReactNode;
}

/** Its callbacks with a plain number, as long as there is always one. */
type WithNumbers<O> = { [K in keyof O]: NonNullable<O[K]> extends (value: infer V, ...more: infer M) => void ? ("" extends V ? ((value: Exclude<V, "">, ...more: M) => void) | null : O[K]) : O[K] };
/** A field whose value is a number. Its callbacks are given the empty text only where the app has said that there may be none, with `allowEmpty`, so nobody else has to look for that. */
export interface NumberField<O, H> {
  (props: Omit<WithNumbers<O>, "allowEmpty"> & { allowEmpty?: false } & CommonProps & { ref?: Ref<H>; children?: ReactNode }): ReactNode;
  (props: Props<O, H, object>): ReactNode;
  displayName: string;
  defaults: object;
}

/** Those that show a value and say that they don't know it, where it isn't a number. */
const showing: Readonly<Record<string, string>> = { gauge: "value", level_meter: "value", range_bar: "value" };
/** Those that a person sets and that say it as well. A first value that isn't a number is one that nobody knows (147), and later it changes nothing. */
const setting: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  [...["slider", "fader", "dial", "number", "stepper"].map((name) => [name, "value"]), ["mixer_strip", "level"]].map(([name, key = ""]) => [name, [key, `default${key[0]?.toUpperCase()}${key.slice(1)}`]]),
);

/**
 * Without what wasn't given, so that it can't take the place of a default. What isn't a number wasn't given either (107): something that is set stays what it is then, as
 * nobody says another one, and everything else has its default. Where there may be no value, there is none.
 */
function given(name: string, all: object, defaults: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(all).flatMap(([key, value]) => {
      if (typeof value !== "number" || Number.isFinite(value) || showing[name] === key || setting[name]?.includes(key)) {
        return value === undefined ? [] : [[key, value]];
      }
      return defaults[key] === null ? [[key, null]] : [];
    }),
  );
}

/** What the app says, and where the rest starts: with `value` the app says what it is, and `defaultValue` is only a start. */
function held(begins: Readonly<Record<string, string>>, defaults: object, own: object): { options: Record<string, unknown>; said: Said } {
  const all: Record<string, unknown> = { ...own };
  const options: Record<string, unknown> = { ...defaults, ...all };
  const said: Record<string, boolean> = {};
  for (const [key, start] of Object.entries(begins)) {
    said[key] = key in all;
    if (!said[key] && start in all) {
      options[key] = all[start];
    }
    delete options[start];
  }
  return { options, said };
}

/**
 * Makes a React component of a control and how it is drawn. The control has the state; React draws it. `extra` are options
 * that only the web has, with their defaults.
 *
 * An app makes its own components with it, too, and then they are the kit's to the stage: README.md, "A component of your own". `begins` names the options that a
 * person changes as well, and the ones for where they start, such as `{ on: "defaultOn" }`.
 */
export function define<O extends object, H, M extends Control<O & X> & H, X extends object = object>(
  name: string,
  Model: new (stage: StageCore, options: Complete<O & X>, common: CommonProps) => M,
  View: (props: ViewProps<M>) => ReactNode,
  defaults: object,
  begins: Readonly<Record<string, string>> = {},
): ((props: Props<O, H, X>) => ReactNode) & { displayName: string; defaults: object } {
  function Component(props: Props<O, H, X>): ReactNode {
    const { ref, children, disabled, hidden, whyDisabled, learning, "aria-label": called, ...rest } = props;
    const stage = useStage();
    const scope = useContext(ScopeContext);
    const { options, said } = held(begins, defaults, given(name, rest, defaults as Readonly<Record<string, unknown>>));
    const common = { disabled, hidden, whyDisabled, learning, "aria-label": called };
    const nowId = useId();
    const partOf = useContext(PartContext);
    const around = useContext(AroundContext);
    const [model] = useState(() => {
      const made = Object.assign(new Model(stage, options as unknown as Complete<O & X>, common), { nowId, partOf });
      made.comesInto(around?.control ?? null);
      return made;
    });
    const aroundGoes = around?.goes ?? false;
    const goes = Boolean(disabled || hidden || (aroundGoes && model.holder));
    const within = useMemo(() => ({ control: model, goes }), [model, goes]);
    const drawn = useRef<object | null>(null);
    useSyncExternalStore(model.subscribe, model.version, model.version);
    useImperativeHandle(ref, () => model, [model]);
    useLayoutEffect(() => {
      // It draws itself after each change by a person, together with what the app draws because of it. So if the app
      // didn't take that change, this is where what the app says is so again. With the same props nobody else drew it.
      const byApp = drawn.current !== props;
      drawn.current = props;
      stage.drawing(() => {
        model.aroundGoes = aroundGoes && model.holder !== null;
        model.update(options as unknown as Complete<O & X>, common, said, byApp);
        stage.drew(model);
      });
    });
    const { removed: gone } = model; // It can come back
    useLayoutEffect(() => {
      if (!gone) {
        stage.add(model, scope);
        return () => stage.drawing(() => stage.remove(model));
      }
    }, [model, stage, scope, gone]);
    if (model.removed) {
      return null;
    }
    return (
      <>
        <AroundContext value={within}>
          <View model={model}>{children}</View>
        </AroundContext>
        {model.moreHeard() && (
          <span id={`${nowId}-more`} className="arx-only-heard" hidden>
            {model.moreHeard()}
          </span>
        )}
        {model.hasLine() && (
          <span id={nowId} className="arx-now arx-line" hidden={model.hidden()}>
            {model.lineWords()}
          </span>
        )}
      </>
    );
  }
  return Object.assign(Component, { displayName: name, defaults });
}

/**
 * What the element of every component gets. `mark` is the stop whose mark is drawn around all of it, and `reached`
 * says that this element is that stop itself, as a button is.
 */
export function rootProps<O extends object>(model: Control<O>, mark?: number, reached = false) {
  const width = model.width();
  const style: CSSProperties | undefined = typeof width === "number" ? { width } : undefined;
  return {
    ref: reached ? model.rootStop : model.rootRef,
    hidden: model.hidden(),
    style,
    "data-arx-width": typeof width === "string" ? width : undefined,
    "aria-describedby": model.describedBy(),
    "data-arx-learning": model.learning() || undefined,
    "data-arx-disabled": !model.enabled() || undefined,
    "data-arx-changed": (model.isChanged() && !model.saysItself()) || undefined,
    "data-arx-mark": mark === undefined ? undefined : model.dialMark(mark),
  };
}

/** What it is set to wasn't sent yet. Goes into the element of the component, which has the dot at its corner. */
export const Changed = <O extends object>({ model }: { model: Control<O> }): ReactNode =>
  model.isChanged() && !model.saysItself() && <span className="arx-changed" role="img" aria-label={model.onStage.word("changed")} />;

/** For what a pointer can press: clicks on something else inside it aren't its own. */
export function pressProps<O extends object>(model: Control<O>, press: (event: MouseEvent<HTMLElement>) => void) {
  return {
    "data-arx-own": "",
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (isElement(event.target) && event.target.closest("[data-arx-own]") === event.currentTarget && model.usable()) {
        press(event);
      }
    },
  };
}
