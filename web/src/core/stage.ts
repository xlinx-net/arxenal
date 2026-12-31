import type { ReactNode } from "react";
import { sizes } from "../generated/metrics.ts";
import type { Control } from "./control.ts";
import { type Affordance, type Answer, type Context, FAR, type Operation, Registry, type Result, type Source } from "./semantics.ts";
import { activeFrom, canHaveFocus, isElement } from "./dom.ts";
import { controlOf } from "./fits.ts";
import { clamp } from "./text.ts";
import { type Reason, type ReasonWords, wordsOf } from "./reasons.ts";
import { type Fillings, filledIn, joinedBy, sentencesBy, type WordId, type Words, wordsFor } from "./words.ts";
import type { Metrics, Skin } from "./theme.ts";

/** A page over the others. Everything belongs to one: the lowest is the screen itself. */
export class Scope {
  /** What it wants to be called. */
  readonly id: string;
  /** What it is called: no two that are open have the same name. */
  name: string;
  readonly owner: string;
  /** How it is left from outside. */
  readonly leave: () => void;
  /** Whether it can be left from outside now. */
  readonly canLeave: () => boolean;
  /** Closes it, also if nobody can leave it. */
  shut: () => void = () => {};
  /** The control that opened it for its own use. What an app opened has none. */
  opener: Control | null = null;
  /** This appearance of it. */
  key = 0;
  element: HTMLElement | null = null;
  /** What is in it does this once it is open. */
  begin: (() => void) | null = null;
  focus: Control | null = null;
  stop = 0;
  held = false;
  /** Held because there is nothing else for the dial, so neither back() nor a tap beside lets go. */
  latched = false;
  /** Held because the page's own focus came to it, by Tab or a screen reader, so it lets go when that leaves. */
  byFocus = false;

  constructor(id: string, owner = "", leave: () => void = () => {}, canLeave: () => boolean = () => true) {
    this.id = this.name = id;
    this.owner = owner;
    this.leave = leave;
    this.canLeave = canLeave;
  }
}

/**
 * What tells the time where that is the subject: how long something is held. Milliseconds since anything, as long as it only goes on.
 * `every` calls `tick` about that often until what it gives is called. A test hands in its own.
 */
export interface Clock {
  now(): number;
  every(ms: number, tick: () => void): () => void;
}
export const realClock: Clock = {
  now: () => performance.now(),
  every: (ms, tick) => {
    const timer = setInterval(tick, ms);
    return () => clearInterval(timer);
  },
};

/** Who did something: a person, by a dial, a finger or a key, or another program by an operation. */
export type By = "hand" | "program";

/** When an input was. `told`: who saw it says so. Otherwise it is when the program heard of it. */
export interface Moment {
  readonly at: number;
  readonly told: boolean;
}
/** A finger that is down, and what it came down on. */
interface Finger {
  readonly on: Control | null;
  /** That was covered, or can't be used any more. What the finger still does is for nobody. */
  lost: boolean;
}

interface Place {
  control: Control;
  stop: number;
  part: number;
}

/** Where turning can go. */
interface Stop {
  control: Control;
  stop: number;
  usable: boolean;
  element: HTMLElement | null;
}

/** So many usable ones from there, or as far as they go. -1 if there is none that way. */
function near(stops: readonly Stop[], from: number, steps: number): number {
  const by = Math.sign(steps);
  let found = -1;
  for (let i = from + by, left = Math.abs(steps); by && i >= 0 && i < stops.length && left > 0; i += by) {
    if (stops[i]?.usable) {
      found = i;
      left--;
    }
  }
  return found;
}

/** It, and all that it is in. */
function withAround(control: Control | null): Control[] {
  const all: Control[] = [];
  for (let one = control; one; one = one.holder) {
    all.push(one);
  }
  return all;
}

const after = (a: Element, b: Element) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

/**
 * One screen of components, or a page over it: its skin, its dial, and what is on it.
 *
 * What the dial does is one rule everywhere:
 *  - Turning moves the focus, and a press uses what has it. The mark shows once the dial was used.
 *  - Pressing something with a value holds it: then turning changes the value, until the next press, a click beside it, or
 *    back(). If it is the only control on the screen, it is held from the first turn on.
 *  - A press with nothing in focus only shows where the dial is.
 *  - A click on a control is the same as moving the focus there and pressing.
 *  - A keyboard's Tab, or a screen reader, holds what it comes to if that has a value: the arrows change it there, and Tab
 *    leaves.
 *  - What is disabled, hidden or covered isn't reached by any of this, and lets go if it was held.
 */
export class StageCore {
  readonly registry: Registry;
  skin: Skin;
  metrics: Metrics;
  /** Whether arrows, Enter, Space and Escape are the dial. */
  keys = true;
  /** The dial can't be pressed, such as a watch's crown: then a click beside all controls is a press while the mark shows. */
  dialTurnsOnly = false;
  /** There is no dial here, and nothing that would be one: a mark says something only to who uses keys. */
  noDial = false;
  /** Whether a person has another keyboard than the kit's own. */
  keyboard: "platform" | "arx" = "platform";
  /** Other words for the reasons why a field won't do. */
  reasons: ReasonWords = {};
  /** Other words for all else that the kit says itself, and their language. */
  words: Words = {};
  language = "en";
  clock: Clock = realClock;
  root: HTMLElement | null = null;
  /** The stage is all that there is on the page. */
  wholePage = false;
  /** What opens comes because a person did something here. If not, such as when an agent says so, it takes the page's focus from nobody, and the first press only shows where the dial is: it was meant for what was there before. Whoever says no here says it until a person does something. */
  asked = true;
  /** Where what lies over the rest is drawn. */
  layer: HTMLElement | null = null;

