import { type ClipboardEvent, type FormEvent, Fragment, type KeyboardEvent, type MouseEvent, type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import * as colour from "../colour.ts";
import { activeFrom, isElement } from "../core/dom.ts";
import { type Arrow, Control, idOr } from "../core/control.ts";
import { type AnyFieldOptions, Field, type Piece, type Typed } from "../core/field.ts";
import type { Reason } from "../core/reasons.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import { turnedBy } from "../core/shared.ts";
import type { By, StageCore } from "../core/stage.ts";
import { clamp, UNKNOWN } from "../core/text.ts";
import type { WordId } from "../core/words.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import { sizes } from "../generated/metrics.ts";
import {
  type CodeFieldHandle,
  type CodeFieldOptions,
  type ColorFieldHandle,
  type ColorFieldOptions,
  type HexFieldHandle,
  type HexFieldOptions,
  type HostFieldHandle,
  type HostFieldOptions,
  type KeyboardHandle,
  type KeyboardOptions,
  type ListItem,
  type SearchFieldHandle,
  type SearchFieldOptions,
  type SecretFieldHandle,
  type SecretFieldOptions,
  type TextFieldHandle,
  type TextFieldOptions,
  type UnseenFieldHandle,
  type UnseenFieldOptions,
  type Verdict,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { parts } from "../generated/parts.ts";
import * as letters from "../letters.ts";
import * as net from "../net.ts";
import { define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { OpenerContext, useOpenIn } from "../react/Overlay.tsx";
import { vars } from "../react/parts.tsx";
import { ListModel } from "./choose.tsx";
import { Swatch } from "./colour.tsx";
import { FieldFrame, PartsView, useFieldNames } from "./field.tsx";
import { handleOf, Sheet } from "./overlay.tsx";

// --- Keyboard ----------------------------------------------------------------------------------------------------------------

/** On the key that goes there, and what that is called. */
const pageNames = { letters: ["key_letters", "page_letters"], numbers: ["key_numbers", "page_numbers"], signs: ["key_signs", "page_signs"] } as const;

class KeyboardModel extends Control<KeyboardOptions> implements KeyboardHandle {
  #page: letters.KeyPage;
  #shift: "off" | "once" | "caps" = "off";

  constructor(stage: StageCore, options: Complete<KeyboardOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#page = options.page;
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "keyboard");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  shape(): letters.KeyShape {
    const { tiny, round } = this.onStage.metrics;
    return tiny ? "tiny" : round ? "round" : "wide";
  }
  layout(): letters.KeyLayout {
    return this.options.layout;
  }
  page(): letters.KeyPage {
    return letters.hasPages(this.layout()) ? this.#page : "letters";
  }
  rows(): letters.KeyRow[] {
    return letters.keysOf(this.layout(), this.page(), this.shape());
  }
  keys(): letters.KeyCap[] {
    return this.rows().flatMap((row) => row.keys);
  }
  override stops(): number {
    return this.keys().length;
  }
  shifted(): boolean {
    return this.#shift !== "off";
  }
  caps(): boolean {
    return this.#shift === "caps";
  }
  setShift(on: boolean): void {
    this.#shift = on ? "once" : "off";
    this.#said();
  }
  /** What is typed on a secret one is nobody's business, not even that a key was pressed. */
  #said(): void {
    if (this.options.secret) {
      this.notify();
    } else {
      this.changed();
    }
  }
  show(page: letters.KeyPage): void {
    if (page === this.page() || !letters.hasPages(this.layout())) {
      return;
    }
    const on = this.onStage.focused() === this;
    this.#page = page;
    this.#said();
    if (on) {
      const key = this.keys().findIndex((one) => one.does === "page");
      this.onStage.focus(this, key); // The dial stays on the key that did it
    }
  }
  protected override takes(key: keyof KeyboardOptions, value: Complete<KeyboardOptions>[keyof KeyboardOptions]): boolean {
    if (key !== "page") {
      return false;
    }
    this.options.page = value as letters.KeyPage;
    this.show(this.options.page);
    return true;
  }
  /** What a key types now. */
  typedBy(key: letters.KeyCap): string {
    return this.shifted() ? letters.upper(key.text) : key.text;
  }
  idOf(key: letters.KeyCap): string {
    return key.does !== "type" ? key.does : key.text === " " ? "space" : this.typedBy(key);
  }
  nameOf(key: letters.KeyCap): string {
    const { onStage: stage } = this;
    switch (key.does) {
      case "shift":
        return stage.word(this.caps() ? "capitals_on" : this.shifted() ? "shift_on" : "shift");
      case "page":
        return stage.word(pageNames[letters.pageAfter(this.page())][1]);
      case "type":
        return key.text === " " ? stage.word("space") : this.typedBy(key);
      default:
        return stage.word(key.does);
    }
  }
  called(): string {
    return this.label() || this.onStage.word("keyboard");
  }
  override activate(stop: number): void {
    const key = this.keys()[stop];
    switch (key?.does) {
      case "type": {
        const letter = this.typedBy(key);
        if (this.#shift === "once") {
          this.setShift(false);
        }
        this.tell(this.options.onKey, letter);
        break;
      }
      case "shift":
        this.#shift = this.#shift === "off" ? "once" : this.#shift === "once" ? "caps" : "off";
        this.#said();
        break;
      case "delete":
        this.tell(this.options.onKey, "delete");
        break;
      case "page":
        this.show(letters.pageAfter(this.page()));
        break;
      case "done":
        this.tell(this.options.onDone);
    }
  }
  override describe(): Affordance[] {
    if (this.options.secret) {
      return [];
    }
    const items = this.keys().map((key) => ({ id: this.idOf(key), label: this.nameOf(key) }));
    return [this.list({ items, itemsStart: 0, total: items.length, focused: this.focusedStop() }, { label: this.called() })];
  }
  /** Its keys by their ids, and any letter that it has, on whichever page. */
  override perform(_id: string, operation: Operation): Result {
    const count = this.stops();
    const now = this.focusedStop();
    if (operation.op === "move" || operation.op === "focus") {
      const to = operation.op === "focus" ? (operation.index ?? -1) : clamp(0, Math.max(0, now) + operation.delta, count - 1);
      return to >= 0 && to < count ? this.lead(to) : "bad_arguments";
    }
    if (operation.op !== "select") {
      return "unsupported";
    }
    const { option } = operation;
    const at = option !== undefined ? this.keys().findIndex((key) => this.idOf(key) === option) : now;
    if (at >= 0) {
      this.activate(at);
      return "done";
    }
    if (!option || !letters.hasKey(this.layout(), option)) {
      return "unknown_option";
    }
    this.tell(this.options.onKey, option);
    return "done";
  }
}

function KeyboardView({ model }: ViewProps<KeyboardModel>): ReactNode {
  const { tiny } = model.onStage.metrics;
  const bit = model.onStage.skin.one_bit;
  const face = (key: letters.KeyCap): ReactNode => {
    if (key.does === "type") {
      return key.text === " " ? <span className="arx-key-space" /> : model.typedBy(key);
    }
    if (key.does === "page") {
      return <small>{model.onStage.word(pageNames[letters.pageAfter(model.page())][0])}</small>;
    }
    if (tiny) {
      return <small>{key.does === "done" ? model.onStage.word("key_done") : key.does === "delete" ? "<" : "^"}</small>;
    }
    return <Icon icon={key.does === "done" ? "check" : key.does === "delete" ? "backspace" : "chevron_up"} size={sizes.icon.small} />;
  };
  let stop = 0;
  return (
    <div {...rootProps(model)} className="arx-keyboard" role="group" aria-label={model.called()} style={{ ...rootProps(model).style, ...vars({ "--across": letters.keysAcross(model.layout(), model.shape()) }) }}>
      {model.rows().map(({ keys, low }, i) => (
        <div key={i} className="arx-keyboard-row" data-arx-low={low || undefined} style={vars({ "--all": keys.reduce((all, key) => all + key.width, 0) })}>
          {keys.map((key) => {
            const at = stop++;
            const lit = key.does === "done" || (key.does === "shift" && model.shifted());
            const quiet = tiny || key.does !== "type";
            return (
              <button
                key={`${key.does}${key.text}`}
                type="button"
                className="arx-keyboard-key arx-look"
                data-arx-flat=""
                data-arx-does={key.does}
                data-arx-variant={lit ? "solid" : tiny ? "ghost" : bit ? "outline" : quiet ? "ghost" : "soft"}
                data-arx-tone={key.does === "done" ? "primary" : "neutral"}
                data-arx-caps={(key.does === "shift" && model.caps()) || undefined}
                aria-label={model.nameOf(key)}
                aria-pressed={key.does === "shift" ? model.shifted() : undefined}
                ref={model.stopRef(at)}
                disabled={!model.enabled()}
                tabIndex={model.tabIndex(at)}
                data-arx-mark={model.dialMark(at)}
                style={vars({ "--w": key.width })}
                {...pressProps(model, () => model.tapped(at))}
              >
                {face(key)}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
export const Keyboard = /* @__PURE__ */ define<KeyboardOptions, KeyboardHandle, KeyboardModel>("keyboard", KeyboardModel, KeyboardView, defaults.keyboard);

// --- What is typed, above the keys ------------------------------------------------------------------------------------------------

/** What the kit's own keyboard types into. */
interface Typing {
  readonly what: WordId;
  id(): string;
  label(): string;
  /** As it is shown: with dots, if it is secret. */
  typedText(): string;
  /** Across from its name. */
  typedNote(): string;
  /** It can be done with now. */
  typedFine(): boolean;
  /** With the caret here it is done without being told. */
  typedEnds(caret: number): boolean;
  /** What it is for who hears it: never nothing (306). */
  typedCalled(): string;
  /** Others get neither the text nor the keys. */
  typedSecret(): boolean;
  /** It is dots, and an eye shows it. */
  typedHides(): boolean;
  /** It can still be used, and is there. */
  takesKeys(): boolean;
  typedShown(): boolean;
  showTyped(shows: boolean): void;
  /** One letter, or "delete". Gives where the caret is then. */
  takeKey(key: string, caret: number): number;
  /** All of it at once. */
  takeTyped(text: string): boolean;
  takeDone(): void;
  subscribe(listener: () => void): () => void;
}

interface TypedLineOptions {
  id: string;
  on: Typing;
  caret: number;
  close: () => void;
}
interface TypedLineHandle {
  key(key: string): void;
  done(): void;
}

/** The text with a caret. A press holds the caret, and turning moves it; a tap puts it there. */
class TypedLineModel extends Control<TypedLineOptions> implements TypedLineHandle {
  #caret: number;
  refused = false;

  constructor(stage: StageCore, options: Complete<TypedLineOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#caret = options.caret;
  }
  override wants(): string {
    return this.options.id;
  }
  protected override ownName(): string {
    return "";
  }
  override stops(): number {
    return this.options.on.typedHides() ? 2 : 1;
  }
  override holds(): boolean {
    return this.onStage.stopOf(this) !== 1;
  }
  override arrow(arrow: Arrow): number {
    return arrow === "right" || arrow === "up" ? 1 : -1;
  }
  #count(): number {
    return letters.count(this.options.on.typedText());
  }
  caret(): number {
    return clamp(0, this.#caret, this.#count());
  }
  put(caret: number): void {
    this.#caret = clamp(0, caret, this.#count());
    this.#said();
  }
  /** The letters of a secret could be counted by this, too. */
  #said(): void {
    if (this.options.on.typedSecret()) {
      this.notify();
    } else {
      this.changed();
    }
  }
  key(key: string): void {
    const { on } = this.options;
    if (!this.usable() || !on.takesKeys()) {
      return; // It was closed, or what it is for can't be used any more
    }
    this.refused = false;
    this.#caret = on.takeKey(key, this.#caret);
    this.#said();
    if (on.takesKeys() && on.typedEnds(this.#caret)) {
      this.done();
    }
  }
  done(): void {
    const { on, close } = this.options;
    if (!on.takesKeys()) {
      return;
    }
    if (!on.typedFine()) {
      this.refused = true; // It says why
      this.notify();
      return;
    }
    close();
    on.takeDone();
  }
  override turned(steps: number): void {
    this.put(this.caret() + steps);
  }
  override activate(): void {
    const { on } = this.options;
    on.showTyped(!on.typedShown());
  }
  eye(): void {
    if (this.takeDial(1)) {
      this.activate();
    }
  }
  override describe(): Affordance[] {
    const { onStage: stage } = this;
    const { on } = this.options;
    return on.typedSecret() ? [] : [this.action({ label: stage.word("label_and_value", { label: on.typedCalled(), value: on.typedText() || stage.word("not_set") }) })];
  }
  override perform(_id: string, operation: Operation): Result {
    if (operation.op !== "set" && operation.op !== "invoke") {
      return "unsupported";
    }
    if (operation.op === "invoke" && !operation.option) {
      return this.lead(0);
    }
    if (!this.options.on.takeTyped(operation.option ?? "")) {
      return "bad_arguments";
    }
    this.refused = false;
    this.put(this.#count());
    return "done";
  }
}

function TypedLineView({ model }: ViewProps<TypedLineModel>): ReactNode {
  const { on } = model.options;
  useEffect(() => on.subscribe(() => model.notify()), [on, model]);
  const [text, caret] = [letters.lettersOf(on.typedText()), model.caret()];
  const note = on.typedNote() || (model.refused ? model.onStage.because("not_valid").words : "");
  const at = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const [mark, line] = [at.current, model.stopElement(0)];
    if (mark && line) {
      line.scrollLeft = mark.offsetLeft - line.offsetLeft - line.clientWidth / 2;
    }
  });
  const press = (event: MouseEvent) => {
    const letter = isElement(event.target) ? event.target.closest<HTMLElement>("[data-letter]") : null;
    const box = letter?.getBoundingClientRect();
    model.put(letter && box ? Number(letter.dataset.letter) + Number(event.clientX > box.left + box.width / 2) : text.length);
  };
  const secret = on.typedHides();
  return (
    <div {...rootProps(model)} className="arx-typed">
      <div className="arx-typed-head" data-arx-alone={!note || undefined} data-arx-wrong={model.refused || undefined}>
        <span className="arx-line">{on.label()}</span>
        <span className="arx-line" role="status">
          {note}
        </span>
        {model.refused && <Icon icon="warning" size={22} />}
      </div>
      <div className="arx-field-box arx-look" data-arx-flat="" data-arx-variant="soft" data-arx-tone="neutral" data-arx-wrong={model.refused || undefined} data-arx-mark={model.dialMark(0)} {...pressProps(model, press)}>
        {/* The words of a secret are dots here too, unless it is shown */}
        <span className="arx-typed-text" role="textbox" tabIndex={-1} aria-label={on.typedCalled()} aria-readonly="true" ref={model.stopRef(0)}>
          {secret && <span className="arx-heard">{model.onStage.word(text.length ? "set" : "not_set")}</span>}
          {text.map((letter, i) => (
            <Fragment key={i}>
              {i === caret && <span className="arx-caret" ref={at} data-arx-held={model.held() || undefined} />}
              <span data-letter={i} aria-hidden={secret || undefined}>
                {letter}
              </span>
            </Fragment>
          ))}
          {caret >= text.length && <span className="arx-caret" ref={at} data-arx-held={model.held() || undefined} />}
        </span>
        {secret && <Eye model={model} stop={1} shows={on.typedShown()} press={() => model.eye()} />}
      </div>
    </div>
  );
}
const TypedLine = /* @__PURE__ */ define<TypedLineOptions, TypedLineHandle, TypedLineModel>("typed_line", TypedLineModel, TypedLineView, {});

function Eye<O extends object>({ model, stop, shows, press }: { model: Control<O>; stop: number; shows: boolean; press: () => void }): ReactNode {
  return (
    <button type="button" className="arx-eye" aria-label={model.onStage.word(shows ? "hide" : "show")} ref={model.stopRef(stop)} disabled={!model.enabled()} data-arx-mark={model.dialMark(stop)} {...pressProps(model, press)}>
      <Icon icon="eye" size={sizes.icon.small} />
      {!shows && <span className="arx-eye-strike" />}
    </button>
  );
}

/** A text and the keys to type it, over the whole screen. */
export interface Keys {
  layout: letters.KeyLayout;
  page: letters.KeyPage;
  caret: number;
}
function KeysSheet({ on, keys, closed }: { on: Typing; keys: Keys; closed: () => void }): ReactNode {
  const id = on.id();
  const { metrics } = (on as unknown as Control).onStage;
  return (
    <Sheet id={`${id}-keys`} height={metrics.height} centered onClosed={closed}>
      <KeysIn on={on} keys={keys} id={id} />
    </Sheet>
  );
}
function KeysIn({ on, keys, id }: { on: Typing; keys: Keys; id: string }): ReactNode {
  const line = useRef<TypedLineHandle>(null);
  const board = useRef<KeyboardHandle>(null);
  const close = useOpenIn(() => {
    if (board.current instanceof KeyboardModel) {
      board.current.onStage.focus(board.current, 0);
    }
  });
  // There may be real keys after all
  const typed = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing || event.keyCode === 229 || (event.key === " " && isElement(event.target) && event.target.matches("button"))) {
      return;
    }
    const key = event.key === "Backspace" ? "delete" : letters.count(event.key) === 1 ? event.key : null;
    if (key) {
      line.current?.key(key);
      event.preventDefault();
      event.stopPropagation();
    }
  };
  return (
    <div className="arx-keys" onKeyDown={typed}>
      <TypedLine id={`${id}-text`} on={on} caret={keys.caret} close={close} ref={line} />
      <Keyboard id={`${id}-keyboard`} layout={keys.layout} page={keys.page} secret={on.typedSecret()} onKey={(key) => line.current?.key(key)} onDone={() => line.current?.done()} ref={board} />
    </div>
  );
}

/** Whether its keyboard is open. For what types with the kit's own. */
export abstract class TypingField<O extends AnyFieldOptions> extends Field<O> implements Typing {
  open: Keys | null = null;

  protected openKeys(keys: Keys): void {
    if (!this.open && this.takeDial()) {
      this.open = keys;
      this.notify();
    }
  }
  closedKeys = (): void => {
    this.open = null;
    this.notify();
  };
  override shut(): void {
    if (this.open) {
      this.closedKeys();
    }
  }
  takesKeys(): boolean {
    return this.onStage.canBeUsed(this);
  }
  abstract typedText(): string;
  abstract typedNote(): string;
  abstract typedFine(): boolean;
  typedEnds(_caret: number): boolean {
    return false;
  }
  typedSecret(): boolean {
    return false;
  }
  typedHides(): boolean {
    return this.typedSecret();
  }
  typedCalled(): string {
    return this.called();
  }
  typedShown(): boolean {
    return true;
  }
  showTyped(_shows: boolean): void {}
  abstract takeKey(key: string, caret: number): number;
  abstract takeTyped(text: string): boolean;
  abstract takeDone(): void;
}
export const KeysOf = <O extends AnyFieldOptions>({ model }: { model: TypingField<O> }): ReactNode => model.open && (
    <OpenerContext value={model}>
      <KeysSheet on={model} keys={model.open} closed={model.closedKeys} />
    </OpenerContext>
  );

// --- What fields for text share ----------------------------------------------------------------------------------------------------------

/** What only the web has. */
export interface AutoFill {
  /** What a browser may fill in, as HTML's autocomplete says it. */
  autoComplete?: string;
}
interface LetterOptions extends AnyFieldOptions, AutoFill {
  value?: string | null;
}

/** With something else in place of the letters from one to another. */
const lettersWith = (text: string, from: number, to: number, own: string) => letters.lettersOf(text).toSpliced(from, to - from, own).join("");

const MOST = 255;
const NONE = "_";

/**
 * One line of text. By keyboard and by touch it is the platform's own input. By dial each letter is a part, and so is the free place after the
 * last one: a press holds it, and turning goes through a wheel of letters. The last one and the free place can have nothing in them, which is how
 * a text gets longer and shorter. A press on the free place while it is held and nothing is in it says that the text is done.
 */
abstract class LetterField<O extends LetterOptions> extends TypingField<O> {
  #text: string;
  /** A keyboard has it, and not the dial: then the input itself shows it. */
  #byKeys = false;
  /** Somebody said that it is done, and it isn't fine. */
  #refused = false;

  constructor(stage: StageCore, options: Complete<O>, common: CommonProps) {
    super(stage, options, common);
    const { value } = options as { value?: string | null };
    this.#text = this.#begin(value ?? "");
    this.begins(value, false);
  }
  abstract layout(): letters.KeyLayout;
  most(): number {
    return MOST;
  }
  /** One that isn't valid says so, but what isn't text at all is left out. */
  #begin(text: string): string {
    return letters.isText(text) ? this.normal(letters.first(text, this.most())) : "";
  }
  /** As it is kept. */
  protected normal(text: string): string {
    return text;
  }
  /** A person changed the text. */
  protected abstract edited(): void;
  /** A person is done, and the text is valid. */
  protected finished(): void {}
  protected firstPage(): letters.KeyPage {
    return "letters";
  }
  /** What the dial goes through. */
  protected wheel(): string {
    return letters.wheelOf(this.layout());
  }
  /** Shown while there is nothing in it, and the dial isn't on it. A hint, for who hears it too (307). */
  blank(): string {
    return "";
  }
  /** Drawn where a text would be, while there is none here: that nobody knows it, or that it is elsewhere. It is never in the input. */
  inPlace(): string {
    return this.known() ? "" : UNKNOWN;
  }
  /** Shows dots. */
  hides(): boolean {
    return false;
  }

  value(): string {
    return this.#text;
  }
  override said(): string {
    return this.#text;
  }
  override isEmpty(): boolean {
    return this.known() && this.#text === "";
  }
  protected override emptyByItself(): boolean {
    return true;
  }
  protected override beginAgain(): void {
    this.#text = "";
    this.#refused = false;
  }
  protected override problem(): Reason | null {
    return this.whyNot(this.#text);
  }
  override aside(): { words: string; wrong: boolean } {
    const { words, wrong } = super.aside();
    return { words, wrong: wrong || (this.#refused && !this.isValid()) };
  }
  protected replace(text: string): void {
    if (text === this.#text && this.known()) {
      return;
    }
    const [empty, why] = [this.#text === "", this.whyNot()?.id];
    const came = this.cameToHave();
    this.#text = text;
    this.#refused = false;
    // Of a secret others hear whether there is one and why it won't do, and not even that a letter came
    if (!this.typedSecret() || came || empty !== (text === "") || why !== this.whyNot()?.id) {
      this.changed();
    } else {
      this.stayIn();
      this.forgive();
      this.notify();
    }
  }
  /** The app, or somebody else, says what is in it. */
  protected saidOutside(): void {}
  setValue(text: string): boolean {
    const to = this.normal(text);
    if (this.whyNot(to)) {
      return false;
    }
    this.replace(to);
    this.saidOutside();
    return true;
  }
  override setText(text: string): boolean {
    return this.setValue(text);
  }
  #outside(say: () => void): void {
    const [before, knew] = [this.#text, this.known()];
    say();
    if (before !== this.#text || knew !== this.known()) {
      this.saidOutside(); // An app says the same with each drawing
    }
  }
  override clear(): void {
    this.#outside(() => this.replace(""));
  }
  protected override hold(text: string): void {
    this.#outside(() => this.replace(this.#begin(text)));
  }
  override setUnknown(): void {
    this.#outside(() => super.setUnknown());
  }
  #edit(text: string): void {
    this.forgive();
    if (text !== this.#text) {
      this.byHand(() => this.replace(text));
      this.edited();
    }
  }
  protected override inIt(): string {
    return this.#text;
  }
  override take(text: string): boolean {
    return this.takeTyped(text);
  }
  /** One that says it only when somebody means it: that alone, and not by leaving. */
  protected override sayDone(): void {
    this.finished();
  }
  /** Wherever the caret is, held or not. */
  override enterKey(): boolean {
    if (this.onNone() || !this.typesInto(this.dialed())) {
      return false;
    }
    this.done();
    if (this.held() && this.isValid()) {
      this.onStage.letGo();
    }
    return true;
  }

  // --- The dial --------------------------------------------------------------------------------------------------------------

  letterPlaces(): number {
    return Math.min(letters.count(this.#text), this.most()) + 1; // The free place stays when no more fits: a press there says that it is done
  }
  override parts(): number {
    return this.letterPlaces();
  }
  /** The place that the dial is on, or -1. */
  letterOn(): number {
    const on = this.focusedStop();
    return this.#byKeys || !this.known() || on >= this.letterPlaces() ? -1 : on;
  }
  /** Around the one that the dial is on. A longer text isn't all in view anyway. */
  override pieces(open: boolean): Piece[] {
    const [on, all] = [this.letterOn(), letters.lettersOf(this.#text)];
    const reach = 40;
    return Array.from({ length: this.letterPlaces() }, (_, i) => i)
      .slice(Math.max(0, on - reach), Math.max(0, on) + reach)
      .map((i) => {
        const letter = all[i];
        // What is held has to be seen to be chosen
        return { text: letter === undefined ? NONE : this.hides() && !(open && i === on) ? "•" : letter, first: i, count: 1, faint: letter === undefined, pad: i === on ? 13 : 1 };
      });
  }
  override partName(): string {
    return "";
  }
  protected override change(part: number, steps: number): void {
    this.#edit(letters.turned(this.#text, part, steps, this.wheel(), this.most()));
  }
  override turned(steps: number): void {
    this.#byKeys = false;
    super.turned(steps);
  }
  override nextPart(): boolean {
    if (this.dialed() >= letters.count(this.#text) && this.isValid()) {
      this.finished();
    }
    return false;
  }
  override stopReached(stop: number): void {
    super.stopReached(stop);
    if (this.#byKeys) {
      this.#byKeys = false;
      this.notify();
    }
  }

  // --- The platform's own keyboard ----------------------------------------------------------------------------------------------

  override typesInto(stop: number): boolean {
    return stop < this.letterPlaces();
  }
  override keysCame(): void {
    if (!this.#byKeys) {
      this.#byKeys = true;
      this.notify();
    }
  }
  byKeys(): boolean {
    return this.#byKeys;
  }
  /** All letters are in the one input. */
  override stopElement(stop: number): HTMLElement | null {
    return super.stopElement(stop < this.letterPlaces() ? 0 : stop);
  }
  input(): HTMLInputElement | null {
    const element = this.stopElement(0);
    return element?.matches("input") ? (element as HTMLInputElement) : null;
  }
  /** What is in the input now, and where its caret is, in letters: the dial goes on from there. */
  wrote(text: string, caret = letters.count(text)): void {
    // A secret that is filled in and too long is refused as if it were pasted: a part of it is another one, and nobody would see that
    const count = letters.count(text);
    if (this.typedSecret() && count > this.most() && count - letters.count(this.#text) > 1) {
      this.refuse(this.onStage.because("too_long"));
      return;
    }
    if (this.onStage.focused() !== this) {
      this.onStage.focus(this); // A browser may fill it in while the focus is elsewhere. They come to what was there before that
    }
    this.#edit(this.normal(letters.first(text.replace(/[\u0000-\u001f\u007f-\u009f]/g, ""), this.most())));
    this.onStage.focus(this, clamp(0, caret, this.letterPlaces() - 1));
    this.#byKeys = false;
    this.keysCame();
  }
  /**
   * What is pasted in place of these letters, without the spaces around it. What the field has in it then has to be a value, or nothing
   * changes and refused() says why. Gives what goes there, or null.
   */
  #pasting(text: string, from: number, to: number): string | null {
    const own = this.normal(text.trim());
    if (!own) {
      return null;
    }
    const why = this.whyNot(lettersWith(this.#text, from, to, own));
    if (why) {
      this.refuse(why);
      return null;
    }
    this.forgive();
    return own;
  }
  /** `put`: lets the browser type it, so that it can take that back too. False if it can't. */
  pasted(text: string, from: number, to: number, put: (own: string) => boolean): void {
    const own = this.#pasting(text, from, to);
    if (own === null || put(own)) {
      return;
    }
    this.keysCame();
    this.#edit(lettersWith(this.#text, from, to, own));
    const input = this.input();
    if (this.takeDial(clamp(0, from + letters.count(own), this.letterPlaces() - 1))) {
      this.#byKeys = false;
      this.keysCame();
    }
    if (input) {
      const at = letters.unitsBefore(this.#text, from + letters.count(own));
      input.value = this.#text;
      input.setSelectionRange(at, at);
    }
  }
  /** Enter. */
  done(): void {
    this.#refused = !this.isValid();
    this.notify();
    if (!this.#refused) {
      this.finished();
    }
  }
  /** Where the page's focus is in it. */
  typing(): boolean {
    return this.open !== null || (this.#byKeys && this.input() !== null && activeFrom(this.element) === this.input());
  }
  type(caret = -1): void {
    if (this.onStage.keyboard === "arx") {
      this.openKeys({ layout: this.layout(), page: this.firstPage(), caret: caret < 0 ? letters.count(this.#text) : caret });
      return;
    }
    const input = this.input();
    if (input) {
      const at = caret < 0 ? this.#text.length : letters.unitsBefore(this.#text, caret);
      if (!this.takeDial()) {
        return;
      }
      input.focus();
      input.setSelectionRange(at, at);
      this.keysCame();
    }
  }

  // --- The kit's own --------------------------------------------------------------------------------------------------------------

  override typedText(): string {
    return this.hides() ? "•".repeat(letters.count(this.#text)) : this.#text;
  }
  override typedNote(): string {
    return this.whyNot()?.words ?? this.note();
  }
  override typedFine(): boolean {
    return this.isValid();
  }
  override takeKey(key: string, caret: number): number {
    const count = letters.count(this.#text);
    const at = clamp(0, caret, count);
    if (key === "delete") {
      if (at > 0) {
        this.#edit(letters.remove(this.#text, at - 1));
      }
      return Math.max(0, at - 1);
    }
    if (count >= this.most() || !letters.isText(key)) {
      return at;
    }
    this.#edit(letters.insert(this.#text, at, this.normal(key)));
    return at + 1;
  }
  override takeTyped(text: string): boolean {
    const [before, knew] = [this.#text, this.known()];
    if (!this.byHand(() => this.setValue(text))) {
      return false;
    }
    if (this.#text !== before || !knew) {
      this.edited();
    }
    return true;
  }
  override takeDone(): void {
    this.finished();
  }
}

const inputModes: Readonly<Record<letters.KeyLayout, "text" | "email" | "url" | "decimal" | "numeric">> = { text: "text", email: "email", url: "url", number: "decimal", hex: "text", digits: "numeric" };

/** As if a person had typed it, which can be undone. There is no other way to that, though it is called deprecated. */
const typedByBrowser = (text: string, on: Element): boolean => {
  const page = on.ownerDocument;
  return typeof page.execCommand === "function" && page.execCommand("insertText", false, text);
};

interface LetterViewProps<O extends LetterOptions> {
  model: LetterField<O>;
  before?: ReactNode;
  after?: ReactNode;
  search?: boolean;
}

function LetterView<O extends LetterOptions>({ model, before, after, search = false }: LetterViewProps<O>): ReactNode {
  const names = useFieldNames();
  const stage = model.onStage;
  const [on, open] = [model.letterOn(), model.held()];
  const text = model.value();
  const composing = useRef(false);
  const seen = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    // Set here and not as a prop, as React would write that into the page: a secret has to stay out of it
    const input = model.input();
    if (input && !composing.current && input.value !== text) {
      const at = input.selectionStart;
      input.value = text;
      if (activeFrom(input) === input && at !== null) {
        input.setSelectionRange(Math.min(at, text.length), Math.min(at, text.length));
      }
    }
  });
  useLayoutEffect(() => {
    const [box, letter] = [seen.current, seen.current?.querySelector<HTMLElement>("[data-arx-mark]")];
    if (box && letter) {
      box.scrollLeft = letter.offsetLeft + letter.offsetWidth / 2 - box.clientWidth / 2;
    }
  });
  const wrote = (event: FormEvent<HTMLInputElement>) => {
    if (model.usable()) {
      const { value, selectionStart } = event.currentTarget;
      model.wrote(value, letters.indexAt(value, selectionStart ?? value.length));
    }
  };
  const pasted = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    if (!model.usable()) {
      return;
    }
    const input = event.currentTarget;
    const { value, selectionStart, selectionEnd } = input;
    const from = selectionStart ?? value.length;
    model.pasted(event.clipboardData.getData("text"), letters.indexAt(value, from), letters.indexAt(value, selectionEnd ?? from), (own) => typedByBrowser(own, input));
  };
  const keyed = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      event.stopPropagation(); // Every key is for the input method now
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || !model.usable()) {
      return;
    }
    if (letters.count(event.key) === 1) {
      model.keysCame(); // Also a space, which would press what the dial is on
      event.stopPropagation();
      return;
    }
    if (!model.byKeys()) {
      return; // The dial is on a letter, and the arrows and Enter are the dial
    }
    if (event.key === "Enter") {
      model.enterKey(); // It may be held as well, by a press after the letters
      event.preventDefault();
    } else if (stage.keys && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      stage.pass(model, event.key === "ArrowDown" ? 1 : -1);
      event.preventDefault();
    } else if (event.key === "Escape") {
      return;
    }
    event.stopPropagation(); // The arrows go through the text
  };
  const press = (event: MouseEvent<HTMLElement>) => {
    if (!model.usable()) {
      return;
    }
    const input = model.input();
    if (stage.keyboard === "arx" && !model.held()) {
      model.type(event.target === input && input ? letters.indexAt(text, input.selectionStart ?? text.length) : -1);
      return;
    }
    if (event.target !== input) {
      model.type();
    }
    model.keysCame();
  };
  const layout = model.layout();
  const { wrong } = model.aside();
  const label = model.labelShown();
  const { autoComplete } = model.options;
  const pieces = on >= 0 ? model.pieces(open) : [];
  const inPlace = text === "" && on < 0 ? model.inPlace() : "";
  const letterPart = (one: Piece, mark: "shown" | "held" | undefined): ReactNode => (
    <span key={one.first} className="arx-field-part" data-part={one.first} data-arx-faint={one.faint || undefined} data-arx-mark={mark} style={vars({ "--beside": one.pad })}>
      <span className="arx-field-text">{one.text === " " ? "\u00a0" : one.text}</span>
    </span>
  );
  return (
    <>
      <FieldFrame model={model} names={names} before={before} after={after} mark={model.byKeys() && stage.focused() === model ? "shown" : undefined} press={press}>
        <span className="arx-field-letters">
          <input
            ref={model.stopRef(0)}
            className="arx-text-input"
            type={model.hides() ? "password" : search ? "search" : "text"}
            inputMode={stage.keyboard === "arx" || model.isStill() ? "none" : inputModes[layout]}
            enterKeyHint={search ? "search" : "done"}
            autoComplete={autoComplete || (layout === "email" ? "email" : layout === "url" ? "url" : "off")}
            autoCapitalize={layout === "text" && !model.hides() ? undefined : "off"}
            autoCorrect={layout === "text" ? undefined : "off"}
            spellCheck={layout === "text" && !model.typedSecret() ? undefined : false}
            aria-label={model.heardName() ?? (label ? undefined : model.label() || stage.word(model.what))}
            aria-labelledby={label && !model.heardName() ? names.label : undefined}
            aria-describedby={[names.aside, inPlace && model.known() ? names.place : "", model.hasLine() ? model.nowId : ""].filter(Boolean).join(" ")}
            aria-invalid={(wrong && !model.refused()) || undefined}
            aria-required={model.required() || undefined}
            disabled={!model.enabled()}
            placeholder={(!inPlace && model.blank()) || undefined}
            defaultValue={model.typedSecret() ? undefined : text}
            data-arx-unseen={on >= 0 || undefined}
            onChange={wrote}
            onPaste={pasted}
            onKeyDown={keyed}
            onCompositionStart={() => {
              composing.current = true;
            }}
            onCompositionEnd={(event) => {
              composing.current = false;
              wrote(event);
            }}
          />
          {on >= 0 && (
            <span ref={seen} className="arx-letters" aria-hidden="true">
              <span>
                {pieces.map((one) => letterPart(one, one.first === on ? model.dialMark(on) : undefined))}
              </span>
            </span>
          )}
          {inPlace && (
            <span id={names.place} className="arx-letters" aria-hidden="true">
              <span>{letterPart({ text: inPlace, first: 0, count: 1, faint: !model.known(), pad: 8 }, model.byKeys() ? undefined : model.dialMark(0))}</span>
            </span>
          )}
        </span>
      </FieldFrame>
      <KeysOf model={model} />
    </>
  );
}

// --- TextField -------------------------------------------------------------------------------------------------------------------------------

/** Why a text won't do, by what all of these have in common, and by what the app says. */
function whyNotText(stage: StageCore, text: string, most: number, mayBeEmpty: boolean, validate: ((text: string) => Verdict) | null = null): Reason | null {
  const id = !text && !mayBeEmpty ? "required" : !letters.isText(text) ? "not_text" : letters.count(text) > most ? "too_long" : null;
  if (id) {
    return stage.because(id);
  }
  const { valid = true, why = "", id: own = "" } = validate?.(text) ?? {};
  const reason = stage.because(own || "not_valid");
  return valid ? null : { id: reason.id, words: why || reason.words };
}

type Validated = LetterOptions & { placeholder?: string; maxLength?: number; kind?: letters.KeyLayout; validate?: ((text: string) => Verdict) | null; onChange?: ((text: string, by: By) => void) | null };

/** A text that an app says about whether it will do. */
abstract class ValidatedField<O extends Validated> extends LetterField<O> {
  override layout(): letters.KeyLayout {
    return this.options.kind ?? "text";
  }
  override most(): number {
    return (this.options.maxLength ?? 0) > 0 ? (this.options.maxLength ?? MOST) : MOST;
  }
  override blank(): string {
    return this.options.placeholder ?? "";
  }
  protected override problemOf(text: string): Reason | null {
    return whyNotText(this.onStage, text, this.most(), this.mayBeEmpty(), this.options.validate);
  }
  /** The app has a say about that as well, unless it has said that there may be none. */
  protected override problemOfNone(): Reason | null {
    return this.options.allowEmpty ? this.noValue() : this.problemOf("");
  }
  override hasNote(): boolean {
    return Boolean(this.options.validate);
  }
  protected override edited(): void {
    this.tell(this.options.onChange, this.value());
  }
}

class TextFieldModel extends ValidatedField<TextFieldOptions & AutoFill> implements TextFieldHandle {
  readonly what = "text";

  protected override finished(): void {
    this.tell(this.options.onDone, this.value());
  }
}
export const TextField = /* @__PURE__ */ define<TextFieldOptions, TextFieldHandle, TextFieldModel, AutoFill>("text_field", TextFieldModel, LetterView, { ...defaults.text_field, autoComplete: "" }, begins.text_field);

// --- SecretField ------------------------------------------------------------------------------------------------------------------------------

/** A password: dots, and an eye at the end that shows it. Others only hear whether there is one. */
class SecretFieldModel extends ValidatedField<SecretFieldOptions & AutoFill> implements SecretFieldHandle {
  readonly what = "password";
  #shows = false;

  protected override finished(): void {
    this.tell(this.options.onDone, this.value());
  }
  override parts(): number {
    return this.letterPlaces() + 1; // The last one is the eye
  }
  protected override beside(): number {
    return 1;
  }
  override stopName(stop: number): string {
    return this.#isEye(stop) ? "eye" : super.stopName(stop);
  }
  protected override stopAfter(name: string, was: number): number {
    const to = super.stopAfter(name, was);
    return name === "eye" && this.known() ? this.letterPlaces() : this.#isEye(to) ? to - 1 : to;
  }
  /** Of one that nobody knows there is nothing to show. */
  #isEye(stop: number): boolean {
    return this.known() && stop === this.letterPlaces();
  }
  override holds(): boolean {
    return !this.#isEye(this.onStage.stopOf(this)) && super.holds();
  }
  override activate(stop: number): void {
    if (this.#isEye(stop)) {
      this.show(!this.#shows);
    } else {
      super.activate(stop);
    }
  }
  shows(): boolean {
    return this.#shows;
  }
  show(shows: boolean): void {
    if (shows !== this.#shows) {
      this.#shows = shows;
      this.notify();
    }
  }
  pressEye(): void {
    if (this.usable() && this.takeDial(this.letterPlaces())) {
      this.activate(this.letterPlaces());
    }
  }
  /** Whatever happens from outside ends that it is shown: other words in it, the dial that goes elsewhere, its keys that close, and that it can't be used. */
  protected override saidOutside(): void {
    this.show(false);
  }
  override left(): void {
    super.left();
    this.show(false);
  }
  override shut(): void {
    super.shut();
    this.show(false);
  }
  override closedKeys = (): void => {
    this.open = null;
    this.#shows = false;
    this.notify();
  };
  /** What it is elsewhere is as secret as this. */
  override nowWords(): string {
    return this.onStage.because("changed_elsewhere_unsaid").words;
  }
  override hides(): boolean {
    return !this.#shows;
  }
  override typedSecret(): boolean {
    return true;
  }
  override typedShown(): boolean {
    return this.#shows;
  }
  override showTyped(shows: boolean): void {
    this.show(shows);
  }
  override describe(): Affordance[] {
    const { now: _, ...knows } = this.knows(); // It is as secret as the text
    return [this.action({ label: this.told(this.inWords(this.value() && this.onStage.word("set"))), ...knows })];
  }
  override perform(_id: string, operation: Operation): Result {
    return operation.op !== "invoke" || operation.option !== undefined ? "unsupported" : this.lead(0);
  }
}
const SecretFieldView = ({ model }: ViewProps<SecretFieldModel>): ReactNode => (
  <LetterView model={model} after={model.known() && <Eye model={model} stop={model.letterPlaces()} shows={model.shows()} press={() => model.pressEye()} />} />
);
export const SecretField = /* @__PURE__ */ define<SecretFieldOptions, SecretFieldHandle, SecretFieldModel, AutoFill>("secret_field", SecretFieldModel, SecretFieldView, { ...defaults.secret_field, autoComplete: "current-password" }, begins.secret_field);

// --- UnseenField ------------------------------------------------------------------------------------------------------------------------------

/**
 * A text that is kept elsewhere and never comes here: the app only says whether there is one (297). What is typed takes its place as a whole. Others hear whether there is one, and neither its
 * mark nor what is typed, and the page has only what is typed.
 */
class UnseenFieldModel extends ValidatedField<UnseenFieldOptions & AutoFill> implements UnseenFieldHandle {
  readonly what = "text";
  #entered: boolean | null;
  /** The mark of the one now, that of when somebody began to type, and the one that goes back to the app. */
  #mark: string;
  #began = "";
  #from = "";
  #typesOne = false;
  /** The app was told of what is typed: the next mark that it says is one that they have been told of (299). */
  #told = false;

  constructor(stage: StageCore, options: Complete<UnseenFieldOptions & AutoFill>, common: CommonProps) {
    super(stage, options, common);
    this.#entered = options.entered;
    this.#mark = options.mark;
    this.#begunOrNot();
  }
  entered(): boolean | null {
    return this.#entered;
  }
  /** Something is typed here, or it was said whether there is one. */
  override known(): boolean {
    return this.#entered !== null || this.value() !== "";
  }
  override isEmpty(): boolean {
    return this.#entered === false && this.value() === "";
  }
  /** There is another one by now than when somebody began with what is typed here. */
  another(): boolean {
    return this.#typesOne && this.#began !== this.#mark;
  }
  #begunOrNot(): void {
    const types = this.value() !== "";
    if (types && !this.#typesOne) {
      this.#began = this.#from = this.#mark;
      this.#told = false;
    }
    this.#typesOne = types;
  }
  setEntered(entered: boolean | null): void {
    if (entered !== this.#entered) {
      this.#entered = entered;
      this.changed();
    }
  }
  setMark(mark: string): void {
    if (mark === this.#mark) {
      return;
    }
    this.#mark = mark;
    if (this.#told) {
      this.#from = mark; // What it was refused for: they know of that one by now
      this.#told = false;
    }
    this.notify();
  }
  wasTaken(mark = ""): void {
    this.#entered = true;
    this.#mark = mark;
    this.replace("");
    this.#begunOrNot();
    this.changed();
  }
  override clear(): void {
    if (this.canHaveNone()) {
      this.setEntered(false);
      super.clear();
    }
  }
  override setUnknown(): void {
    this.setEntered(null);
    super.clear();
  }
  protected override replace(text: string): void {
    if (text !== this.value()) {
      super.replace(text);
    }
  }
  /** With nothing typed what is there stays, so that is always fine. */
  override setValue(text: string): boolean {
    if (text !== "" || this.value() === "") {
      return text === "" || super.setValue(text);
    }
    this.replace("");
    this.saidOutside();
    return true;
  }
  protected override takes(key: keyof (UnseenFieldOptions & AutoFill), value: Complete<UnseenFieldOptions & AutoFill>[keyof (UnseenFieldOptions & AutoFill)]): boolean {
    if (key === "entered") {
      this.setEntered(value as boolean | null);
      return true;
    }
    if (key === "mark") {
      this.setMark(value as string);
      return true;
    }
    if (key === "value") {
      this.hold(value as string);
      return true;
    }
    return super.takes(key, value);
  }
  protected override saidOutside(): void {
    this.#begunOrNot();
  }
  protected override problem(): Reason | null {
    return this.value() !== "" ? this.problemOf(this.value()) : this.#entered ? null : this.noValue();
  }
  protected override problemOfNone(): Reason | null {
    return this.noValue();
  }

  // --- What a person does ----------------------------------------------------------------------------------------------------------

  protected override edited(): void {
    this.#begunOrNot();
    super.edited();
  }
  /** Without anything typed nothing is given, and what is there stays (298). */
  protected override finished(): void {
    if (this.value() !== "") {
      this.#give(this.value(), this.#from);
    }
  }
  #give(text: string, from: string): void {
    this.#from = this.#mark; // The same press again means the one that is said to be there by now
    this.#told = true;
    this.#entered = text !== "";
    this.changed();
    this.tell(this.options.onDone, text, from, text !== "");
  }
  protected override takesNone(): void {
    if (!this.mayBeEmpty()) {
      return;
    }
    const from = this.#typesOne ? this.#from : this.#mark;
    if (this.value() !== "") {
      this.byHand(() => this.replace(""));
      this.#begunOrNot();
      this.tellFirst(this.options.onChange, "");
    }
    if (this.value() === "") {
      this.#give("", from);
    }
  }

  // --- How it looks, and what others get ----------------------------------------------------------------------------------------------

  override blank(): string {
    return this.#entered ? "" : super.blank();
  }
  override inPlace(): string {
    return this.#entered ? this.onStage.word("entered") : super.inPlace();
  }
  override letterOn(): number {
    return this.value() === "" && !this.held() ? -1 : super.letterOn();
  }
  override aside(): { words: string; wrong: boolean } {
    const all = super.aside();
    const why = this.whyNot();
    const isNow = this.saysNow() !== "" && all.words === this.nowWords();
    return isNow ? { words: why?.words ?? (this.options.allowEmpty && this.isEmpty() ? this.onStage.word("none") : ""), wrong: all.wrong } : all;
  }
  /** Below the box, and it says nothing of what it is. */
  override hasLine(): boolean {
    return this.another() || this.saysNow() !== "";
  }
  override nowWords(): string {
    return this.onStage.because("another_by_now").words;
  }
  override lineWords(): string {
    return this.nowWords();
  }
  /** It is as secret as one that hides what it has, and yet what is typed can be read. */
  override typedSecret(): boolean {
    return true;
  }
  override typedHides(): boolean {
    return false;
  }
  override describe(): Affordance[] {
    const { now: _, ...knows } = this.knows();
    const { onStage: stage } = this;
    return [this.action({ label: this.told(stage.word(this.#entered === null ? "not_known" : this.#entered ? "entered" : "not_set")), ...knows })];
  }
  override perform(_id: string, operation: Operation): Result {
    return operation.op !== "invoke" || operation.option !== undefined ? "unsupported" : this.lead(0);
  }
}
/** Where a secret has its eye. There is nothing here to look at, and nothing to press. */
const UnseenFieldView = ({ model }: ViewProps<UnseenFieldModel>): ReactNode => (
  <LetterView
    model={model}
    after={
      <span className="arx-eye" aria-hidden="true">
        {model.entered() && model.value() === "" && <Icon icon="lock" size={sizes.icon.small} />}
      </span>
    }
  />
);
export const UnseenField = /* @__PURE__ */ define<UnseenFieldOptions, UnseenFieldHandle, UnseenFieldModel, AutoFill>("unseen_field", UnseenFieldModel, UnseenFieldView, { ...defaults.unseen_field, autoComplete: "off" }, begins.unseen_field);

// --- SearchField ------------------------------------------------------------------------------------------------------------------------------

class SearchFieldModel extends LetterField<SearchFieldOptions & AutoFill> implements SearchFieldHandle {
  readonly what = "search";
  #narrowed: ListModel | null = null;
  #wanted = "";

  override layout(): letters.KeyLayout {
    return "text";
  }
  override most(): number {
    return this.options.maxLength > 0 ? this.options.maxLength : MOST;
  }
  /** Left out by the app, it is in its language. */
  override blank(): string {
    const { placeholder } = this.options;
    return placeholder === defaults.search_field.placeholder ? this.onStage.word("search") : placeholder;
  }
  protected override problemOf(text: string): Reason | null {
    return whyNotText(this.onStage, text, this.most(), this.mayBeEmpty());
  }
  /** The list only shows what fits. */
  narrow(): void {
    const about = this.options.list && handleOf(this.options.list);
    const list = about instanceof ListModel ? about : null;
    const wanted = this.value();
    if (list === this.#narrowed && wanted === this.#wanted) {
      return;
    }
    if (list !== this.#narrowed) {
      this.#narrowed?.showOnly(null);
    }
    this.#narrowed = list;
    this.#wanted = wanted;
    list?.showOnly(wanted ? (one: ListItem) => letters.found(`${one.label ?? ""} ${one.detail ?? ""}`, wanted) : null);
    this.notify();
  }
  narrowed(): ListModel | null {
    return this.#narrowed;
  }
  /** It is gone, so the list shows all again. */
  widen(): void {
    this.#narrowed?.showOnly(null);
    this.#narrowed = null;
  }
  protected override replace(text: string): void {
    super.replace(text);
    this.narrow();
  }
  override setUnknown(): void {
    super.setUnknown();
    this.narrow();
  }
  protected override edited(): void {
    this.tell(this.options.onChange, this.value());
  }
  protected override finished(): void {
    this.tell(this.options.onDone, this.value());
  }
  override hasNote(): boolean {
    return this.options.list !== null;
  }
  override note(): string {
    return this.#narrowed && this.value() ? this.onStage.word("found", { n: this.#narrowed.count() }) : "";
  }
}

function SearchFieldView({ model }: ViewProps<SearchFieldModel>): ReactNode {
  useEffect(() => model.narrow()); // By now the list is there, wherever on the page that is
  const list = model.narrowed();
  useEffect(() => list?.subscribe(() => model.notify()), [list, model]); // It says how many it shows
  useEffect(() => () => model.widen(), [model]);
  const icon = (
    <span className="arx-field-beside">
      <Icon icon="search" size={sizes.icon.small} />
    </span>
  );
  return <LetterView model={model} before={icon} search />;
}
export const SearchField = /* @__PURE__ */ define<SearchFieldOptions, SearchFieldHandle, SearchFieldModel, AutoFill>("search_field", SearchFieldModel, SearchFieldView, { ...defaults.search_field, autoComplete: "" }, begins.search_field);

// --- HostField ------------------------------------------------------------------------------------------------------------------------------------

class HostFieldModel extends LetterField<HostFieldOptions & AutoFill> implements HostFieldHandle {
  readonly what = "host";

  override layout(): letters.KeyLayout {
    return "url";
  }
  protected override wheel(): string {
    return "abcdefghijklmnopqrstuvwxyz0123456789-.:";
  }
  override most(): number {
    return 253;
  }
  protected override normal(text: string): string {
    return text.replace(/[A-Z]/g, (letter) => letter.toLowerCase());
  }
  protected override ends(): boolean {
    return true;
  }
  protected override emptyByItself(): boolean {
    return false;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value());
  }
  protected override finished(): void {
    this.begun.at(this.value());
    this.tellDone();
  }
  protected override firstPage(): letters.KeyPage {
    return /^[0-9.]+$/.test(this.value()) ? "numbers" : "letters";
  }
  kind(): net.HostKind {
    return net.hostKind(this.value());
  }
  protected override problemOf(text: string): Reason | null {
    return net.hostKind(text) === "none" ? this.because("not_a_host") : null;
  }
  override hasNote(): boolean {
    return true;
  }
  override note(): string {
    const kind = this.kind();
    return kind === "none" ? "" : this.onStage.word(`host_${kind}`);
  }
  protected override edited(): void {
    this.tell(this.options.onChange, this.value(), this.isValid());
  }
}
export const HostField = /* @__PURE__ */ define<HostFieldOptions, HostFieldHandle, HostFieldModel, AutoFill>("host_field", HostFieldModel, LetterView, { ...defaults.host_field, autoComplete: "" }, begins.host_field);

// --- CodeField ---------------------------------------------------------------------------------------------------------------------------------------

const DIGITS = "0123456789";
const CAPITALS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

class CodeFieldModel extends TypingField<CodeFieldOptions> implements CodeFieldHandle {
  readonly what = "code";
  /** One for each box. Empty: nothing is in it. */
  #boxes: string[];
  /** What was said about the last one, until something is entered. */
  #why = "";
  /** The one that wasn't right. An app that still says that means nothing by it. */
  #spurned: string | null = null;

  constructor(stage: StageCore, options: Complete<CodeFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#boxes = Array<string>(this.parts()).fill("");
    this.#hold(options.value ?? "");
    this.begins(options.value, false);
  }
  override isEmpty(): boolean {
    return this.known() && !this.#boxes.some(Boolean);
  }
  protected override emptyByItself(): boolean {
    return true;
  }
  protected override beginAgain(): void {
    this.#boxes = Array<string>(this.parts()).fill("");
    this.#why = "";
    this.#spurned = null;
  }
  override parts(): number {
    return clamp(1, Math.trunc(this.options.digits) || 1, 12);
  }
  #wheel(): string {
    return this.options.letters ? DIGITS + CAPITALS : DIGITS;
  }
  #normal(text: string): string {
    return this.options.letters ? letters.upper(text) : text;
  }
  override boxed(): boolean {
    return true;
  }
  override breaks(): boolean {
    return this.parts() > 8;
  }
  override pieces(): Piece[] {
    return this.#boxes.map((text, i) => ({ text, first: i, count: 1, digits: 1, pad: this.parts() <= 6 ? 15 : 8 }));
  }
  override partName(part: number): string {
    return this.onStage.word("part_box", { n: part + 1 });
  }
  override keysFor(): "text" | "numeric" {
    return this.options.letters ? "text" : "numeric";
  }
  override hasNote(): boolean {
    return true;
  }
  isFull(): boolean {
    return this.#boxes.every(Boolean);
  }
  value(): string {
    return this.isFull() ? this.#boxes.join("") : "";
  }
  override said(): string {
    return this.#boxes.some(Boolean) ? this.#boxes.map((box) => box || "-").join("") : "";
  }
  /** What is in the boxes, with a hyphen for an empty one that others come after. */
  entered(): string {
    return this.said().replace(/-+$/, "");
  }
  /** What the app says, also half a code. What the boxes can't have leaves what they had. */
  #hold(text: string): void {
    const said = this.#normal(text);
    if (said === this.#spurned) {
      return;
    }
    this.#spurned = null;
    const boxes = letters.lettersOf(said).map((letter) => (letter === "-" ? "" : letter));
    if (boxes.length > this.parts() || boxes.some((letter) => letter && !this.#wheel().includes(letter))) {
      return;
    }
    if (!this.known() || Array.from({ length: this.parts() }, (_, i) => boxes[i] ?? "").some((letter, i) => letter !== this.#boxes[i])) {
      this.#set(boxes);
    }
  }
  protected override problem(): Reason | null {
    if (this.#why) {
      return { id: "not_right", words: this.#why };
    }
    const empty = !this.#boxes.some(Boolean);
    return this.isFull() || (empty && this.mayBeEmpty()) ? null : this.because(empty ? "required" : "incomplete");
  }
  protected override problemOf(text: string): Reason | null {
    const code = letters.lettersOf(this.#normal(text));
    if (code.length > this.parts() || code.some((letter) => !this.#wheel().includes(letter))) {
      return this.because("not_a_code");
    }
    return code.length < this.parts() ? this.because("incomplete") : null;
  }
  #set(boxes: string[]): void {
    this.#boxes = Array.from({ length: this.parts() }, (_, i) => boxes[i] ?? "");
    this.#why = "";
    this.#spurned = null;
    this.cameToHave();
    this.changed();
  }
  setValue(text: string): boolean {
    if (text && this.problemOf(text)) {
      return false;
    }
    this.#set([...this.#normal(text)]);
    return true;
  }
  override setText(text: string): boolean {
    return this.setValue(text);
  }
  protected override hold(text: string): void {
    this.#hold(text);
  }
  /** The empty text as well: an app that still says that after wrong() means nothing by it. */
  override holdValue(text: string): void {
    this.#hold(text);
  }
  override clear(): void {
    this.setValue("");
  }
  wrong(why = ""): void {
    const spurned = this.entered();
    this.clear();
    this.#spurned = spurned;
    this.#why = why || this.onStage.because("not_right").words;
    this.changed();
    if (this.held()) {
      this.goTo(0); // What is typed next is the first one again
    }
  }
  protected override takes(key: keyof CodeFieldOptions, value: Complete<CodeFieldOptions>[keyof CodeFieldOptions]): boolean {
    if (key === "digits" || key === "letters") {
      Object.assign(this.options, { [key]: value });
      const known = this.known();
      this.#set(this.#boxes.map((box) => (this.#wheel().includes(box) ? box : "")));
      if (!known) {
        this.setUnknown();
      }
      return true;
    }
    return super.takes(key, value);
  }
  override take(text: string): boolean {
    if (text === "") {
      return this.#takeNone();
    }
    if (!this.takeTyped(text)) {
      return false;
    }
    this.ended();
    return true;
  }
  /** None, and only where somebody said that it is a value. */
  #takeNone(): boolean {
    if (!this.options.allowEmpty || !this.mayBeEmpty()) {
      return false;
    }
    if (!this.isEmpty()) {
      this.setValue("");
      this.tellFirst(this.options.onChange, "", true);
    }
    if (this.isEmpty()) {
      this.tell(this.options.onDone, "");
    }
    return true;
  }
  /** What somebody entered last. If something else is there the app has said so, and nobody is done with that. */
  #meant = "";
  #tell(): void {
    this.#meant = this.said();
    if (this.isFull() && this.options.onDone) {
      this.tellFirst(this.options.onChange, this.entered(), true); // What it says by drawing is so before anybody is done
    } else {
      this.tell(this.options.onChange, this.entered(), this.isValid());
    }
  }
  #put(part: number, letter: string): void {
    this.#meant = this.said();
    if (letter !== this.#boxes[part]) {
      this.#set(this.#boxes.with(part, letter));
      this.#tell();
    }
  }
  /** Around, with nothing in it between the last and the first. */
  protected override change(part: number, steps: number): void {
    const all = [...this.#wheel(), ""];
    this.#put(part, all[turnedBy(all.indexOf(this.#boxes[part] ?? ""), steps, all.length)] ?? "");
  }
  override nextPart(): boolean {
    super.nextPart();
    const now = this.dialed();
    if (now + 1 < this.partsThere()) {
      this.goTo(now + 1);
      return true;
    }
    this.#meant = this.said(); // Whoever presses on the last one means what is there
    this.ended();
    return false;
  }
  protected override inIt(): string {
    return this.said();
  }
  protected override ended(): void {
    if (this.isFull() && this.said() === this.#meant) {
      this.tell(this.options.onDone, this.value());
    }
  }
  protected override enter(part: number, run: string): Typed {
    const letter = this.#normal(run.at(-1) ?? "");
    if (!letter || !this.#wheel().includes(letter)) {
      return "refused";
    }
    this.#put(part, letter);
    return "full";
  }
  protected override isBlank(part: number): boolean {
    return !this.#boxes[part];
  }
  protected override empty(part: number): void {
    this.#put(part, "");
  }
  /** At the first empty one, unless one that is full was meant. */
  typeInto(part: number): boolean {
    const empty = this.#boxes.indexOf("");
    this.openKeys({ layout: this.options.letters ? "text" : "digits", page: "letters", caret: this.#boxes[part] ? part : empty });
    return true;
  }
  override typedText(): string {
    return this.#boxes.map((box) => box || NONE).join("");
  }
  override typedNote(): string {
    return this.#why;
  }
  override typedFine(): boolean {
    return this.isFull();
  }
  override typedEnds(caret: number): boolean {
    return this.isFull() && caret === this.parts();
  }
  override takeKey(key: string, caret: number): number {
    const at = clamp(0, caret, this.parts());
    if (key === "delete") {
      if (at > 0) {
        this.#put(at - 1, "");
      }
      return Math.max(0, at - 1);
    }
    return at < this.parts() && this.enter(at, key) === "full" ? at + 1 : at;
  }
  override takeTyped(text: string): boolean {
    const [before, knew] = [this.entered(), this.known()];
    if (!text || !this.setValue(text)) {
      return false;
    }
    this.#meant = this.said();
    if (this.entered() !== before || !knew) {
      this.#tell();
    }
    return true;
  }
  override takeDone(): void {
    this.#meant = this.said();
    this.ended();
  }
}
const CodeFieldView = ({ model }: ViewProps<CodeFieldModel>): ReactNode => (
  <>
    <PartsView model={model} tap={(part) => model.onStage.keyboard === "arx" && model.typeInto(part)} autoComplete="one-time-code" capitals={model.options.letters} />
    <KeysOf model={model} />
  </>
);
export const CodeField = /* @__PURE__ */ define<CodeFieldOptions, CodeFieldHandle, CodeFieldModel>("code_field", CodeFieldModel, CodeFieldView, defaults.code_field, begins.code_field);

// --- HexField -------------------------------------------------------------------------------------------------------------------------------------------

class HexFieldModel extends TypingField<HexFieldOptions> implements HexFieldHandle {
  readonly what = "bytes";
  #bytes: number[];
  /** What is typed with the kit's keyboard. Nothing of it counts before it is done. */
  #draft = "";

  constructor(stage: StageCore, options: Complete<HexFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#bytes = letters.parseBytes(options.value ?? "", this.parts()) ?? this.#zeros();
    this.begins(options.value);
  }
  #zeros(): number[] {
    return Array<number>(this.parts()).fill(0);
  }
  protected override beginAgain(): void {
    this.#bytes = this.#zeros();
  }
  override parts(): number {
    return clamp(1, Math.trunc(this.options.bytes) || 1, 32);
  }
  #group(): number {
    return Math.max(1, Math.trunc(this.options.group) || 1);
  }
  override places(): number {
    return this.options.byDigit ? 2 : 0;
  }
  override breaks(): boolean {
    return this.parts() > 1;
  }
  /** The same number in each row, in whole groups if they are marked. */
  override rowOf(part: number, rows: number): number {
    const count = this.parts();
    const whole = this.options.separator && this.#group() > 1 ? this.#group() : count >= 8 ? 4 : 1;
    const each = Math.ceil(Math.ceil(count / rows) / whole) * whole;
    return Math.min(Math.trunc(part / each), rows - 1);
  }
  override pieces(): Piece[] {
    const { separator } = this.options;
    const close = !separator || this.#group() > 1; // Then the mark gets room from the others
    const on = this.focusedStop() >= 0 && close && this.parts() > 1 ? this.dialed() : -1;
    return this.#bytes.flatMap((byte, i) => [
      ...(i && separator && i % this.#group() === 0 ? [{ text: separator, first: i, count: 0 }] : []),
      { text: this.hasValue() ? net.hexText(byte, 2) : "--", first: i, count: 1, digits: 2, pad: !close ? 4 : on < 0 ? 5 : i === on ? 13 : 3 },
    ]);
  }
  override partName(part: number): string {
    return this.onStage.word("part_byte", { n: part + 1 });
  }
  override spins(part: number): { value: number; min: number; max: number } {
    return { value: this.#bytes[part] ?? 0, min: 0, max: 255 };
  }
  override hasNote(): boolean {
    return true;
  }
  override note(): string {
    return this.focusedStop() >= 0 && this.parts() > 1 ? this.onStage.word("byte_of", { n: this.dialed() + 1, all: this.parts() }) : "";
  }
  value(): string {
    return this.hasValue() ? letters.bytesText(this.#bytes, this.options.separator, this.#group()) : "";
  }
  override said(): string {
    return this.value();
  }
  bytes(): number[] {
    return [...this.#bytes];
  }
  protected override problemOf(text: string): Reason | null {
    return this.because(letters.whyNotBytes(text, this.parts()));
  }
  #set(bytes: number[]): boolean {
    const differs = bytes.length !== this.#bytes.length || bytes.some((byte, i) => byte !== this.#bytes[i]);
    this.#bytes = bytes;
    return this.nowHas(differs);
  }
  #put(bytes: number[]): void {
    if (this.#set(bytes)) {
      this.tellIt();
    }
  }
  protected override hold(text: string): void {
    const bytes = letters.parseBytes(text, this.parts());
    if (bytes) {
      this.#set(bytes);
    }
  }
  setValue(text: string): boolean {
    return this.setText(text);
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value());
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value());
  }
  protected override takes(key: keyof HexFieldOptions, value: Complete<HexFieldOptions>[keyof HexFieldOptions]): boolean {
    if (key === "bytes") {
      this.options.bytes = value as number;
      this.#bytes = this.#zeros().map((zero, i) => this.#bytes[i] ?? zero);
      return true;
    }
    return super.takes(key, value);
  }
  protected override change(part: number, steps: number, place: number): void {
    const byte = this.#bytes[part] ?? 0;
    const [high, low] = [byte >> 4, byte & 15];
    const to = place < 0 ? turnedBy(byte, steps, 256) : place === 0 ? (turnedBy(high, steps, 16) << 4) | low : (high << 4) | turnedBy(low, steps, 16);
    this.#put(this.#bytes.with(part, to));
  }
  protected override enter(part: number, run: string): Typed {
    if (!/^[0-9a-f]{1,2}$/i.test(run)) {
      return "refused";
    }
    this.#put(this.#bytes.with(part, Number.parseInt(run, 16)));
    return run.length === 2 ? "full" : "more";
  }
  protected override goesTo(letter: string, part: number): number {
    return ":- ".includes(letter) ? part + 1 : -1;
  }
  typeInto(part: number): boolean {
    this.#draft = this.hasValue() ? letters.bytesText(this.#bytes) : "";
    this.openKeys({ layout: "hex", page: "letters", caret: this.hasValue() ? 2 * part : 0 });
    return true;
  }
  override typedText(): string {
    return this.#draft;
  }
  override typedNote(): string {
    return this.onStage.word("digits_of", { n: this.#draft.length, all: 2 * this.parts() });
  }
  override typedFine(): boolean {
    return this.#draft.length === 2 * this.parts();
  }
  /** While all digits are there, one that is typed takes the place of the next. */
  override takeKey(key: string, caret: number): number {
    const most = 2 * this.parts();
    const at = clamp(0, caret, this.#draft.length);
    const digits = [...this.#draft];
    let to = at;
    if (key === "delete") {
      to = Math.max(0, at - 1);
      digits.splice(to, at - to);
    } else if (/^[0-9a-f]$/i.test(key) && at < most) {
      digits.splice(at, digits.length === most ? 1 : 0, key.toLowerCase());
      to = at + 1;
    }
    this.#draft = digits.join("");
    this.notify();
    return to;
  }
  override takeTyped(text: string): boolean {
    const bytes = letters.parseBytes(text, this.parts());
    if (bytes) {
      this.#draft = letters.bytesText(bytes);
      this.notify();
    }
    return bytes !== null;
  }
  override takeDone(): void {
    this.byHand(() => this.takeWhole(this.#draft));
  }
}
const HexFieldView = ({ model }: ViewProps<HexFieldModel>): ReactNode => (
  <>
    <PartsView model={model} tap={(part) => model.onStage.keyboard === "arx" && model.typeInto(part)} />
    <KeysOf model={model} />
  </>
);
export const HexField = /* @__PURE__ */ define<HexFieldOptions, HexFieldHandle, HexFieldModel>("hex_field", HexFieldModel, HexFieldView, defaults.hex_field, begins.hex_field);

// --- ColorField -------------------------------------------------------------------------------------------------------------------------------------------

class ColorFieldModel extends Field<ColorFieldOptions> implements ColorFieldHandle {
  readonly what = "color";
  #rgba: number;

  constructor(stage: StageCore, options: Complete<ColorFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#rgba = this.#read(options.value ?? "") ?? 0xff;
    this.begins(options.value);
  }
  protected override beginAgain(): void {
    this.#rgba = 0xff;
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value(), this.#rgba);
  }
  #read(text: string): number | null {
    return colour.whyNotColour(text, this.options.alpha) ? null : (colour.parse(text)?.rgba ?? null);
  }
  override parts(): number {
    return this.options.alpha ? 8 : 6;
  }
  /** Eight are close, so the mark gets room from the others. */
  override pieces(): Piece[] {
    const on = this.focusedStop() >= 0 ? this.dialed() : -1;
    const digits = this.hasValue() ? [...this.value().slice(1)] : Array<string>(this.parts()).fill("-");
    return [{ text: "#", first: 0, count: 0 }, ...digits.map((text, i) => ({ text, first: i, count: 1, digits: 1, pad: !this.options.alpha ? 8 : on < 0 ? 5 : i === on ? 13 : 3 }))];
  }
  override partName(part: number): string {
    return this.partIn(parts.color_field[1].words, part);
  }
  override spins(part: number): { value: number; min: number; max: number } {
    return { value: this.#digit(part), min: 0, max: 15 };
  }
  #digit(part: number): number {
    return (this.#rgba >>> (28 - 4 * part)) & 15;
  }
  override hasNote(): boolean {
    return true;
  }
  override note(): string {
    if (this.focusedStop() >= 0 && this.dialed() < 6) {
      return this.onStage.word((["red", "green", "blue"] as const)[this.dialed() >> 1] ?? "red");
    }
    return this.options.alpha && this.hasValue() ? this.onStage.word("alpha_percent", { n: colour.percentOf(colour.alphaOf(this.#rgba)) }) : "";
  }
  value(): string {
    if (!this.hasValue()) {
      return "";
    }
    return this.options.alpha ? colour.rgbaText(this.#rgba) : colour.rgbText(colour.rgbOf(this.#rgba));
  }
  override said(): string {
    return this.value();
  }
  rgba(): number {
    return this.#rgba;
  }
  protected override problemOf(text: string): Reason | null {
    return this.because(colour.whyNotColour(text, this.options.alpha));
  }
  #set(rgba: number): boolean {
    const differs = rgba !== this.#rgba;
    this.#rgba = rgba;
    return this.nowHas(differs);
  }
  #put(rgba: number): void {
    if (this.#set(rgba)) {
      this.tellIt();
    }
  }
  protected override hold(text: string): void {
    const rgba = this.#read(text);
    if (rgba !== null) {
      this.#set(rgba);
    }
  }
  setValue(text: string): boolean {
    return this.setText(text);
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value(), this.#rgba);
  }
  protected override takes(key: keyof ColorFieldOptions, value: Complete<ColorFieldOptions>[keyof ColorFieldOptions]): boolean {
    if (key === "alpha") {
      this.options.alpha = value as boolean;
      this.#rgba = value ? this.#rgba : colour.withAlpha(colour.rgbOf(this.#rgba), 255);
      this.changed();
      return true;
    }
    return super.takes(key, value);
  }
  #with(part: number, digit: number): number {
    const shift = 28 - 4 * part;
    return ((this.#rgba & ~(15 << shift)) | (digit << shift)) >>> 0;
  }
  protected override change(part: number, steps: number): void {
    this.#put(this.#with(part, turnedBy(this.#digit(part), steps, 16)));
  }
  protected override enter(part: number, run: string): Typed {
    const digit = Number.parseInt(run.at(-1) ?? "", 16);
    if (Number.isNaN(digit)) {
      return "refused";
    }
    this.#put(this.#with(part, digit));
    return "full";
  }
  protected override goesTo(letter: string): number {
    return letter === "#" ? 0 : -1;
  }
}
/** One bit can't show the colour, and the text beside it already says it. What it can show is how much of it there is. */
function ColorFieldView({ model }: ViewProps<ColorFieldModel>): ReactNode {
  const bit = model.onStage.skin.one_bit;
  const swatch = (!bit || model.options.alpha) && (
    <span className="arx-field-beside">
      {model.hasValue() ? <Swatch rgba={model.rgba()} bit={bit} words={false} share={bit} /> : <span className="arx-swatch arx-swatch-none" aria-hidden="true" />}
    </span>
  );
  return <PartsView model={model} before={swatch} />;
}
export const ColorField = /* @__PURE__ */ define<ColorFieldOptions, ColorFieldHandle, ColorFieldModel>("color_field", ColorFieldModel, ColorFieldView, defaults.color_field, begins.color_field);
