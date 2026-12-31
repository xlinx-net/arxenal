import type { DisabledPart, Handle, ListItem, PartName, PartsOptions, ValueOptions } from "../generated/options.ts";
import {
  type ActionAffordance,
  type Affordance,
  type ListAffordance,
  makeId,
  type Operation,
  type RangeAffordance,
  type Result,
  type Source,
  type ToggleAffordance,
} from "./semantics.ts";
import type { By, StageCore } from "./stage.ts";
import type { Has } from "./there.ts";
import type { CommonProps, Complete, Width } from "./types.ts";

/** Where a finger is on a component, in pixels on the page. */
export interface Touch {
  phase: "down" | "drag" | "up" | "cancel";
  x: number;
  y: number;
  /** Since it came down. */
  dx: number;
  dy: number;
  /** It took this drag before. */
  taken?: boolean;
}

/** The arrows of a keyboard: one of the two ways across, or along. */
export type Arrow = "left" | "right" | "up" | "down";

const last = new Set(["value", "low", "high", "chosen", "focused", "at", "point", "unit"]);

/** The options that a person changes too, and whether the app says what they are now. */
export type Said = Readonly<Record<string, boolean>>;

/** Whether two options say the same. Functions always do: only whether there is one matters to what is shown. */
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b) || (typeof a === "function" && typeof b === "function")) {
    return true;
  }
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) {
    return false;
  }
  const plain = (one: object) => Array.isArray(one) || Object.getPrototypeOf(one) === Object.prototype;
  if (!plain(a) || !plain(b)) {
    return false;
  }
  const mine = Object.entries(a);
  const theirs = new Map(Object.entries(b));
  return mine.length === theirs.size && mine.every(([key, value]) => theirs.has(key) && same(value, theirs.get(key)));
}

/**
 * What was there when a person came to something, so that it knows when they leave whether anything is another. What the app says in between is where they begin from, unless that
 * is what they made of it: an app that takes a while to say back what it was told has changed nothing about that.
 */
export class Begun {
  #from = "";
  #is = "";
  /** What a person made of it last. */
  #made: string | null = null;
  at(now: string): void {
    this.#from = this.#is = now;
    this.#made = null;
  }
  is(now: string, byPerson: boolean): void {
    if (now === this.#is) {
      return;
    }
    this.#is = now;
    if (byPerson) {
      this.#made = now;
    } else if (now !== this.#made) {
      this.#made = now === this.#from ? this.#made : null; // The value of before may only be on its way still
      this.#from = now;
    }
  }
  other(): boolean {
    return this.#is !== this.#from;
  }
}

/**
 * One component: what it is, what it can do and how the dial uses it. It lives as long as its React component, which only
 * draws what it says. What it holds changes at once, so whoever asks right after an operation gets the new state.
 */
export abstract class Control<O extends object = object> implements Handle, Source {
  options: Complete<O>;
  element: HTMLElement | null = null;
  /** Where it stands among what is offered, if that isn't where it stands on the page. */
  anchor: HTMLElement | null = null;
  /** Given by the stage, the first time that somebody asks. */
  idGiven = "";
  /** What it wanted when it came. Other words since then don't change that. */
  wanted = "";
  /** It came with another one, whose id is the beginning of its own. */
  partOf: { readonly whole: Control; readonly ending: string } | null = null;
  /** The component that it is in, such as a card. What lies over the page is in none. */
  holder: Control | null = null;
  /** The app says in this drawing that what it is in is disabled or hidden. That itself hears of it only after what is in it. */
  aroundGoes = false;
  /** The same of the drawing before. */
  #aroundWent = false;
  /** Taken off the screen by remove(). */
  removed = false;
  readonly onStage: StageCore;
  #given: Complete<O>;
  #id = "";
  #label: string | null = null;
  /** By `aria-label`, which nobody sees. */
  #called: string | null = null;
  #enabled = true;
  #why = "";
  #hidden = false;
  #learning = false;
  #assigned = "";
  #width: Width | null = null;
  #common: CommonProps = {};
  /** While options are taken over: what comes with them. */
  #next: CommonProps | null = null;
  #version = 0;
  /** Those of its parts that can't be changed now. */
  #partsOff: readonly DisabledPart[] = [];
  /** The parts that a finger or another hand has moved and still has. */
  readonly #inFinger = new Set<string>();
  /** What the app said of these meanwhile, and how that is done. */
  readonly #waiting = new Map<string, () => void>();
  readonly #listeners = new Set<() => void>();
  readonly #stops = new Map<number, HTMLElement>();
  readonly #refs = new Map<number, (element: HTMLElement | null) => () => void>();

  constructor(stage: StageCore, options: Complete<O>, common: CommonProps) {
    this.onStage = stage;
    this.options = { ...options };
    this.#given = options;
    this.#enabled = !common.disabled;
    this.#why = common.whyDisabled ?? "";
    this.#hidden = common.hidden ?? false;
    this.#learning = common.learning ?? false;
    this.#called = common["aria-label"] ?? null;
    this.#common = common;
    this.#partsOff = (options as PartsOptions).disabledParts ?? [];
  }