  readonly #main = new Scope("main");
  #scopes: Scope[] = [this.#main];
  readonly #entries = new Map<Control, Scope>();
  readonly #places = new WeakMap<Element, Place>();
  #keysGiven = 0;
  /** The controls that this page had since it came, also those that are gone. */
  #known = new WeakSet<Control>();
  #count = 0;
  /** Nothing is left of the page, and nobody said which one it is. It is another one then, unless the same comes back at once. */
  #emptied = false;
  /** The app says which page it is. */
  #told = false;
  #page: string | undefined;
  /** What in here has the page's own focus, or had it until it was taken away. */
  #reached: HTMLElement | null = null;
  #keeping = false;
  /** The focus is moved by the stage now, and not by a person's Tab. */
  #moving = false;
  #showsFocus = false;
  #pending = false;
  /** What opened without being asked for, until a person turned or pressed. */
  #unseen: Scope | null = null;
  #follow = false;
  /** What the dial holds down now. */
  #down: Control | null = null;
  /** To another place of what is held, so nobody lets go. */
  #goingOn = false;
  /** What fingers hold down now, the last one at the end. */
  #hands: Control[] = [];
  readonly #fingers = new Map<number, Finger>();
  /** The one that came up last: its click comes after that. */
  #lifted: Finger | null = null;
  #moment: Moment | null = null;
  /** React draws now, so it can't be asked to draw once more in between. */
  #drawing = 0;
  /** Set by React: runs this, and draws what came of it before going on. */
  flush: ((run: () => void) => void) | null = null;
  #version = 0;
  #shown: { key: number; node: ReactNode }[] = [];
  readonly #listeners = new Set<() => void>();

  constructor(skin: Skin, metrics: Metrics, page?: string) {
    this.skin = skin;
    this.metrics = metrics;
    this.#page = page;
    this.#told = page !== undefined;
    this.registry = new Registry({
      sources: () => this.#sources(),
      contexts: () => this.#settledScopes().map((scope): Context => ({ id: scope.name, key: scope.key, owner: scope.owner, canLeave: scope.canLeave() })),
      back: () => this.#leave(),
      backLabel: () => this.word("back"),
      nameless: (kind) => this.nameless(kind),
    });
  }

  /** With the words for a person. */
  because(id: string): Reason {
    return { id, words: wordsOf(id, this.reasons) };
  }
  /** What the kit says itself. */
  word(id: WordId, values?: Fillings): string {
    return wordsFor(id, values, this.words, this.language);
  }
  /** What something without a label is called to who doesn't see it. No id is made of that. */
  nameless(kind: Affordance["kind"]): string {
    return this.word(({ action: "button", toggle: "switch", range: "value", reading: "value", list: "choices", choice: "choices" } as const)[kind]);
  }
  /** Parts of one thing, for who hears them. Those that are empty are left out. */
  joined(...parts: string[]): string {
    return joinedBy((id, values) => this.word(id, values), parts);
  }
  sentences(...parts: string[]): string {
    return sentencesBy((id, values) => this.word(id, values), parts);
  }
  /** What something is elsewhere by now, in words. */
  wordsNow(now: string): string {
    const words = wordsOf("changed_elsewhere", this.reasons);
    const all = filledIn(words, { now });
    return all === words ? `${words} ${now}` : all;
  }

  px(at466: number): number {
    return at466 * this.metrics.scale;
  }

  // --- The app -----------------------------------------------------------------------------------------------------------------

  /** Who does what is being done now, as the last thing that a callback is told. */
  by(): By {
    return this.registry.isOperating() ? "program" : "hand";
  }
  /**
   * Calls the app where the kit isn't done yet, and lets what the app says because of that be so before it goes on: it may have opened something, or
   * taken away what this is about. Whoever calls this looks afterwards what is still there.
   */
  heed(call: () => void): void {
    if (this.flush && !this.#drawing) {
      this.flush(call);
    } else {
      call();
    }
  }
  /** React is drawing while this runs. */
  drawing(run: () => void): void {
    this.#drawing++;
    try {
      run();
    } finally {
      this.#drawing--;
    }
  }
  /** What an app still has to hear of what is gone, such as the end of a note. */
  #owed: (() => void)[] = [];
  /** At once, or as soon as React isn't in the middle of taking things away any more. */
  owes(tell: () => void): void {
    if (!this.#drawing) {
      tell();
      return;
    }
    this.#owed.push(tell);
    queueMicrotask(() => this.settleOwed());
  }
  settleOwed(): void {
    // One by one: if an app throws at one, the next round, of which there is one for each, tells the rest
    for (let tell = this.#owed.shift(); tell; tell = this.#owed.shift()) {
      tell();
    }
  }
  /** Whether it is on this stage. What is gone tells nobody anything any more, but for the end of what it had begun. */
  has(control: Control): boolean {
    return this.#entries.has(control);
  }

  // --- The dial ---------------------------------------------------------------------------------------------------------------

  /** Whether that did anything. */
  turn(steps: number): boolean {
    const by = Math.trunc(clamp(-FAR, steps, FAR));
    if (!by) {
      return false; // Also for what isn't a number
    }
    this.usedKeys();
    const hand = this.handOn();
    if (hand) {
      hand.turned(by);
      return true;
    }
    this.pressUp(); // Who turns doesn't hold it any more
    this.asked = true;
    this.#unseen = null;
    this.#showsFocus = true;
    this.#letGoOfLost();
    const scope = this.#top();
    if (scope.held && scope.focus) {
      if (scope.focus.stops() === 0) {
        return false; // Such as a list that is empty for now
      }
      scope.focus.turned(by);
      return true;
    }
    const stops = this.#stops(scope, true);
    const only = stops[near(stops, -1, 1)];
    if (!only) {
      return this.#scroll(by);
    }
    if (stops.filter((one) => one.usable).length === 1 && only.control.holds()) {
      if (this.focus(only.control, only.stop, true)) {
        scope.latched = scope.held; // Nothing else the dial could be for
        only.control.turned(by);
      }
      return true;
    }
    const now = stops.findIndex((one) => one.control === scope.focus && one.stop === scope.stop);
    let next = now < 0 ? this.#firstInView(stops) : near(stops, now, by);
    if (next < 0) {
      if (stops[now]?.usable) {
        const moved = this.#scroll(by); // There may be something to read beyond the last control
        scope.focus?.notify();
        return moved;
      }
      next = near(stops, now, -Math.sign(by)); // What it was on can't be used, and was the last one
    }
    const to = stops[next] ?? only;
    this.turnTo(to.control, to.stop);
    return true;
  }

