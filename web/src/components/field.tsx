import { type ClipboardEvent, type DragEvent, Fragment, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import type { AnyFieldOptions, Field, Piece } from "../core/field.ts";
import { activeFrom } from "../core/dom.ts";
import { columnOf } from "../core/theme.ts";
import { sizes } from "../generated/metrics.ts";
import { count } from "../letters.ts";
import { pressProps, rootProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { useDrag, useSizes, vars } from "../react/parts.tsx";

interface FrameProps<O extends AnyFieldOptions> {
  model: Field<O>;
  /** The ids of its label and of what is said across from it. */
  names: { label: string; aside: string; place: string };
  /** At the left and the right end of the box, beside the parts. */
  before?: ReactNode;
  after?: ReactNode;
  /** All of it has the focus, and not a part. */
  mark?: "shown" | "held" | undefined;
  /** Whether it is one thing or a group of several. */
  grouped?: boolean;
  press: (event: MouseEvent<HTMLElement>) => void;
  children: ReactNode;
}

/** Says at once that there is none, as long as there is something. Its room stays after that, so that nothing moves (291). */
function NonePlace<O extends AnyFieldOptions>({ model }: { model: Field<O> }): ReactNode {
  if (!model.hasNonePlace()) {
    return model.hasNoneRoom() && <span className="arx-field-none" />;
  }
  const stop = model.partsThere();
  return (
    <button type="button" className="arx-field-none" aria-label={model.noneName()} ref={model.stopRef(stop)} disabled={!model.enabled()} data-arx-mark={model.dialMark(stop)} {...pressProps(model, () => model.tappedNone())}>
      <Icon icon="cross" size={sizes.icon.small} />
    </button>
  );
}

/** What all fields look like: a label with what there is to say about it, and a box. */
export function FieldFrame<O extends AnyFieldOptions>({ model, names, before, after, mark, grouped = false, press, children }: FrameProps<O>): ReactNode {
  const { required, changed, now } = model.options;
  const { words, wrong } = model.aside();
  const label = model.labelShown();
  const headed = Boolean(label || required || (now && !model.hasLine()) || wrong) || model.hasNote();
  return (
    <div
      {...rootProps(model)}
      className="arx-field"
      role={grouped ? "group" : undefined}
      aria-labelledby={grouped && label && !model.heardName() ? names.label : undefined}
      aria-label={grouped ? (model.heardName() ?? (label ? undefined : model.label() || model.onStage.word(model.what))) : undefined}
      aria-describedby={grouped && words ? names.aside : undefined}
      data-arx-wrong={wrong || undefined}
      data-arx-boxed={model.boxed() || undefined}
    >
      {headed && (
        <div className="arx-field-head">
          <span id={names.label} className="arx-line">
            {label}
          </span>
          {changed && <span className="arx-field-dot" role="img" aria-label={model.onStage.word("changed")} />}
          <span className="arx-field-aside">
            {wrong && <Icon icon="warning" size={sizes.icon.small} />}
            <span id={names.aside} className="arx-line" aria-live={wrong ? "polite" : undefined}>
              {words}
            </span>
          </span>
        </div>
      )}
      <div className="arx-field-box arx-look" data-arx-flat="" data-arx-variant="soft" data-arx-tone="neutral" data-arx-mark={mark} onPointerDownCapture={() => model.wantsKeys()} {...pressProps(model, press)} {...useDrag(model)}>
        {before}
        {children}
        {after}
        <NonePlace model={model} />
      </div>
    </div>
  );
}

export function useFieldNames(): { label: string; aside: string; place: string } {
  const id = useId();
  return { label: `${id}label`, aside: `${id}aside`, place: `${id}place` };
}

// --- As large as possible in as few rows as possible, but rather two rows than small ones ---------------------------------------------

/** About how wide a text is, in parts of its size. Fonts differ, so this is rather too much. */
const wideOf = (text: string) => [...text].reduce((all, letter) => all + (/[.:,/'|il-]/.test(letter) ? 0.3 : 0.64), 0);
const padOf = ({ pad, count }: Piece) => pad ?? (count ? sizes.parts.field.beside_a_part : 1);

function fitOf<O extends AnyFieldOptions>(model: Field<O>, pieces: readonly Piece[], room: number): { size: number; rows: number } {
  const { title, text, small } = sizes.text;
  const { tiny, scale } = model.onStage.metrics;
  const one = 10 / scale; // A tiny screen has one size, in whole pixels, and less around things
  let last = { size: tiny ? one : (small as number), rows: 1 };
  for (const rows of model.breaks() ? [1, 2, 3, 4] : [1]) {
    for (const size of tiny ? [one] : rows === 1 && model.breaks() ? [title, text] : [title, text, small]) {
      const wide = Array<number>(rows).fill(0);
      let row = 0;
      for (const piece of pieces) {
        row = piece.count ? model.rowOf(piece.first, rows) : row;
        wide[row] = (wide[row] ?? 0) + size * Math.max(wideOf(piece.text), (piece.digits ?? 0) * 0.64) + 2 * (!tiny ? padOf(piece) : piece.count ? 1 / scale : 0);
      }
      last = { size, rows };
      if (Math.max(...wide) <= room) {
        return last;
      }
    }
  }
  return last;
}

interface PartsProps<O extends AnyFieldOptions> {
  model: Field<O>;
  before?: ReactNode;
  /** A tap that does something else than holding a part. True if this took care of it. */
  tap?: (part: number) => boolean;
  /** For the first part: what a browser may fill in. */
  autoComplete?: string;
  capitals?: boolean;
}

/**
 * A field that is made of parts. Each is an input of its own, so that a keyboard, a screen reader and the platform's own keyboard
 * get to it; together they are one group. What is typed or pasted goes through all of them.
 */
export function PartsView<O extends AnyFieldOptions>({ model, before, tap, autoComplete, capitals }: PartsProps<O>): ReactNode {
  const names = useFieldNames();
  const { metrics } = model.onStage;
  const seen = useRef<HTMLSpanElement>(null);
  const [wide, setWide] = useState(0);
  const look = () => setWide(Math.round((seen.current?.clientWidth ?? 0) / metrics.scale));
  useLayoutEffect(look);
  useSizes(look, () => [seen.current]);
  const open = model.held();
  const pieces = model.drawn(open);
  const fit = fitOf(model, model.pieces(true), wide || columnOf(metrics) / metrics.scale - (before ? 70 : 16));
  const stops = model.partsThere();
  const [on, wrong] = [model.focusedStop(), model.aside().wrong && !model.refused()];
  const drawn = Math.max(stops, ...pieces.map((one) => one.first + 1)); // While one that nobody knows is typed there is more to see than places
  const inputs = useRef(new Map<number, HTMLInputElement>());

  /** What an input method has made so far and was typed already. null: none is at work. Each of its events has all of it, and not what is new. */
  const composed = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (composed.current === null) {
      // The part that the dial went on to may only be there now, such as once something is known, and what was in its place until then has the page's focus
      const active = activeFrom(model.element);
      const isHere = model.element?.contains(active) && model.onStage.stopOf(model) >= 0 && !model.onNone();
      const to = isHere ? inputs.current.get(model.dialed()) : undefined;
      if (to && to !== active) {
        model.onStage.moveDom(to);
      }
      for (const [part, input] of inputs.current) {
        if (input.value !== model.partText(part)) {
          input.value = model.partText(part);
        }
      }
      to?.select(); // What is typed next takes its place
    }
  });

  const compose = (data: string) => {
    const before = composed.current ?? "";
    if (data === before || !model.usable()) {
      return;
    }
    let same = 0;
    while (same < before.length && before[same] === data[same]) {
      same++;
    }
    composed.current = data;
    for (let i = same; i < before.length; i++) {
      model.erase();
    }
    for (const letter of data.slice(same)) {
      model.typed(letter);
    }
  };
  const typed = (event: FormEvent<HTMLInputElement>) => {
    if (!model.usable()) {
      return;
    }
    const native = event.nativeEvent as Partial<InputEvent>;
    if (composed.current !== null || /Composition/.test(native.inputType ?? "")) {
      // At its end the browser says it once more, also after that
      if (composed.current !== null && native.inputType === "insertCompositionText") {
        compose(native.data ?? "");
      }
      return;
    }
    if (native.inputType?.startsWith("history")) {
      return; // The browser would undo what it knows of this input, and that isn't the value
    }
    if (native.inputType?.startsWith("delete")) {
      model.erase();
    } else if (native.inputType?.startsWith("insert") && native.data && count(native.data) === 1) {
      for (const letter of native.data) {
        model.typed(letter);
      }
    } else {
      model.paste(native.data ?? event.currentTarget.value); // It came all at once, such as from the browser itself
    }
  };
  const pasted = (event: ClipboardEvent) => {
    event.preventDefault();
    model.paste(event.clipboardData.getData("text"));
  };
  const dropped = (event: DragEvent) => {
    event.preventDefault();
    model.paste(event.dataTransfer.getData("text"));
  };
  const keyed = (event: KeyboardEvent) => {
    const part = model.dialed();
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing || event.keyCode === 229 || !model.usable()) {
      return;
    }
    const to = { ArrowLeft: part - 1, ArrowRight: part + 1, Home: 0, End: stops - 1 }[event.key];
    if (to !== undefined) {
      if (to >= 0 && to < stops) {
        model.goTo(to);
      } else if (to === stops && model.hasNonePlace()) {
        model.onStage.turnTo(model, to);
      } else {
        model.onStage.pass(model, to < 0 ? -1 : 1);
      }
    } else if (event.key === "Backspace" || event.key === "Delete") {
      model.erase();
    } else if (event.key === " " && model.spaces()) {
      model.typed(" ");
    } else if (!model.onStage.keys && event.key === "Enter" && model.tellsDone()) {
      model.enterKey(true); // With the keys of a dial the stage does it
    } else if (!model.onStage.keys && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      model.turned(event.key === "ArrowUp" ? 1 : -1);
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };
  const press = (event: MouseEvent<HTMLElement>) => {
    const cells = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-part]")].filter((one) => one.offsetWidth > 0 || one.contains(event.target as Node));
    // The nearest one, as nobody means the gap between two
    const away = (one: HTMLElement) => {
      const box = one.getBoundingClientRect();
      return Math.hypot(Math.max(box.left - event.clientX, 0, event.clientX - box.right), Math.max(box.top - event.clientY, 0, event.clientY - box.bottom));
    };
    const cell = cells.find((one) => one.contains(event.target as Node)) ?? cells.sort((a, b) => away(a) - away(b))[0];
    const part = Number(cell?.dataset.part ?? 0);
    if (!model.held() && tap?.(part)) {
      return;
    }
    const box = cell?.getBoundingClientRect();
    model.tappedPart(part, box?.width ? (event.clientX - box.left) / box.width : 0);
    model.onStage.moveDom(model.stopElement(part));
  };

  const cells: ReactNode[] = [];
  let row = 0;
  for (let part = 0; part < drawn; part++) {
    const next = fit.rows > 1 && (open || model.keepsRows()) ? model.rowOf(part, fit.rows) : 0;
    const between = pieces.filter((one) => one.count === 0 && one.first === part);
    const piece = pieces.find((one) => one.count > 0 && one.first === part);
    // A part that something shortened stands for is there, but takes no room
    const marked = piece && on >= part && on < part + piece.count;
    const places = marked && open ? model.places(part) : 0;
    const spins = model.spins(part);
    const name = model.known() ? model.partName(part) : ""; // The one place of what nobody knows is the field itself
    cells.push(
      <Fragment key={part}>
        {between.map((one) => (
          <span key={one.text} className="arx-field-between" aria-hidden="true">
            {one.text}
          </span>
        ))}
        {next !== row && <span className="arx-field-break" />}
        <span
          className={`arx-field-part${model.boxed() ? " arx-look" : ""}`}
          data-part={part}
          data-arx-flat=""
          data-arx-variant={model.boxed() ? "soft" : undefined}
          data-arx-tone="neutral"
          data-arx-gone={!piece || undefined}
          data-arx-faint={piece?.faint || undefined}
          data-arx-mark={marked ? model.dialMark(on) : undefined}
          style={piece && vars({ "--digits": piece.digits, "--beside": padOf(piece) })}
        >
          <span className="arx-field-text" aria-hidden="true">
            {places
              ? [...(piece?.text ?? "")].map((letter, i) => (
                  <span key={i} data-arx-place={i === model.part() || undefined}>
                    {letter}
                  </span>
                ))
              : piece?.text}
          </span>
          {part < stops && <input
            ref={(element) => {
              const leave = model.stopRef(part)(element);
              if (element) {
                inputs.current.set(part, element);
              }
              return () => {
                inputs.current.delete(part);
                leave();
              };
            }}
            className="arx-field-input"
            type="text"
            role={spins ? "spinbutton" : undefined}
            inputMode={model.onStage.keyboard === "arx" || model.isStill() ? "none" : model.keysFor(part)}
            autoComplete={part === 0 && autoComplete ? autoComplete : "off"}
            autoCapitalize={capitals ? "characters" : "off"}
            autoCorrect="off"
            spellCheck={false}
            aria-label={name || model.heardName() || (model.labelShown() ? undefined : model.label() || model.onStage.word(model.what))}
            aria-labelledby={!name && !model.heardName() && model.labelShown() ? names.label : undefined}
            aria-describedby={!name ? names.aside : undefined}
            aria-valuenow={model.hasValue() ? spins?.value : undefined}
            aria-valuemin={spins?.min}
            aria-valuemax={spins?.max}
            aria-valuetext={spins ? (model.hasValue() && model.spoken(part)) || model.onStage.word(model.known() ? "not_set" : "not_known") : undefined}
            aria-required={model.required() || undefined}
            aria-invalid={wrong || undefined}
            disabled={!model.enabled()}
            defaultValue={model.partText(part)} // And above from then on: React would put it back while an input method is at work, and end that
            onInput={typed} // React's onChange isn't called for a digit that is there already
            onCompositionStart={(event) => {
              composed.current = "";
              model.onStage.composing(event.currentTarget);
            }}
            onCompositionEnd={(event) => {
              compose(event.data);
              composed.current = null;
              model.onStage.composing(null);
              model.notify(); // What it wrote into the input may be something else than what the part is
            }}
            onPaste={pasted}
            onDrop={dropped}
            onKeyDown={keyed}
          />}
        </span>
      </Fragment>,
    );
    row = next;
  }
  return (
    <FieldFrame model={model} names={names} before={before} grouped={stops > 1 || model.hasNonePlace()} press={press}>
      <span ref={seen} className="arx-field-parts" data-arx-rows={fit.rows > 1 || undefined} style={vars({ "--text": fit.size, "--rows": fit.rows })}>
        {cells}
      </span>
    </FieldFrame>
  );
}

export const FieldView = <O extends AnyFieldOptions>({ model }: { model: Field<O> }): ReactNode => <PartsView model={model} />;