  // --- What each component says about itself ---------------------------------------------------------------------------

  /** The id it wants. Another number is added if it was taken. */
  abstract wants(): string;
  protected abstract ownName(): string;
  /** Several of what it offers are one thing, so each of them says of which. */
  isGroup(): boolean {
    return false;
  }
  /** For what came with it, whose value is a part of its own: whether it has one. A wheel of a date that nobody knows has nothing in it. */
  valueIs(): Has {
    return "value";
  }
  /** What it adds to its id for each thing that it offers, if that isn't one with the id itself. */
  suffixes(): readonly string[] {
    return [];
  }
  /** All that nobody else can have, also of what comes with it and has ids of its own. */
  reserves(): readonly string[] {
    return this.suffixes();
  }
  /** The stop that the dial is on now, after the app gave it something else. -1 if what it was on is gone. */
  protected stopAfter(name: string, _was: number): number {
    return Array.from({ length: this.stops() }, (_, i) => this.stopName(i)).indexOf(name);
  }
  /** What this stop is, so that the dial stays on it when others come before it. */
  stopName(stop: number): string {
    return String(stop);
  }

  stops(): number {
    return 0;
  }
  /** A press keeps the dial on it, and turning changes it. */
  holds(): boolean {
    return false;
  }
  /** If it holds the dial, a keyboard's Tab that comes to it holds it as well, so that the arrows change it there. */
  heldByTab(): boolean {
    return true;
  }
  /** It is all there is for the dial, so it never lets go. */
  keepsDial(): boolean {
    return false;
  }
  /** Whether anything at this stop can be changed now. The dial passes by one where nothing can. */
  canUse(_stop: number): boolean {
    return true;
  }
  activate(_stop: number): void {}
  turned(_steps: number): void {}
  /**
   * A click that has no length and no place: a screen reader, a voice, a switch, or a tap beside all controls with a dial that only turns. What has to be held or slid
   * asks then.
   */
  clicked(stop: number): void {
    if (this.takeDial(stop, this.holds()) && !this.holds()) {
      this.activate(stop);
    }
  }
  /** `back` is for something in it first. False if there is nothing to go back from. */
  goBack(): boolean {
    return false;
  }
  /** A press while it holds the dial: true if there is more to set. */
  nextPart(): boolean {
    return false;
  }
  /** Which of its parts the dial changes, for those that have several. */
  part(): number {
    return 0;
  }
  setPart(_part: number): void {}
  /** What a person types goes to this stop, so a keyboard that comes to it doesn't hold it. */
  typesInto(_stop: number): boolean {
    return false;
  }
  /** Letters go into it while the dial is on this stop, whoever takes them there. So it shows that it has the focus also where nothing else does. */
  takesLetters(stop: number): boolean {
    return this.typesInto(stop);
  }
  /** It is on the stage from now on. */
  came(): void {}
  /** The page's own focus came here, by Tab, a pointer or a screen reader. */
  keysCame(): void {}
  stopReached(_stop: number): void {}
  /** The dial holds it from now on. */
  taken(): void {}
  /** The dial went to something else. */
  left(): void {}
  /** The focus came to it, or to something in it, from elsewhere. */
  comeTo(): void {}
  /** And it is neither on it nor on anything in it any more. */
  goneFrom(): void {}
  /** Enter, on a keyboard that is really there. True if that is something else here than a press. */
  enterKey(): boolean {
    return false;
  }
  /** Whether it matters how long a press is, so that it gets both ends of one. All else is pressed when that begins. */
  heldDown(): boolean {
    return false;
  }
  pushed(_down: boolean): void {}
  /** Turning while a hand has it down is for it. Otherwise that ends the press, and goes on. */
  turnsWhileDown(): boolean {
    return false;
  }
  /** The page's own focus went elsewhere, so nobody will hear of the key that comes up. A finger may still be on it. */
  keysLeft(): void {
    this.interrupted();
  }
  /** It can't be used any more, so what it had opened for its own use isn't open either. */
  shut(): void {}
  /** Set by whoever follows a finger on it: that is over, and what the finger still does is for nobody. */
  dragLost: (() => void) | null = null;
  /** The dial, a finger or a key let go of what they held, or it can't be used any more. */
  released(): void {}
  /** It was disabled or hidden, by itself or with what it is in, and nobody is at it any more. */
  protected lost(): void {}
  /** Something is open over it from now on. */
  covered(): void {}
  /** It lies over the page, so it can be used whatever becomes of what it is written in. */
  liesOver(): boolean {
    return false;
  }
  /** It comes into this, which may be disabled already. */
  comesInto(around: Control | null): void {
    this.holder = this.liesOver() ? null : around;
    if (!this.enabled()) {
      this.lost();
    }
  }
  isIn(other: Control): boolean {
    for (let at = this.holder; at; at = at.holder) {
      if (at === other) {
        return true;
      }
    }
    return false;
  }
  /** Whatever a hand is doing with it is over, and nobody meant that: something came over it, or it was disabled or went. */
  interrupted(): void {}
  touch(_touch: Touch): boolean {
    return false;
  }
  /** Something in it has to be seen. True if nothing else has to scroll for that. */
  bringIntoView(_element: Element): boolean {
    return false;
  }
  /** Only pages: false if it was at the end. */
  scrollBy?(pixels: number): boolean;
  /** It only says something for a while, and isn't part of a page. */
  isNotice(): boolean {
    return false;
  }
  /** How far an arrow turns it while it is held. */
  arrow(arrow: Arrow): number {
    return arrow === "right" || arrow === "down" ? 1 : -1;
  }
  describe(): Affordance[] {
    return [];
  }
  perform(_id: string, _operation: Operation): Result {
    return "unsupported";
  }
  operate(id: string, operation: Operation): Result {
    return this.perform(id, operation);
  }
  /** Does something after which its stops may be others. The dial stays on what it was on, by its name. */
  protected rearranged(change: () => void): void {
    const stop = this.onStage.stopOf(this);
    const name = stop >= 0 && stop < this.stops() ? this.stopName(stop) : null;
    change();
    if (name !== null && (stop >= this.stops() || this.stopName(stop) !== name)) {
      this.onStage.shift(this, this.stopAfter(name, stop));
    }
  }
  /** An option that is only drawn: others don't get it, and hear nothing of it. */
  protected onlyShown(_key: keyof O): boolean {
    return false;
  }
  /** An option changed that isn't only drawn. True if this took care of it. */
  protected takes(_key: keyof O, _value: Complete<O>[keyof O]): boolean {
    return false;
  }
  /** All options are taken over. For those that only make sense together, as the parts of a colour do. */
  protected tookOver(_next: Complete<O>, _said: Said): void {}
  /**
   * The app drew it again: what it gave until now, and what it gives now. For functions that are data, as they may answer
   * something else, and for what has to stay with something that is elsewhere now.
   */
  protected followed(_before: Complete<O>, _now: Complete<O>, _said: Said): void {}
  /** Something in it was drawn. Whoever shows how much there is looks again. */
  look?(): void;