  /**
   * The dial goes down, or a key of a keyboard that is the dial. What matters by how long that is hears of both ends; all else is pressed
   * now. pressUp() does nothing then, so both can always be sent.
   *
   * `at`: when that was, in milliseconds on the clock of whoever saw it, such as `event.timeStamp`. How long something was held is what lies between the
   * two, however late a program that was busy hears of them. Left out, it is now.
   */
  pressDown(at?: number): void {
    this.during(at, () => {
      this.pressUp(at);
      this.#letGoOfLost();
      if (this.#onlySeen()) {
        return;
      }
      const one = this.#top().focus;
      if (one?.heldDown() && one.usable() && one.canUse(this.#top().stop)) {
        this.#showsFocus = true;
        this.#down = one;
        one.pushed(true);
        one.notify();
      } else {
        this.press();
      }
    });
  }
  /** Does what an input was for. `at`: when that was, if anybody saw it. */
  during(at: number | undefined, run: () => void): void {
    const before = this.#moment;
    this.#moment = at !== undefined && Number.isFinite(at) ? { at, told: true } : null;
    try {
      run();
    } finally {
      this.#moment = before;
    }
  }
  /** When the input was that is being told now. */
  moment(): Moment {
    return this.#moment ?? { at: this.clock.now(), told: false };
  }
  /** How long ago that was by now, in milliseconds. A page that was busy hears of it late. */
  late(): number {
    const { Event: Own = Event } = this.root?.ownerDocument.defaultView ?? globalThis; // The clock of an iframe is another one
    return this.#moment ? Math.max(0, new Own("now").timeStamp - this.#moment.at) : 0;
  }
  /** What turning is for while a hand has it down, wherever the focus is. */
  handOn(): Control | null {
    const all = this.#down ? [...this.#hands, this.#down] : this.#hands;
    return all.findLast((one) => one.turnsWhileDown()) ?? null;
  }
  /** A finger has it, or no longer. Nothing is pressed by that. */
  keepDown(control: Control, down: boolean): void {
    this.#hands = [...this.#hands.filter((one) => one !== control), ...(down ? [control] : [])];
  }
  pressUp(at?: number): void {
    const one = this.#down;
    this.#down = null;
    if (one) {
      this.during(at, () => one.pushed(false));
    }
  }
  /** Ends what a hand is doing without that having been meant. */
  #interrupt(control: Control | null): void {
    if (!control) {
      return;
    }
    if (this.#down === control) {
      this.#down = null;
    }
    this.keepDown(control, false);
    for (const finger of [...this.#fingers.values(), ...(this.#lifted ? [this.#lifted] : [])]) {
      finger.lost ||= finger.on === control;
    }
    control.dragLost?.();
    control.interrupted();
  }

  // --- Fingers -------------------------------------------------------------------------------------------------------------------

  /** One came down there. */
  fingerCame(id: number, on: Element): void {
    this.#byKeys = false;
    let inner: Control | null = null;
    for (const one of this.#entries.keys()) {
      if (one.element?.contains(on) && (!inner?.element || inner.element.contains(one.element))) {
        inner = one;
      }
    }
    this.#lifted = null;
    this.asked = true;
    this.#fingers.set(id, { on: inner?.usable() ? inner : null, lost: false });
    this.#lookAgain(inner);
  }
  /** It came up, or the page took it for something else. */
  fingerWent(id: number, meant: boolean): void {
    const finger = this.#fingers.get(id);
    this.#fingers.delete(id);
    this.#lifted = meant ? (finger ?? null) : null;
    this.#lookAgain(finger?.on);
  }
  /** Without a dial it goes by the finger how these look. */
  #lookAgain(on: Control | null | undefined): void {
    if (this.noDial) {
      const one = this.focused();
      one?.notify();
      if (on !== one) {
        on?.notify();
      }
    }
  }
  /** Whether the click that comes now is of a finger that was taken off what it was on: it has to come down anew. */
  isLostClick(): boolean {
    const lost = this.#lifted?.lost ?? false;
    this.#lifted = null;
    return lost;
  }
  /**
   * What a finger is for that came down beside everything there, at this place of the page: a part that is smaller than the smallest control gets what is beside it as well, as far as that, and of two the
   * nearer one (287). With the place on it that is nearest. Nothing on a tiny screen.
   */
  smallPart(x: number, y: number): { element: HTMLElement; x: number; y: number } | null {
    const by = (this.root?.getBoundingClientRect().width ?? 0) / (this.root?.offsetWidth || 1) || 1; // A page may draw all of it larger or smaller, by a `transform`
    const least = this.metrics.tiny ? 0 : controlOf(this, "small") * by;
    let best: { element: HTMLElement; x: number; y: number } | null = null;
    let far = Number.POSITIVE_INFINITY;
    for (const element of (this.open()?.element ?? this.root)?.querySelectorAll<HTMLElement>("[data-arx-own]") ?? []) {
      const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
      const [goesX, goesY] = [Math.max(0, least - width) / 2, Math.max(0, least - height) / 2];
      const isNear = x >= left - goesX && x <= right + goesX && y >= top - goesY && y <= bottom + goesY;
      const isIn = x >= left && x <= right && y >= top && y <= bottom; // And yet it wasn't for that: it lets a finger through there, or something lies on it
      if (!width || !height || !isNear || isIn || element.matches(":disabled, [data-arx-disabled] *")) {
        continue;
      }
      const at = { element, x: clamp(left, x, right), y: clamp(top, y, bottom) };
      const away = Math.hypot(at.x - x, at.y - y);
      if (away < far) {
        [best, far] = [at, away];
      }
    }
    return best;
  }
  underFinger(control: Control): boolean {
    return [...this.#fingers.values()].some((one) => one.on === control && !one.lost);
  }

  /** Whether it could be used if nothing covered it. */
  canBeUsed(control: Control): boolean {
    return this.#entries.has(control) && !control.removed && control.enabled() && !this.hides(control);
  }
  /** It isn't held any more, whatever the app makes of hearing that. */
  #release(scope: Scope): void {
    const one = scope.focus;
    scope.held = scope.latched = scope.byFocus = false;
    one?.setPart(0); // The next press holds the first part again
    one?.released();
    one?.notify();
  }
  /** What a hand has and can't be used any more is let go of, by the dial as by a finger, and what it had opened for its own use closes. */
  #settle(): void {
    const inHand = [this.#down, ...this.#hands, ...[...this.#fingers.values()].flatMap((one) => (one.lost ? [] : [one.on]))];
    for (const one of new Set(inHand)) {
      if (one && !one.usable()) {
        this.#interrupt(one);
      }
    }
    for (const scope of [...this.#scopes]) {
      if (scope.held && scope.focus && (scope !== this.#top() || !this.canBeUsed(scope.focus) || !scope.focus.canUse(scope.stop))) {
        this.#release(scope);
      }
    }
    for (const scope of [...this.#scopes].reverse()) {
      if (scope.opener && !this.canBeUsed(scope.opener)) {
        scope.shut();
      }
    }
  }

  /** Whether this press was for something that opened unasked: then it only shows that it is there. */
  #onlySeen(): boolean {
    this.usedKeys();
    const scope = this.#top();
    this.asked = true;
    if (this.#unseen !== scope) {
      return false;
    }
    this.#unseen = null;
    this.#showsFocus = true;
    scope.focus?.notify();
    return true;
  }
  press(): void {
    this.#letGoOfLost();
    if (this.#onlySeen()) {
      return;
    }
    const scope = this.#top();
    const one = scope.focus;
    if (!one || !this.reaches(one) || !one.enabled() || scope.stop >= one.stops() || !one.canUse(scope.stop)) {
      if (!scope.held) {
        this.#showWhere();
      }
      return;
    }
    this.#showsFocus = true;
    if (scope.held) {
      if (one.nextPart()) {
        one.notify();
      } else if (this.focused() === one) {
        this.letGo(); // And not what that has opened
      }
      this.#syncDom(); // Its parts are different places for a keyboard
    } else if (one.holds()) {
      this.focus(one, scope.stop, true);
    } else if (one.turnsWhileDown()) {
      this.pressDown(); // Both ends of it at once
      this.pressUp();
    } else {
      one.notify();
      one.activate(scope.stop);
    }
  }

  /**
   * Enter, on a keyboard that is really there. In a field with `onDone` it says that a person is done, and lets go of what is held. False if it is nothing of that: then it is a
   * press, as of the dial.
   */
  enter(): boolean {
    this.#letGoOfLost();
    const scope = this.#top();
    const one = scope.focus;
    if (!one?.usable() || !one.canUse(scope.stop) || this.#unseen === scope) {
      return false;
    }
    this.usedKeys();
    return one.enterKey();
  }

  /** A press must never do more than that when nobody can know what it was for. */
  #showWhere(): void {
    this.#showsFocus = true;
    const scope = this.#top();
    const stops = this.#stops(scope, true);
    const now = stops.findIndex((one) => one.control === scope.focus && one.stop === scope.stop);
    const next = now < 0 ? this.#firstInView(stops) : near(stops, now, 1);
    const to = stops[next < 0 ? near(stops, now, -1) : next]; // What it was on can't be used: what is beside it
    if (to) {
      this.turnTo(to.control, to.stop);
    }
  }

  /**
   * Lets go, or closes what is open. False if there is nothing to go back from. For a dialog that can't be left it is true and nothing
   * happens, so that whoever passes it on doesn't leave the app instead.
   */
  back(): boolean {
    this.#letGoOfLost();
    if (this.focused()?.usable() && this.focused()?.goBack()) {
      return true;
    }
    if (this.held() && !this.#nowhereElse()) {
      const unseen = this.isQuiet();
      this.letGo();
      if (!unseen) {
        return true;
      }
      // Nobody sees that it was held, as no dial is there to turn it, so that alone would look as if nothing had happened
    }
    const open = this.isCovered();
    this.#leave();
    return open;
  }

  /** Letting go would lead nowhere: a turn would only take it again. */
  #nowhereElse(): boolean {
    const scope = this.#top();
    return scope.held && scope.latched && scope.focus !== null && this.isAlone(scope.focus);
  }
  /** It is all there is for the dial here. */
  isAlone(control: Control): boolean {
    return this.#stops(this.#top()).every((one) => one.control === control);
  }

