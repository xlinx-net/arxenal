// Several things that are one component to a person: the stages of an envelope, the marks of a waveform, the buttons and numbers of a transport. The dial goes
// from place to place, and in one with several values each press goes on to the next. To others each part is an affordance of its own.
import { Control, type Said } from "./control.ts";
import { ownWords, type Says, type Way } from "./ranges.ts";
import type { Affordance, Operation, Result } from "./semantics.ts";
import { askedOf, invoked, saysOfWay, switched } from "./shared.ts";
import { clamp } from "./text.ts";
import type { Complete } from "./types.ts";

interface Piece {
  /** What it adds to the id of the whole. */
  readonly ending: string;
  readonly enabled?: boolean;
  /** Not to others, as from somewhere else it would come too late. */
  readonly hidden?: boolean;
}
export interface ActionPiece extends Piece {
  readonly kind: "action";
}
export interface TogglePiece extends Piece {
  readonly kind: "toggle";
  on: boolean;
  readonly primary?: boolean;
}
export interface RangePiece extends Piece {
  readonly kind: "range";
  readonly way: Way;
  value: number;
  readonly unit?: string;
  /** What it is put back to. */
  readonly standard?: number | null;
  /** It goes back to that when a hand lets go. The component does it, and this only says so. */
  readonly sprung?: boolean;
  /** It is of the moment. */
  readonly passing?: boolean;
}
export type ControlPiece = ActionPiece | TogglePiece | RangePiece;

export abstract class Parted<O extends object> extends Control<O> {
  #pieces: ControlPiece[] = [];
  /** Which of them are at each place for the dial, in the order in which a press goes through them. */
  #places: readonly (readonly number[])[] = [];
  #at = 0;
  #leaving = 0;