  // --- For what a person can close ------------------------------------------------------------------------------------------

  /** It was closed, or its time was over, and the app still draws it. With other words it is another one, and comes back. */
  protected over = false;
  /** What it says to a person. */
  protected says(_options: Complete<O>): readonly string[] {
    return [];
  }
  protected comeBack(): void {
    this.removed = false;
    this.notify();
  }
  /** Whether the app wants it hidden, whatever a person did. */
  protected appHides(): boolean {
    return this.#common.hidden ?? false;
  }

  // --- What an app can call on any of them ------------------------------------------------------------------------------

  obj(): HTMLElement | null {
    return this.element;
  }
  stage(): StageCore {
    return this.onStage;
  }
  /** Once it is gone, what it was. */
  id(): string {
    this.onStage.resolve();
    this.#id = this.idGiven || this.#id;
    return this.#id;
  }
  label(): string {
    return this.#label ?? this.#called ?? this.ownName();
  }
  /** Without what only a screen reader and others are told. */
  labelShown(): string {
    return this.#label ?? this.ownName();
  }
  /** `aria-label` of what draws its label inside: only a name that isn't what is drawn. */
  heardName(): string | undefined {
    return this.#label === null && this.#called !== null ? this.#called : undefined;
  }
  /** What it is, for one that nobody gave a name. */
  nameless(kind: Affordance["kind"]): string {
    return this.onStage.nameless(kind);
  }
  setLabel(label: string): void {
    if (label !== this.label()) {
      this.#label = label;
      this.changed();
    }
  }
  name(label: string): void {
    this.setLabel(label);
  }
  /** Not by itself, nor with anything that it is in. */
  enabled(): boolean {
    return this.#enabled && (this.holder?.enabled() ?? true);
  }
  /** What the nearest that is disabled and says why says: this one, or something that it is in. */
  whyDisabled(): string {
    return (this.#enabled ? "" : this.#why) || (this.holder?.whyDisabled() ?? "");
  }
  /** What is in it is disabled with it, and stays so by itself if it was. */
  setEnabled(enabled: boolean, why = ""): void {
    if (enabled !== this.#enabled || (!enabled && why !== this.#why)) {
      this.#enabled = enabled;
      this.#why = why;
      this.#passOn(!enabled);
    }
  }
  /** From the outside in. What is let go of may lead to anything, also to others in here being taken away. */
  #passOn(lost: boolean): void {
    for (const one of [this, ...this.onStage.within(this)]) {
      if (one !== this && !this.onStage.has(one)) {
        continue;
      }
      this.onStage.check(one);
      if (lost) {
        one.lost();
      }
      one.changed();
    }
  }