  #leave(): boolean {
    const scope = this.#top();
    if (this.#scopes.length < 2 || !scope.canLeave()) {
      return false;
    }
    scope.leave();
    return !this.#scopes.includes(scope); // Whoever holds it may have kept it open
  }

  /**
   * For who has only a click, which says neither when it began nor when it ended: a screen reader, a voice, a switch. For most it is what a tap is. What has to be held
   * or slid asks instead whether it is meant, with a button that has the focus then, and a click on that is the yes. False if it can't be used.
   */
  click(on: Control, stop = 0): boolean {
    if (stop < 0 || stop >= on.stops() || !on.usable() || !on.canUse(stop)) {
      return false;
    }
    this.asked = true;
    on.clicked(stop);
    return true;
  }

  /** A click that no control took. */
  tappedBeside(): void {
    const scope = this.#top();
    if (this.held()) {
      if (!this.#nowhereElse()) {
        this.letGo();
      } else if (this.dialTurnsOnly) {
        this.press(); // Such as a list, which has the screen to itself: it picks what is in its window
      }
    } else if (this.dialTurnsOnly && this.#showsFocus && scope.focus) {
      // One tap is one end of a press where both matter, as such a dial has none
      if (!scope.focus.turnsWhileDown()) {
        if (scope.focus.heldDown() && scope.focus.usable()) {
          this.click(scope.focus, scope.stop); // It can't hold anything for long
        } else {
          this.press();
        }
      } else if (this.#down === scope.focus) {
        this.pressUp();
      } else {
        this.pressDown();
      }
    }
  }

  focused(): Control | null {
    return this.#top().focus;
  }
  focusedStop(): number {
    return this.#top().stop;
  }
  /** Whether turning changes what has the focus. */
  held(): boolean {
    const { held, focus } = this.#top();
    return held && focus !== null && focus.enabled() && this.reaches(focus);
  }
  /** What was held may have been hidden together with what it is in. Before each use of the dial. */
  #letGoOfLost(): void {
    if (this.#top().held && !this.held()) {
      this.letGo();
    }
  }
  /** Whether it has the focus, also while something else is open over it. */
  hasFocus(control: Control): boolean {
    return this.#scopes.some((scope) => scope.focus === control);
  }
  /** Which stop of it the dial is on, or -1. */
  stopOf(control: Control): number {
    return this.#scopes.find((scope) => scope.focus === control)?.stop ?? -1;
  }
  showsFocus(): boolean {
    return this.#showsFocus;
  }
  /** A mouse dragged last, so nobody needs a frame around it. The dial has it all the same, and the next key or turn goes on from there and shows it. */
  #byMouse = false;
  #dragging = false;
  /** A key was the last thing that somebody used, and no pointer since. Only matters without a dial. */
  #byKeys = false;
  /**
   * There is no dial, and nobody uses keys now. What a finger touched last has the focus all the same, and the next key goes on from there, but nothing is drawn of that. What is
   * typed into still says so, as that is where the letters go.
   */
  isQuiet(): boolean {
    return this.noDial && !this.#byKeys && !this.focused()?.takesLetters(this.focusedStop());
  }
  /** Whether the mark of the dial is to be drawn, where it shows. */
  marks(): boolean {
    return this.#showsFocus && !this.#byMouse && !this.isQuiet();
  }
  /** A pointer goes on with a drag. True if `goes` says that it was for that. */
  dragged(byMouse: boolean, goes: () => boolean): boolean {
    this.#dragging = byMouse;
    try {
      const taken = goes();
      const one = this.focused();
      if (byMouse && taken && !this.#byMouse && !one?.takesLetters(this.focusedStop())) {
        this.#byMouse = true;
        one?.notify();
      }
      return taken;
    } finally {
      this.#dragging = false;
    }
  }
  /** Somebody uses keys, or the dial. */
  usedKeys(): void {
    const quiet = this.isQuiet();
    this.#byKeys = true;
    if (this.#byMouse || quiet) {
      this.#byMouse = false;
      this.focused()?.notify();
    }
  }

  /**
   * Puts the dial somewhere. Not on what something covers. What was held elsewhere lets go first, which may call the app: false if the dial isn't there
   * afterwards, or can't use it, and then what it came for isn't done.
   */
  focus(on: Control, stop = 0, hold = false): boolean {
    if (!this.onTop(on)) {
      return false; // It is covered or gone
    }
    const was = this.focused();
    const [had, has] = was === on ? [[], []] : [withAround(was), withAround(on)];
    const moved = was !== on || this.focusedStop() !== stop;
    const held = this.#top().held;
    if (held && moved && was && !this.#goingOn) {
      const scope = this.#top();
      scope.held = scope.latched = scope.byFocus = false;
      was.released();
      // Something may be over it by now, or the app has put the dial elsewhere, which is later than what this is for
      const now = this.focused();
      if (!this.onTop(on) || this.#top().held || (now && now !== was)) {
        was.setPart(0);
        was.notify();
        return false;
      }
    }
    const scope = this.#top();
    scope.focus = on;
    scope.stop = stop;
    scope.held = hold && on.holds() && on.usable();
    scope.latched = scope.held && on.keepsDial();
    scope.byFocus = false;
    this.#showsFocus ||= hold;
    this.#byMouse &&= this.#dragging; // A click leaves the mark, as it chose what the dial is for
    for (const one of has) {
      if (!had.includes(one)) {
        one.comeTo();
      }
    }
    this.#syncDom();
    if (was !== on) {
      was?.setPart(0);
      was?.left();
      was?.notify();
    }
    on.notify();
    if (moved) {
      on.stopReached(stop);
    }
    if (scope.held && scope.focus === on && (moved || !held)) {
      on.taken();
    }
    for (const one of had) {
      if (!has.includes(one)) {
        one.goneFrom(); // Last, as the app may do anything then
      }
    }
    return this.focused() === on && on.usable();
  }

  /** To another stop of what is held, which goes on being held. */
  goOn(on: Control, stop: number): boolean {
    const { byFocus } = this.#top();
    this.#goingOn = true;
    try {
      return this.focus(on, stop, true);
    } finally {
      this.#goingOn = false;
      this.#top().byFocus = byFocus;
    }
  }

  letGo(): void {
    const scope = this.#top();
    if (scope.held) {
      this.#release(scope);
    }
  }

  /** It was disabled or hidden, maybe while it was held. */
  check(control: Control): void {
    this.#keepFocusLater();
    if (!this.canBeUsed(control)) {
      this.#interrupt(control);
      control.shut();
    }
    this.#settle();
  }

  /** There is nothing left in it that could be held. The dial stays on it, and goes on from there. */
  drop(control: Control): void {
    for (const scope of this.#scopes) {
      if (scope.focus === control && scope.held) {
        scope.held = scope.latched = scope.byFocus = false;
        control.setPart(0);
      }
    }
  }

  /**
   * What the dial was on is another stop of it now, or -1 if it isn't there any more. Then it stays at the number, or at the last
   * one, and nothing that was meant for the one before counts.
   */
  shift(control: Control, stop: number): void {
    for (const scope of this.#scopes) {
      if (scope.focus !== control) {
        continue;
      }
      scope.stop = stop >= 0 ? stop : clamp(0, scope.stop, Math.max(0, control.stops() - 1));
      if (stop < 0) {
        if (scope.held) {
          scope.held = scope.latched = scope.byFocus = false; // Another one was held
          control.setPart(0);
        }
        this.renew(control);
      }
      control.notify();
    }
  }

  /**
   * What had the focus in it is gone, and something else is in its place. Whoever saw the one before didn't mean that, so what
   * they send with the key from then is stale.
   */
  renew(control: Control): void {
    const scope = this.#entries.get(control);
    if (scope) {
      scope.key = ++this.#keysGiven;
      this.registry.changed();
    }
  }

  /** This was drawn: what it is in may be longer now, and the element that had the page's own focus may be gone. */
  drew(control: Control): void {
    this.#settle(); // What was hidden is so by now, and all that is in it
    this.keepFocus();
    this.#fitMarks(control);
    const { element } = control;
    for (const other of element ? this.#entries.keys() : []) {
      if (other !== control && other.look && other.element?.contains(element)) {
        other.look();
      }
    }
  }

  /** The mark is drawn inside of what has it where there is no room beside that, as the stage would cut it off. In a page there is, and up and down a page scrolls. */
  #fitMarks(control: Control): void {
    const draws = control.marksGiven() || (this.marks() && this.#top().focus === control);
    if (!control.element || !this.root || !draws || this.metrics.tiny) {
      return;
    }
    const all = this.root.getBoundingClientRect();
    const room = this.px(sizes.focus.gap + sizes.focus.width_held);
    const scrolls = control.element.closest(".arx-page") !== null;
    for (const one of [control.element, ...control.element.querySelectorAll<HTMLElement>("[data-arx-mark]")]) {
      const box = one.getBoundingClientRect();
      const beside = Math.min(box.left - all.left, all.right - box.right, ...(scrolls ? [] : [box.top - all.top, all.bottom - box.bottom]));
      one.toggleAttribute("data-arx-tight", all.width > 0 && beside < room);
    }
  }

  /** Moves the focus there as turning would, and shows it. */
  turnTo(on: Control, stop: number): void {
    if (!this.noDial) {
      this.usedKeys(); // Else it is by a key already, or by another program, which is no key
    }
    this.#showsFocus ||= this.onTop(on);
    this.focus(on, stop);
    if (this.focused() === on) {
      this.#reveal(on, stop);
    }
  }

  /** A keyboard's Tab, a screen reader or the app moved the page's own focus. */
  focusCame(element: HTMLElement, byKeyboard: boolean): void {
    this.#reached = element;
    const place = this.#places.get(element);
    if (this.#moving || !place || !place.control.enabled() || !place.control.canUse(place.stop) || !this.reaches(place.control)) {
      return;
    }
    const scope = this.#top();
    const types = place.control.typesInto(place.stop);
    // Whether it is held goes by its stop, and that is another one until focus() below
    const there = scope.focus === place.control && scope.stop === place.stop;
    const holds = byKeyboard && this.keys && !types && (!there || place.control.holds()) && place.control.heldByTab();
    if (byKeyboard) {
      this.usedKeys();
    }
    if (byKeyboard && !this.#showsFocus) {
      this.#showsFocus = true;
      place.control.notify();
    }
    place.control.setPart(place.part);
    if (types) {
      if (scope.focus !== place.control || scope.held) {
        this.focus(place.control, scope.focus === place.control ? scope.stop : place.stop);
      }
      place.control.keysCame();
      return;
    }
    if (there && (scope.held || !holds)) {
      return;
    }
    if (this.focus(place.control, place.stop, holds)) {
      scope.byFocus = scope.held;
    }
  }

  /** To the control before or after this one, past the rest of its own stops. For what takes the other arrows itself. */
  pass(from: Control, by: 1 | -1): void {
    const stops = this.#stops(this.#top());
    const at = stops.findIndex((one) => one.control === from);
    const rest = by > 0 ? stops.slice(at).filter((one) => one.control !== from) : stops.slice(0, Math.max(0, at)).reverse();
    const to = rest[0];
    if (at >= 0 && to) {
      this.turnTo(to.control, to.stop);
    }
  }

  /** The page's own focus left something in here, for `to` or for nothing. */
  focusLeft(to: EventTarget | null): void {
    const had = this.#reached;
    if (to || !had || canHaveFocus(had)) {
      this.#reached = null;
    } else {
      this.#keepFocusLater(); // It was taken from what had it, and nobody went elsewhere
    }
    const scope = this.#top();
    if (!this.#moving && scope.focus) {
      // The key may come up elsewhere, and nobody would say so
      this.#down = this.#down === scope.focus ? null : this.#down;
      scope.focus.keysLeft();
    }
    if (!this.#moving && scope.held && scope.byFocus && !(isElement(to) && this.#places.has(to))) {
      this.letGo();
    }
    // To something else on the page. While another window has the keys it is still where it was, and what was taken away under somebody they didn't leave
    if (!this.#moving && (isElement(to) ? !this.root?.contains(to) : had !== null && canHaveFocus(had) && activeFrom(had) !== had)) {
      for (const one of withAround(scope.focus)) {
        one.goneFrom();
      }
    }
  }

  /** Where an input method is at work. Were the page's focus moved then, that would end what a person is in the middle of. */
  #composes: Element | null = null;
  /** An input method begins or ends in this one. The dial's focus may go on through the parts meanwhile, and the page's follows at the end. */
  composing(on: Element | null): void {
    this.#composes = on;
    if (!on) {
      this.#syncDom();
    }
  }

  /** Moves the page's own focus, without that being a person's Tab. */
  moveDom(to: HTMLElement | null | undefined): void {
    if (this.#composes && this.#composes === activeFrom(this.root)) {
      return;
    }
    this.#moving = true;
    try {
      to?.focus({ preventScroll: true });
    } finally {
      this.#moving = false;
    }
  }

  // --- What is on it ------------------------------------------------------------------------------------------------------------

  add(control: Control, scope: Scope | null): () => void {
    const own = scope ?? this.#main;
    if (own === this.#main && !this.#entries.has(control) && !control.isNotice()) {
      if (this.#emptied && !this.#known.has(control)) {
        this.#turnPage();
      }
      this.#emptied = false;
      this.#known.add(control);
      this.#count++;
    }
    this.#entries.set(control, own);
    control.idGiven = "";
    control.wanted = control.wants();
    this.#pending = true;
    control.came();
    this.registry.changed();
    return () => this.remove(control);
  }

  remove(control: Control): void {
    const own = this.#entries.get(control);
    if (!own) {
      return;
    }
    this.#entries.delete(control);
    this.#keepFocusLater();
    this.#interrupt(control);
    if (own === this.#main && !control.isNotice()) {
      this.#count--;
      this.#emptied = this.#count === 0 && !this.#told;
    }
    this.#forgetId(control);
    for (const scope of this.#scopes) {
      if (scope.focus === control) {
        scope.focus = null;
        scope.held = scope.latched = scope.byFocus = false;
      }
    }
    this.#settle();
    this.registry.changed();
  }

  /** The app says which page this is. Another one gets another key, also if some of its controls stay. */
  setPage(page: string | undefined): void {
    if (page !== this.#page) {
      this.#page = page;
      this.#told = page !== undefined;
      this.#turnPage();
    }
  }

  /** It shows another page from now on, for an app that doesn't give `page`. */
  newPage(): void {
    this.#told = true;
    this.#turnPage();
  }
  /** What others do. With the key of the context that they saw, it is refused if another one is offered by now. */
  operate(id: string, operation: Operation, key?: string): Result {
    this.asked = true;
    return this.registry.operate(id, operation, key);
  }

  /** The same, with where that led: the step and the mark of a range. */
  answer(id: string, operation: Operation, key?: string): Answer {
    this.asked = true;
    return this.registry.answer(id, operation, key);
  }

  #settledScopes(): readonly Scope[] {
    if (this.#emptied) {
      this.#turnPage();
    }
    return this.#scopes;
  }

  #turnPage(): void {
    this.#emptied = false;
    const main = this.#main;
    this.#interrupt(main.focus);
    main.key = ++this.#keysGiven;
    this.#known = new WeakSet([...this.#entries].filter(([, scope]) => scope === main).map(([control]) => control));
    if (main.held) {
      main.held = main.latched = main.byFocus = false; // That was for the page before
      main.focus?.setPart(0);
      main.focus?.released();
      main.focus?.notify();
    }
    this.registry.entered = "";
    this.registry.changed();
  }

  #forgetId(control: Control): void {
    if (control.idGiven && control.idGiven === this.registry.entered) {
      this.registry.entered = "";
    }
    control.idGiven = "";
  }

  /** It wants another id. */
  rename(control: Control): void {
    this.#forgetId(control);
    control.wanted = control.wants();
    this.#pending = true;
  }

  /** Gives ids to what came since. In the order on the page: React adds what is inside something before that itself. */
  resolve(): void {
    if (!this.#pending) {
      return;
    }
    this.#pending = false;
    const every = this.#inOrder([...this.#entries.keys()]);
    const all = every.filter((one) => !one.partOf);
    const idsWith = (one: Control, id: string) => [id, ...one.reserves().map((suffix) => id + suffix)];
    // "back" is what closes a dialog, whatever a button is called
    const taken = new Set(["back", ...all.flatMap((one) => (one.idGiven ? idsWith(one, one.idGiven) : []))]);
    for (const one of all) {
      if (one.idGiven) {
        continue;
      }
      const wanted = one.wanted || "control";
      let ids = idsWith(one, wanted);
      for (let n = 2; ids.some((id) => taken.has(id)); n++) {
        ids = idsWith(one, `${wanted}-${n}`);
      }
      one.idGiven = ids[0] ?? wanted;
      one.id(); // It is known from now on, also when it is gone
      for (const id of ids) {
        taken.add(id);
      }
    }
    // What came with one of them has the id that was kept free for it
    for (const one of every) {
      if (one.partOf) {
        one.idGiven = one.partOf.whole.idGiven + one.partOf.ending;
        one.id();
      }
    }
  }

  /** Those directly beside it on the page. */
  beside(control: Control): Control[] {
    const parent = control.element?.parentElement;
    return [...this.#entries.keys()].filter((one) => one !== control && parent && one.element?.parentElement === parent);
  }

  /** All that is in it, however deep. What it is in comes before what is in that. */
  within(control: Control): Control[] {
    const depth = (one: Control): number => (one.holder ? 1 + depth(one.holder) : 0);
    return [...this.#entries.keys()].filter((one) => one.isIn(control)).sort((a, b) => depth(a) - depth(b));
  }
  /** What came with it, in the order on the page. */
  partsOf(whole: Control): Control[] {
    return this.#inOrder([...this.#entries.keys()].filter((one) => one.partOf?.whole === whole));
  }

  /** What a keyboard reaches here is this stop. */
  reach(element: Element, place: Place): void {
    this.#places.set(element, place);
  }

  unreach(element: Element): void {
    this.#places.delete(element);
  }

  isStop(element: Element): boolean {
    return this.#places.has(element);
  }

  // --- Over the rest --------------------------------------------------------------------------------------------------------------

  openScope(scope: Scope): void {
    const active: Element | null = activeFrom(this.root);
    this.#follow = (!active && this.asked) || (this.root?.contains(active) ?? false);
    this.#unseen = this.asked ? null : scope;
    const under = this.#top();
    scope.key = ++this.#keysGiven;
    scope.name = scope.id;
    for (let n = 2; this.#scopes.some((other) => other.name === scope.name); n++) {
      scope.name = `${scope.id}-${n}`;
    }
    this.#scopes = [...this.#scopes, scope];
    this.#interrupt(under.focus);
    for (const [control, own] of [...this.#entries]) {
      if (own === under) {
        control.covered();
      }
    }
    this.#settle(); // What the dial or a finger had lets go
    this.registry.changed();
    this.notify();
  }

  /** `tells`: what was held in it tells the app that it let go. Not if all of it is gone already. */
  closeScope(scope: Scope, tells = false): void {
    if (!this.#scopes.includes(scope) || scope === this.#main) {
      return;
    }
    const active: Element | null = activeFrom(this.root);
    this.#follow = (active === null && this.#reached !== null) || (scope.element?.contains(active) ?? false);
    const held = scope.held && tells;
    scope.held = scope.latched = scope.byFocus = false;
    this.#scopes = this.#scopes.filter((one) => one !== scope);
    if (held) {
      this.#release(scope);
    }
    this.registry.changed();
    this.notify();
    this.#top().focus?.notify();
  }

  /** It closed for good. What was in it is drawn a little longer, but its ids are free at once: the same dialog has the same ones wherever it is opened from. */
  forget(scope: Scope): void {
    for (const [control, own] of [...this.#entries]) {
      if (own === scope) {
        this.remove(control);
      }
    }
  }

  /** After a page over the rest came or went and was drawn: the page's own focus goes along. */
  settleDom(): void {
    if (!this.#follow) {
      return;
    }
    this.#follow = false;
    this.moveDom(this.#whereFocusGoes());
  }
  /** To what the dial is on, if that can have it, or else to what is open, or to the stage. Never to nothing: then its keys would do nothing. */
  /** What is open over the page, or null. */
  open(): Scope | null {
    return this.isCovered() ? this.#top() : null;
  }
  #whereFocusGoes(): HTMLElement | null {
    const scope = this.#top();
    const to = scope.focus && this.canBeUsed(scope.focus) ? scope.focus.stopElement(scope.stop) : null;
    return to && canHaveFocus(to) ? to : (scope.element ?? this.root);
  }
  /**
   * What had the page's focus in here was disabled, hidden or taken away, and a browser gives it to nothing then, or keeps it where no key does anything. It goes
   * where the dial is.
   */
  keepFocus(): void {
    const had = this.#reached;
    if (!had || (canHaveFocus(had) && !this.#isCoveredBySomething(had))) {
      return;
    }
    const active: Element | null = activeFrom(this.root);
    if (active && active !== had) {
      this.#reached = null; // Somebody took it elsewhere
      return;
    }
    this.moveDom(this.#whereFocusGoes());
  }
  #isCoveredBySomething(element: Element): boolean {
    const { element: top } = this.#top();
    return top !== null && !top.contains(element) && this.#places.has(element) && !this.#places.get(element)?.control.isNotice();
  }
  /** The same once React has drawn what changes now. */
  #keepFocusLater(): void {
    if (this.#reached && !this.#keeping) {
      this.#keeping = true;
      queueMicrotask(() => {
        this.#keeping = false;
        this.#settle(); // What was hidden is so by now, and all that is in it
    this.keepFocus();
      });
    }
  }
  isOpen(scope: Scope): boolean {
    return this.#scopes.includes(scope);
  }
  /** Whether something lies over the page. */
  isCovered(): boolean {
    return this.#scopes.length > 1;
  }

  covered(scope: Scope | null): boolean {
    const at = this.#scopes.indexOf(scope ?? this.#main);
    return at >= 0 && at < this.#scopes.length - 1;
  }
  onTop(control: Control): boolean {
    return this.#entries.get(control) === this.#top();
  }
  /** Whether a person can get to it: it is there, and nothing hides or covers it. */
  reaches(control: Control): boolean {
    return this.onTop(control) && !this.hides(control);
  }

  /** Puts something over this stage from code, until it calls `done`: stage.show((done) => <Toast text="Saved" onClosed={done} />) */
  show(node: (done: () => void) => ReactNode): () => void {
    const key = ++this.#keysGiven;
    const done = () => {
      this.#shown = this.#shown.filter((one) => one.key !== key);
      this.notify();
    };
    this.#shown = [...this.#shown, { key, node: node(done) }];
    this.notify();
    return done;
  }
  shown(): readonly { key: number; node: ReactNode }[] {
    return this.#shown;
  }

  // --- For React ----------------------------------------------------------------------------------------------------------------------

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };
  version = (): number => this.#version;
  notify(): void {
    this.#version++;
    for (const listener of [...this.#listeners]) {
      listener();
    }
  }
  /** The skin, the metrics or the words changed: everything there is drawn again, and nothing is made again. */
  restyle(skin: Skin, metrics: Metrics): void {
    this.skin = skin;
    this.metrics = metrics;
    for (const control of this.#entries.keys()) {
      control.notify();
    }
    for (const look of [...this.#lookers]) {
      look();
    }
    this.registry.changed();
  }
  readonly #lookers = new Set<() => void>();
  /** Calls it whenever the skin, the sizes or the words are others, until what it gives is called. */
  onStyle(look: () => void): () => void {
    this.#lookers.add(look);
    return () => void this.#lookers.delete(look);
  }

  // --- Inside --------------------------------------------------------------------------------------------------------------------------

  #top(): Scope {
    return this.#scopes.at(-1) ?? this.#main;
  }

  #inOrder(all: Control[]): Control[] {
    const at = (one: Control) => one.anchor ?? one.element;
    return all.sort((a, b) => {
      const [x, y] = [at(a), at(b)];
      return x && y && x !== y ? after(x, y) : 0;
    });
  }

  /** It is hidden, or something that it is in. */
  hides(control: Control): boolean {
    for (let one: Control | null = control; one; one = one.holder) {
      if (one.hidden()) {
        return true; // The page may not show that yet
      }
    }
    for (let at: HTMLElement | null = control.element; at && at !== this.root; at = at.parentElement) {
      if (at.hidden) {
        return true;
      }
    }
    return false;
  }

  #sources(): Source[] {
    this.resolve();
    const top = this.#scopes.filter((scope) => !scope.owner).at(-1) ?? this.#main;
    const all = [...this.#entries].filter(([control, scope]) => scope === top && !this.hides(control)).map(([control]) => control);
    return this.#inOrder(all);
  }

  /** `withFocus`: also what it is on if that can't be used now, so that the dial can go on from there. */
  #stops(scope: Scope, withFocus = false): Stop[] {
    const places = [...this.#entries].flatMap(([control, own]) => {
      const usable = own === scope && control.enabled() && !this.hides(control);
      const isFocus = withFocus && scope.focus === control;
      if (own !== scope || !(usable || isFocus)) {
        return [];
      }
      const count = control.stops();
      const all: Stop[] = Array.from({ length: count }, (_, stop) => ({ control, stop, usable: usable && control.canUse(stop), element: control.stopElement(stop) ?? control.element }));
      // It may have fewer than it had
      return isFocus && scope.stop >= count ? [...all, { control, stop: scope.stop, usable: false, element: control.element }] : all;
    });
    return places.sort((a, b) => (a.control !== b.control && a.element && b.element && a.element !== b.element ? after(a.element, b.element) : a.control === b.control ? a.stop - b.stop : 0));
  }

  /** The first one that is still on the screen, however far it was scrolled. */
  #firstInView(stops: readonly Stop[]): number {
    const screen = this.root?.getBoundingClientRect();
    if (!screen?.height) {
      return near(stops, -1, 1);
    }
    const edge = Math.max(0, screen.top) + this.px(32);
    const found = stops.findIndex(({ control, stop, usable }) => {
      const box = (control.stopElement(stop) ?? control.element)?.getBoundingClientRect();
      return usable && box !== undefined && box.top + box.height / 2 >= edge;
    });
    return found < 0 ? near(stops, stops.length, -1) : found;
  }

  #reveal(control: Control, stop: number): void {
    const element = control.stopElement(stop) ?? control.element;
    if (!element) {
      return;
    }
    let seen = false;
    for (const other of this.#entries.keys()) {
      if (other !== control && other.element?.contains(element)) {
        seen = other.bringIntoView(element) || seen;
      }
    }
    if (!seen) {
      element.scrollIntoView?.({ block: "nearest" });
    }
  }

  #scroll(steps: number): boolean {
    const scope = this.#top();
    const pages = [...this.#entries].filter(([control, own]) => own === scope && control.scrollBy && !this.hides(control)).map(([control]) => control);
    const page = pages.find((one) => scope.focus?.element && one.element?.contains(scope.focus.element)) ?? pages[0];
    return page?.scrollBy?.(steps * this.px(72)) ?? false;
  }

  /** The page's own focus follows the dial, but is never taken from elsewhere on the page. */
  #syncDom(): void {
    const scope = this.#top();
    const to = scope.focus?.stopElement(scope.stop);
    const active: Element | null = activeFrom(this.root);
    if (to && to !== active && active && this.root?.contains(active)) {
      this.moveDom(to);
    }
  }
}