  /** What each has now, from what the app said. Called again whenever it was drawn. */
  protected setPieces(pieces: ControlPiece[], places: readonly (readonly number[])[] = pieces.map((_, i) => [i])): void {
    const hand = this.piece(this.inHand());
    const now = pieces.find((one) => one.ending === hand?.ending);
    if (!(hand?.kind === "range" && now?.kind === "range" && hand.value === now.value)) {
      this.#leaving = 0; // Another value came from somewhere else
    }
    this.#pieces = pieces;
    this.#places = places;
  }
  pieces(): readonly ControlPiece[] {
    return this.#pieces;
  }
  places(): readonly (readonly number[])[] {
    return this.#places;
  }
  piece(index: number): ControlPiece | undefined {
    return this.#pieces[index];
  }
  /** The value of one with this ending, or null if there is none. */
  valueAt(ending: string): number | null {
    const one = this.#pieces.find((other) => other.ending === ending);
    return one?.kind === "range" ? one.value : null;
  }
  indexOf(ending: string): number {
    return this.#pieces.findIndex((one) => one.ending === ending);
  }
  placeOf(index: number): number {
    return this.#places.findIndex((place) => place.includes(index));
  }
  firstIn(place: number): number {
    return this.#places[place]?.[0] ?? -1;
  }
  /** What one is called where only some can be changed: `disabledParts`. */
  partName(index: number): string {
    return this.piece(index)?.ending.slice(1) ?? "";
  }
  /** Whether this one can be changed now, if all of the component can. */
  isFree(index: number): boolean {
    const one = this.piece(index);
    return one !== undefined && one.enabled !== false && !this.off(this.partName(index));
  }
  /** Which of a place turning is for: the one that it came to, or else the next that can be changed. */
  #now(place: readonly number[]): number {
    const from = clamp(0, this.#at, place.length - 1);
    const next = place.findIndex((index, i) => i >= from && this.isFree(index));
    return next >= 0 ? next : Math.max(0, place.findIndex((index) => this.isFree(index)));
  }
  /** The one that is called so, or -1. */
  #named(part: string): number {
    return part ? this.#pieces.findIndex((_, i) => this.partName(i) === part) : -1;
  }
  protected override hasPart(part: string): boolean {
    return this.#named(part) >= 0;
  }
  protected override placeFor(part: string): number {
    return this.placeOf(this.#named(part));
  }
  /** One without anything that it could be for is still a place. */
  override canUse(stop: number): boolean {
    const place = this.#places[stop];
    return !place || place.some((index) => !this.off(this.partName(index)));
  }
  protected override partInHand(): string | null {
    const index = this.inHand();
    return index < 0 ? null : this.partName(index);
  }

  protected override takeUp(part: string): boolean {
    const at = this.#places[this.onStage.focusedStop()]?.indexOf(this.#named(part)) ?? -1;
    if (at >= 0) {
      this.setPart(at);
    }
    return at >= 0;
  }

  override isGroup(): boolean {
    return true;
  }
  override suffixes(): readonly string[] {
    return this.#pieces.map((one) => one.ending);
  }
  override stops(): number {
    return this.#places.length;
  }
  override stopName(stop: number): string {
    return this.piece(this.firstIn(stop))?.ending ?? "";
  }
  override holds(): boolean {
    const stop = this.onStage.stopOf(this);
    const holds = (place: number) => {
      return this.piece(this.firstIn(place))?.kind === "range" && (this.#places[place]?.some((index) => this.isFree(index)) ?? false);
    };
    return stop < 0 ? this.#places.some((_, i) => holds(i)) : holds(stop);
  }
  /** The one that turning changes now, or -1. */
  inHand(): number {
    const place = this.held() ? this.#places[this.onStage.focusedStop()] : undefined;
    return place?.[this.#now(place)] ?? -1;
  }
  /** The one that is drawn as held: what turning changes, or what somebody else says. */
  handSeen(): number {
    const given = this.marksPart();
    return !given ? this.inHand() : given.held ? this.#named(given.part) : -1;
  }
  /** The one to show beside the label: what is marked by somebody else, what is in the hand, or else what the dial is on. -1 for none. */
  inView(): number {
    const given = this.marksPart();
    if (given) {
      return this.#named(given.part);
    }
    const hand = this.inHand();
    return hand >= 0 ? hand : this.firstIn(this.focusedStop());
  }
  override part(): number {
    const place = this.#places[this.onStage.stopOf(this)];
    return place ? this.#now(place) : this.#at;
  }
  override setPart(part: number): void {
    if (part !== this.#at) {
      this.#at = part;
      this.#leaving = 0;
      this.notify();
    }
  }
  override nextPart(): boolean {
    this.#leaving = 0;
    const place = this.#places[this.onStage.focusedStop()] ?? [];
    const next = place.findIndex((index, i) => i > this.#now(place) && this.isFree(index));
    this.#at = next < 0 ? place.length : next;
    return next >= 0;
  }
  override released(): void {
    this.#leaving = 0;
  }
  /** A finger took what is at this place: the first that can be changed. */
  protected takePlace(place: number): boolean {
    const index = this.#places[place]?.find((one) => this.isFree(one)) ?? -1;
    return index >= 0 && this.take(index);
  }
  /** A finger took this one. */
  protected take(index: number): boolean {
    const place = this.placeOf(index);
    if (place < 0 || !this.isFree(index) || !this.takeDial(place, true)) {
      return false;
    }
    this.setPart(this.#places[place]?.indexOf(index) ?? 0);
    return true;
  }

  // --- What each component does with them ---------------------------------------------------------------------------------------------

  /** What it is called to others. */
  abstract pieceName(index: number): string;
  /** Where a value can go, beside what the others have. */
  protected kept(_index: number, value: number): number {
    return value;
  }
  /** What is written in place of its number, or nothing. */
  protected saysPiece(_index: number, _value: number): string {
    return "";
  }
  /** The app's own words for one, if it has any. Then no number of the kit's is written for it. */
  protected saysOf(_index: number): Says | undefined {
    return null;
  }
  /** What functions of the app said last. React hands in others each time, and one may answer something else. */
  #answered = "";
  protected override followed(_before: Complete<O>, _now: Complete<O>, _said: Said): void {
    const now = this.#pieces.flatMap((_, i) => (typeof this.saysOf(i) === "function" ? [this.written(i)] : [])).join("\n");
    if (now !== this.#answered) {
      this.#answered = now;
      this.changed();
    }
  }
  /** A person, or another program, changed it: the app has to hear of it. */
  protected abstract pieceChanged(index: number): void;
  protected piecePressed(_index: number): void {}

  // --- What is done with them ------------------------------------------------------------------------------------------------------------

  /** What is written for this value of one: the app's words, or else the kit's own. Nothing if the app has words, but none for it. */
  textOf(index: number, value: number): string {
    const one = this.piece(index);
    return one?.kind === "range" ? (ownWords(this.saysOf(index), value, (other) => one.way.kept(other)) ?? (this.saysPiece(index, value) || one.way.text(value, one.unit))) : "";
  }
  written(index: number): string {
    const one = this.piece(index);
    return one?.kind === "range" ? this.textOf(index, one.value) : "";
  }
  /** The same for who can't see it. A browser would say a number of its own if there was nothing. */
  heard(index: number): string {
    return this.written(index) || this.onStage.word("not_known");
  }
  override activate(stop: number): void {
    this.pressPiece(this.firstIn(stop));
  }
  pressPiece(index: number): void {
    const one = this.piece(index);
    if (!this.isFree(index)) {
      return;
    }
    if (one?.kind === "toggle") {
      one.on = !one.on;
      this.changed();
      this.pieceChanged(index);
    } else if (one?.kind === "action") {
      this.piecePressed(index);
    }
  }
  /** As a person does: it is told. False if that is what it has. */
  put(index: number, wanted: number): boolean {
    const one = this.piece(index);
    if (one?.kind !== "range") {
      return false;
    }
    const least = one.way.scaled ? 0 : one.way.step * 1e-3;
    const value = one.way.kept(this.kept(index, wanted), one.value);
    if (Math.abs(value - one.value) <= least) {
      return false;
    }
    one.value = value;
    this.outdated(this.partName(index));
    this.changed();
    this.pieceChanged(index);
    return true;
  }
  /** From code, without a word to the app. */
  protected setPiece(index: number, value: number): void {
    const one = this.piece(index);
    if (one?.kind === "range") {
      const next = one.way.kept(value, one.value);
      if (next !== one.value) {
        one.value = next;
        this.#leaving = 0;
        this.changed();
      }
    }
  }
  override arrow(arrow: "left" | "right" | "up" | "down"): number {
    const goes = this.held() ? arrow === "right" || arrow === "up" : arrow === "right" || arrow === "down";
    return goes ? 1 : -1;
  }
  override turned(steps: number): void {
    const index = this.inHand();
    const one = this.piece(index);
    if (one?.kind === "range") {
      const { value, leaving } = one.way.turned(one.value, steps, this.#leaving);
      this.#leaving = leaving;
      this.put(index, value);
    }
  }

  protected describePiece(index: number): Affordance {
    const one = this.#pieces[index] as ControlPiece;
    const about = { id: this.id() + one.ending, label: this.pieceName(index), enabled: this.enabled() && one.enabled !== false, ...this.sayOff(this.partName(index)) };
    if (one.kind === "action") {
      return this.action(about);
    }
    if (one.kind === "toggle") {
      return this.toggle(one.on, { ...about, ...(one.primary ? { primary: true } : {}) });
    }
    const { way, value, unit = "", standard = null, sprung = false, passing = false } = one;
    const says = this.saysOf(index) ? this.written(index) : this.saysPiece(index, value) || undefined;
    return this.range(value, way.min, way.max, way.step, {
      ...about,
      unit,
      ...saysOfWay(way, value),
      ...(says === undefined ? {} : { says }),
      ...(sprung ? { sprung: true } : {}),
      ...(sprung || passing ? { passing: true } : {}),
      ...(standard === null ? {} : { default: sprung ? way.kept(standard) : way.taken(standard), ...(way.scaled ? { defaultAt: way.at(standard) } : {}) }),
    });
  }
  override describe(): Affordance[] {
    return this.#pieces.flatMap((one, i) => (one.hidden ? [] : [this.describePiece(i)]));
  }
  override perform(id: string, operation: Operation): Result {
    const index = this.indexOf(id.slice(this.id().length));
    const one = this.piece(index);
    if (!one) {
      return "unknown";
    }
    if (one.kind === "action") {
      return invoked(operation, () => this.pressPiece(index));
    }
    if (one.kind === "toggle") {
      return switched(operation, one.on, () => this.pressPiece(index));
    }
    if (operation.op === "nudge") {
      return this.put(index, one.way.moved(one.value, operation.delta)) ? "done" : "no_effect";
    }
    if (operation.op !== "set") {
      return "unsupported";
    }
    const asked = askedOf(operation, one.way);
    if (asked === null) {
      return "bad_arguments";
    }
    this.put(index, one.way.taken(asked, one.value));
    return "done";
  }
}