  // --- A mark that somebody else gives ---------------------------------------------------------------------------------------------------

  /** As the options `markedPart` and `markedPartHeld`. For what is one control it does nothing. It is only drawn: nothing is told, and others don't notice. */
  setMarkedPart(markedPart: string, markedPartHeld = false): void {
    const own = this.options as PartsOptions;
    if (own.markedPart !== undefined && (own.markedPart !== markedPart || own.markedPartHeld !== markedPartHeld)) {
      Object.assign(own, { markedPart, markedPartHeld });
      this.notify();
    }
  }
  /** Whether it has a part with this name now: `disabledParts` has the same. */
  protected hasPart(_part: string): boolean {
    return false;
  }
  /** The place for the dial whose mark is that of this part, or -1 where the component draws it elsewhere, as one place can be for two. */
  protected placeFor(_part: string): number {
    return -1;
  }
  /** The part that somebody else has marked, if it is there. While one is, the component draws no other mark. */
  marksPart(): { readonly part: string; readonly held: boolean } | null {
    const { markedPart: part, markedPartHeld: held = false } = this.options as PartsOptions;
    return part && this.hasPart(part) ? { part, held } : null;
  }
  /** What there is to draw around this part of it. */
  partMark(part: string): "shown" | "held" | undefined {
    const given = this.marksPart();
    return given?.part === part ? (given.held ? "held" : "shown") : undefined;
  }
  /** It has a mark by somebody else, or what it came with has. */
  marksGiven(): boolean {
    return this.marksPart() !== null || (this.partOf?.whole.marksPart() ?? null) !== null;
  }

  // --- One part that can't be changed now, while the others can --------------------------------------------------------------------------

  /** As the option. For what is one control it does nothing. */
  setDisabledParts(parts: DisabledPart[]): void {
    const own = this.options as PartsOptions;
    if (own.disabledParts && !same(own.disabledParts, parts)) {
      own.disabledParts = parts;
      this.#partsAre(parts);
      this.changed();
    }
  }
  /** Why this one can't be, by the component's own word for it, or nothing if it can. */
  off(part: string): DisabledPart | undefined {
    return this.#partsOff.find((one) => one.part === part);
  }
  /** What others see of that. It goes over what the whole says, as the nearest reason counts. */
  protected sayOff(part: string): { enabled?: false; why?: string } {
    const off = this.off(part);
    return off ? { enabled: false, ...(off.why ? { why: off.why } : {}) } : {};
  }
  /** The one that the dial holds, or nothing. */
  protected partInHand(): string | null {
    return null;
  }
  /** What a hand has and can't be changed any more it lets go of. The dial stays on the component. */
  #partsAre(parts: readonly DisabledPart[]): void {
    const hand = this.held() ? this.partInHand() : null;
    this.#partsOff = parts;
    const had = [...this.#inFinger];
    for (const part of had.filter((one) => this.off(one))) {
      this.handGone(part);
    }
    const [left] = had.filter((one) => this.hasFinger(one));
    if (hand !== null && this.off(hand) && !(left !== undefined && this.takeUp(left))) {
      this.onStage.letGo();
    }
    if (had.length && left === undefined) {
      this.dragLost?.(); // It has to come down anew, and never takes what is beside that instead
    }
    this.partsAreOff();
    this.onStage.check(this);
  }
  /** A finger that had two of its parts goes on with this one, and the dial with it. False if that can't be. */
  protected takeUp(_part: string): boolean {
    return false;
  }
  /** Other parts of it can't be changed from now on. For what holds something that `partInHand` doesn't know. */
  protected partsAreOff(): void {}

  // --- What the app calls its parts -----------------------------------------------------------------------------------------------------------

