// Something with two numbers for one dial: a press holds the first, the next one the second, and the third lets go. One that can't be changed now is passed by.
import { Control } from "./control.ts";

export abstract class Paired<O extends object> extends Control<O> {
  #second = false;

  /** What both are called where one of them can't be changed: `disabledParts`. */
  protected abstract halves(): readonly [string, string];
  protected override hasPart(part: string): boolean {
    return this.halves().includes(part);
  }
  protected override takeUp(part: string): boolean {
    this.setPart(this.halves().indexOf(part));
    return true;
  }
  /** Whether that one can be changed now. */
  can(second: boolean): boolean {
    return !this.off(this.halves()[second ? 1 : 0]);
  }
  override stops(): number {
    return 1;
  }
  override canUse(): boolean {
    return this.can(false) || this.can(true);
  }
  override holds(): boolean {
    return this.canUse();
  }
  /** The one that the dial changes. */
  second(): boolean {
    return this.can(this.#second) || !this.can(!this.#second) ? this.#second : !this.#second;
  }
  protected override partInHand(): string {
    return this.halves()[this.part()];
  }
  override nextPart(): boolean {
    this.#second = !this.second() && this.can(true);
    return this.#second;
  }
  override part(): 0 | 1 {
    return this.second() ? 1 : 0;
  }
  override setPart(part: number): void {
    const before = this.second();
    this.#second = part === 1;
    if (this.second() !== before) {
      this.notify();
    }
  }
}