  /** As the option. For what is one control it does nothing. */
  setPartNames(partNames: PartName[]): void {
    const own = this.options as PartsOptions;
    if (own.partNames && !same(own.partNames, partNames)) {
      own.partNames = partNames;
      this.changed();
    }
  }
  /** What the app says of one. What came with a component is one of that one's parts. */
  #partNamed(part: string): PartName | undefined {
    return (this.options as PartsOptions).partNames?.find((one) => one.part === part);
  }
  /** What others hear for it: never nothing. `otherwise`: the kit's own word, here and below. */
  heardPart(part: string, otherwise: string): string {
    return this.#partNamed(part)?.name || otherwise;
  }
  /** What is written for it: nothing, if the app leaves the name out. */
  writtenPart(part: string, otherwise: string): string {
    const own = this.#partNamed(part);
    return own ? (own.name ?? "") : otherwise;
  }
  /** Where only a letter stands for it. */
  letterFor(part: string, otherwise: string): string {
    const own = this.#partNamed(part);
    return own?.letter || [...(own?.name ?? "")][0] || otherwise;
  }

  // --- When a person is done with it ------------------------------------------------------------------------------------------------------------

  /** Where a person began, for what tells when they are done. */
  protected readonly begun = new Begun();
  #byHand = false;
  /** What changes in here is changed by a person, or by another program in their place, and not by the app. */
  protected byHand<T>(run: () => T): T {
    return this.#changedBy(true, run);
  }
  protected isByHand(): boolean {
    return this.#byHand;
  }
  #changedBy<T>(hand: boolean, run: () => T): T {
    const before = this.#byHand;
    this.#byHand = hand;
    try {
      return run();
    } finally {
      this.#byHand = before;
    }
  }

  // --- What the app answers ----------------------------------------------------------------------------------------------------------------------

  /** How often the app was told of something, or would have been if it listened. */
  #tellings = 0;
  /** Whether that told the app of anything. It may have said no by now, so what is there says nothing about it. */
  protected hasTold(run: () => void): boolean {
    const before = this.#tellings;
    run();
    return this.#tellings !== before;
  }
  /**
   * Somebody gave a whole value at once. `tell` tells the app, and gets its answer drawn if `done` is told to anybody. True if that value is there still: if not, what is there is the
   * app's own, and nobody is done with that.
   */
  protected isKept(tell: () => void, done: unknown, value: () => unknown, given = value()): boolean {
    if (done) {
      this.onStage.heed(tell);
    } else {
      tell();
    }
    return value() === given;
  }

  // --- A hand that is ahead of the app ------------------------------------------------------------------------------------------------------

  /**
   * A finger moves this part of it from now on, until it is up or was taken away: that part goes by the finger, which is ahead of an app that answers late. To be said before
   * each value that a drag sets. For the dial it isn't: that says one step more, and not where it is.
   */
  protected fingerHas(part = ""): void {
    this.#inFinger.add(part);
  }
  hasFinger(part = ""): boolean {
    return this.#inFinger.has(part);
  }
  /**
   * What the app says of a part that a finger has waits until that is up, and only the last of it counts. True: `said` is kept, and is done then. It goes by what is so, and
   * never by how long ago something was.
   */
  protected waitsFor(part: string, said: () => void): boolean {
    if (!this.hasFinger(part)) {
      return false;
    }
    this.#waiting.set(part, said);
    return true;
  }
  /** A person set this part, and the app is about to hear of it. What it said before that is older, and doesn't count any more. */
  protected outdated(part = ""): void {
    this.#waiting.delete(part);
  }
  /** The hand that had this part has it no more: now what the app said last of it is so. */
  protected handGone(part: string): void {
    const said = this.#waiting.get(part);
    this.#waiting.delete(part);
    if (this.#inFinger.delete(part)) {
      said?.();
      this.notify(); // An app that says all the time what it is says it again
    }
  }
  /** What fingers and other hands have now. */
  protected inFingers(): string[] {
    return [...this.#inFinger];
  }
  /** The finger that was on it is up, or was taken away. */
  fingerGone(): void {
    const said = [...this.#waiting.values()];
    const had = this.#inFinger.size > 0;
    this.#inFinger.clear(); // All at once, as what the app said of one may say another as well
    this.#waiting.clear();
    for (const how of said) {
      how();
    }
    if (had) {
      this.notify(); // An app that says all the time what it is says it again
      this.partOf?.whole.notify(); // A strip writes the level of its fader
    }
  }
  hidden(): boolean {
    return this.#hidden;
  }
  setHidden(hidden: boolean): void {
    if (hidden !== this.#hidden) {
      this.#hidden = hidden;
      this.#passOn(hidden);
    }
  }
  /**
   * It is on, and to be seen, though maybe something covers it. What the app says of that in the same drawing counts
   * already.
   */
  protected canBeUsed(): boolean {
    const [now, next] = [this.#common, this.#next];
    const goes = (next?.disabled && !now.disabled) || (next?.hidden && !now.hidden) || (this.aroundGoes && !this.#aroundWent);
    return !goes && this.enabled() && !this.onStage.hides(this);
  }
  /** The same, and nothing covers it: whether it follows a control in the hand. */
  protected canFollow(): boolean {
    return this.canBeUsed() && this.onStage.onTop(this);
  }
  /** Whether a person can reach it now: it is on, and there, and nothing lies over it. */
  usable(): boolean {
    return this.enabled() && !this.removed && this.onStage.reaches(this);
  }
  width(): Width | null {
    return this.#width ?? ("width" in this.options ? (this.options.width as Width) : null);
  }
  /** It waits to be given a control somewhere else. It can be used as before, and no time ends it. */
  learning(): boolean {
    return this.#learning;
  }
  setLearning(learning: boolean): void {
    if (learning !== this.#learning) {
      this.#learning = learning;
      this.changed();
    }
  }
  /** It has this control now, in the app's words, and doesn't wait any more. */
  assign(to: string): void {
    this.#assigned = to;
    this.#learning = false;
    this.changed();
  }
  /** What it was assigned to, or nothing. */
  assigned(): string {
    return this.#assigned;
  }
  setWidth(width: Width): void {
    this.#width = width;
    this.notify();
  }
  remove(): void {
    if (!this.removed) {
      this.removed = true;
      this.onStage.remove(this);
      this.notify();
    }
  }

  // --- What an app or a form says about a value ------------------------------------------------------------------------------

  /** What it is set to wasn't sent yet. */
  setChanged(changed: boolean): void {
    this.#say({ changed });
  }
  /** What it is elsewhere by now. */
  setNow(now: string): void {
    this.#say({ now });
  }
  #say(more: ValueOptions): void {
    Object.assign(this.options, more);
    this.changed();
  }
  isChanged(): boolean {
    return (this.options as ValueOptions).changed ?? false;
  }
  saysNow(): string {
    return (this.options as ValueOptions).now ?? "";
  }
  /** It has room of its own for both, as a field has beside its label. All others get a dot at their corner, and a line below. */
  saysItself(): boolean {
    return false;
  }
  /** The id of that line, and of what only somebody hears who doesn't see the screen. */
  nowId = "";
  hasLine(): boolean {
    return !this.saysItself() && this.saysNow() !== "";
  }
  lineWords(): string {
    return this.onStage.wordsNow(this.saysNow());
  }
  /** What there is to hear about it besides what it is and what it has. */
  protected alsoHeard(): readonly string[] {
    return [];
  }
  moreHeard(): string {
    const { onStage: stage } = this;
    return stage.sentences(...this.alsoHeard(), this.#learning ? stage.word("learning") : "", this.#assigned && stage.word("assigned_to", { what: this.#assigned }));
  }
  /** The ids of both, as far as there are any. */
  describedBy(...more: (string | undefined)[]): string | undefined {
    const all = [...more, this.hasLine() ? this.nowId : "", this.moreHeard() ? `${this.nowId}-more` : ""];
    return all.filter(Boolean).join(" ") || undefined;
  }
  /** Both, for others. */
  protected form(): { changed?: true; now?: string } {
    const now = this.saysNow();
    return { ...(this.isChanged() ? { changed: true } : {}), ...(now ? { now } : {}) };
  }

  /** Of a part or a list of it: what the whole says about its value isn't repeated. */
  protected quiet<T extends Affordance>(one: T): T {
    const { changed: _, now: __, ...rest } = one;
    return rest as T;
  }

  // --- For React ----------------------------------------------------------------------------------------------------------

  /**
   * It was drawn again with these. What a person changes too is what the app says in `said`, also if that is the same as
   * before, and otherwise it is left alone. The rest keeps what the app set since until the app gives another one.
   * `byApp`: the app drew it, and it didn't only draw itself.
   */
  update(next: Complete<O>, common: CommonProps, said: Said = {}, byApp = true): void {
    this.#changedBy(false, () => this.#update(next, common, said, byApp));
  }
  #update(next: Complete<O>, common: CommonProps, said: Said, byApp: boolean): void {
    const before = this.#given;
    this.#given = next;
    const words = this.ownName();
    this.rearranged(() => this.#take(before, next, common, said, words));
    this.#aroundWent = this.aroundGoes;
    if (byApp) {
      this.followed(before, next, said);
      if (common.learning !== undefined) {
        this.setLearning(common.learning); // As with a value: while the app says it, it is so
      }
      if (this.over && !same(this.says(before), this.says(next))) {
        this.over = false;
        this.comeBack();
      }
    }
  }
  #take(before: Complete<O>, next: Complete<O>, common: CommonProps, said: Said, words: string): void {
    let differs = false;
    let redrawn = false;
    this.#next = common;
    // What is chosen comes after what there is to choose from
    const keys = Object.keys(next).sort((a, b) => Number(last.has(a)) - Number(last.has(b))) as (keyof O)[];
    for (const key of keys) {
      const own = said[key as string];
      if (own !== undefined) {
        if (own && !this.takes(key, next[key]) && !same(this.options[key], next[key])) {
          this.options[key] = next[key];
          differs = true;
        }
        continue;
      }
      if (Object.is(before[key], next[key])) {
        continue;
      }
      if (same(before[key], next[key])) {
        if (this.options[key] === before[key]) {
          this.options[key] = next[key]; // The same words with newer functions in them
        }
        continue;
      }
      if (this.onlyShown(key) || key === "markedPart" || key === "markedPartHeld") {
        this.options[key] = next[key];
        redrawn = true;
        continue;
      }
      differs = true;
      if (!this.takes(key, next[key])) {
        this.options[key] = next[key];
      }
    }
    this.tookOver(next, said);
    const { disabledParts } = this.options as PartsOptions;
    if (disabledParts && disabledParts !== this.#partsOff) {
      this.#partsAre(disabledParts);
    }
    this.#next = null;
    if (differs) {
      if (this.ownName() !== words) {
        this.#label = null; // The app says what it is called again
      }
      if ((next as { id?: string }).id !== (before as { id?: string }).id) {
        this.onStage.rename(this); // Another label doesn't change its id
      }
      this.changed();
    } else if (redrawn) {
      this.notify();
    }
    if ((common.disabled ?? false) !== (this.#common.disabled ?? false) || (common.disabled && (common.whyDisabled ?? "") !== (this.#common.whyDisabled ?? ""))) {
      this.setEnabled(!common.disabled, common.whyDisabled);
    }
    if ((common.hidden ?? false) !== (this.#common.hidden ?? false)) {
      this.setHidden(common.hidden ?? false);
    }
    if (common["aria-label"] !== this.#common["aria-label"]) {
      this.#called = common["aria-label"] ?? null;
      this.changed();
    }
    if (common.learning === undefined && this.#common.learning) {
      this.setLearning(false);
    }
    this.#common = common;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };
  version = (): number => this.#version;
  /** It has to be drawn again. */
  notify(): void {
    this.#version++;
    for (const listener of [...this.#listeners]) {
      listener();
    }
  }
  /** What it says about itself changed too. */
  changed(): void {
    this.onStage.registry.changed();
    this.notify();
  }

  rootRef = (element: HTMLElement | null): (() => void) => {
    this.element = element;
    return () => {
      this.element = null;
    };
  };
  /** The ref of an element that is its only stop too. */
  rootStop = (element: HTMLElement | null): (() => void) => {
    const [leave, unreach] = [this.rootRef(element), this.stopRef(0)(element)];
    return () => {
      leave();
      unreach();
    };
  };
  /** The ref of what a keyboard and a screen reader reach for this stop, or this part of it. */
  stopRef(stop: number, part = 0): (element: HTMLElement | null) => () => void {
    const key = stop * 8 + part;
    const known = this.#refs.get(key);
    if (known) {
      return known;
    }
    const ref = (element: HTMLElement | null) => {
      if (element) {
        this.#stops.set(key, element);
        element.dataset.arxStop = ""; // Its mark takes the place of the browser's ring
        this.onStage.reach(element, { control: this, stop, part });
      }
      return () => {
        this.#stops.delete(key);
        if (element) {
          delete element.dataset.arxStop;
          this.onStage.unreach(element);
        }
      };
    };
    this.#refs.set(key, ref);
    return ref;
  }
  stopElement(stop: number): HTMLElement | null {
    return this.#stops.get(stop * 8 + this.part()) ?? this.#stops.get(stop * 8) ?? null;
  }

  // --- The app ---------------------------------------------------------------------------------------------------------------

  /**
   * Tells the app what was done, and last by whom, but nothing to what takes nothing. Not once it is gone. The app may do anything in there, so look afterwards
   * what is still so.
   */
  protected tell(told: (() => void) | null | undefined): void;
  protected tell<A extends readonly unknown[]>(told: ((...what: [...A, By]) => void) | null | undefined, ...what: A): void;
  protected tell(told: unknown, ...what: unknown[]): void {
    this.#tellings++;
    if (typeof told === "function" && this.onStage.has(this)) {
      this.#changedBy(false, () => (told as (...what: unknown[]) => void)(...what, ...(what.length ? [this.onStage.by()] : [])));
    }
  }
  /** The same where more is to be done after it: what the app says because of it is so by then. */
  protected tellFirst(told: (() => void) | null | undefined): void;
  protected tellFirst<A extends readonly unknown[]>(told: ((...what: [...A, By]) => void) | null | undefined, ...what: A): void;
  protected tellFirst(told: unknown, ...what: unknown[]): void {
    this.#tellings++;
    if (typeof told === "function" && this.onStage.has(this)) {
      const by = this.onStage.by();
      this.#changedBy(false, () => this.onStage.heed(() => (told as (...what: unknown[]) => void)(...what, ...(what.length ? [by] : []))));
    }
  }
  /**
   * The end of something that the app was told the beginning of. It is owed also when this is gone: then as soon as nothing is being taken away any more, and with
   * nothing of this in it.
   */
  protected tellEnd<A extends readonly unknown[]>(told: ((...what: [...A, By]) => void) | null | undefined, ...what: A): void {
    if (typeof told !== "function") {
      return;
    }
    const by = this.onStage.by();
    if (this.onStage.has(this)) {
      told(...what, by);
    } else {
      this.onStage.owes(() => told(...what, by));
    }
  }
  /** Brings the dial here. False if it isn't here afterwards, or can't be used: then whatever that was for isn't done. */
  protected takeDial(stop = 0, hold = false): boolean {
    return this.canUse(stop) && this.onStage.focus(this, stop, hold);
  }
  /** The dial is here, and this can be used. */
  protected hasDial(): boolean {
    return this.onStage.focused() === this && this.usable();
  }

  // --- For components -----------------------------------------------------------------------------------------------------

  /** -1 without the mark. */
  focusedStop(): number {
    const stage = this.onStage;
    return stage.focused() === this && stage.showsFocus() ? stage.focusedStop() : -1;
  }
  held(): boolean {
    return this.onStage.focused() === this && this.onStage.held();
  }
  dialMark(stop = 0): "shown" | "held" | undefined {
    const [given, whole] = [this.marksPart(), this.partOf?.whole.marksPart()];
    if (given) {
      return this.placeFor(given.part) === stop ? this.partMark(given.part) : undefined;
    }
    if (whole && this.partOf) {
      return stop === 0 ? this.partOf.whole.partMark(this.partOf.ending.slice(1)) : undefined;
    }
    return this.focusedStop() !== stop || !this.onStage.marks() ? undefined : this.held() ? "held" : "shown";
  }
  /** The same for a frame around one of its parts. */
  showsHeld(): boolean {
    return this.held() && this.onStage.marks() && !this.marksGiven();
  }
  /** Whether it is to look held: without a dial only while a finger is on it, or keys are used. What it does goes by held(). */
  looksHeld(): boolean {
    return this.held() && !this.marksGiven() && (!this.onStage.isQuiet() || this.onStage.underFinger(this));
  }
  /** The stop that is to look as if the dial were on it, or -1. */
  markedStop(): number {
    return this.onStage.isQuiet() || this.marksGiven() ? -1 : this.focusedStop();
  }
  /** Whether a drag is for it, whichever way it goes: it is held. Without a dial that is only so once this very drag took it, as nobody sees what was held before. */
  protected dragsAnyWay(touch: Touch): boolean {
    return this.held() && (touch.taken === true || !this.onStage.isQuiet());
  }
  /** A tap on one of its stops, by a finger, a mouse or a screen reader. */
  tapped(stop: number): void {
    if (!this.usable() || stop >= this.stops() || !this.canUse(stop)) {
      return;
    }
    if (this.takeDial(stop, this.holds()) && !this.holds()) {
      this.activate(stop);
    }
  }
  /** Where a keyboard's Tab stops. With the dial's keys, a group is one place and the arrows go on in it. */
  tabIndex(stop: number, chosen = 0): 0 | -1 {
    const here = this.onStage.focused() === this ? this.onStage.focusedStop() : Math.max(0, chosen);
    const at = this.canUse(here) ? here : Array.from({ length: this.stops() }, (_, i) => i).findIndex((one) => this.canUse(one));
    return !this.onStage.keys || at === stop ? 0 : -1;
  }

  /** Moves the dial there because others asked for it. Not under something that is open: the dial is for that. */
  protected lead(stop: number): Result {
    if (!this.onStage.onTop(this)) {
      return "no_effect";
    }
    this.onStage.turnTo(this, stop);
    this.changed();
    return "done";
  }
  protected about(): { id: string; label: string; enabled: boolean; why?: string; changed?: boolean; now?: string; together?: string; learning?: boolean; assigned?: string } {
    const why = this.whyDisabled();
    const whole = this.partOf?.whole;
    return {
      id: this.id(),
      label: this.label(),
      enabled: this.enabled(),
      ...(why ? { why } : {}),
      ...this.form(),
      ...(this.isGroup() ? { together: this.id() } : whole?.isGroup() ? { together: whole.id() } : {}),
      ...(this.#learning || whole?.learning() ? { learning: true } : {}),
      ...(this.#assigned ? { assigned: this.#assigned } : {}),
    };
  }
  protected action(more: Partial<ActionAffordance> = {}): ActionAffordance {
    return { ...this.about(), kind: "action", ...more };
  }
  protected toggle(on: boolean | null, more: Partial<ToggleAffordance> = {}): ToggleAffordance {
    return { ...this.about(), kind: "toggle", on, ...more };
  }
  protected range(value: number | null, min: number, max: number, step: number, more: Partial<RangeAffordance> = {}): RangeAffordance {
    return { ...this.about(), kind: "range", value, min, max, step, unit: "", ...more };
  }
  protected list(items: Omit<ListAffordance, "id" | "label" | "enabled" | "kind">, more: Partial<ListAffordance> = {}): ListAffordance {
    return { ...this.about(), kind: "list", ...items, ...more };
  }
}

/** The id that was given, or one made from the label, or what it is when it has neither. */
export const idOr = (id: string, label: string, what = "") => id || makeId(label) || what;

/** A record with all filled in. Its id is one among others, so whoever has the others makes it. */
export const itemOf = (one: ListItem, id: string): Required<ListItem> => ({
  label: "",
  detail: "",
  icon: null,
  tone: "neutral",
  chosen: false,
  ...one,
  id,
});

/** Components that offer nothing and that the dial passes by. They still take an id, as in the original. */
export abstract class Shown<O extends object = object> extends Control<O> {
  protected override ownName(): string {
    return "";
  }
}
