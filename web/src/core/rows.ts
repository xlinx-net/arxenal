import { same } from "./control.ts";
import { idsOf } from "./semantics.ts";

/** More than a screen shows and a document offers together. */
const KEPT = 300;

/**
 * Rows that an app answers one at a time. Such a function is data and no callback, so what it answered is kept, to see
 * whether another one says something else, and where a row is now.
 */
export class Rows<T> {
  readonly #read: (index: number) => T;
  readonly #about: (row: T, index: number) => { id?: string; label?: string };
  readonly #seen = new Map<number, T>();
  #ids: string[] | null = null;

  constructor(read: (index: number) => T, about: (row: T, index: number) => { id?: string; label?: string }) {
    this.#read = read;
    this.#about = about;
  }
  /** For what is shown or offered. */
  at(index: number): T {
    const row = this.#read(index);
    this.#seen.delete(index);
    this.#seen.set(index, row);
    for (const [oldest] of this.#seen) {
      if (this.#seen.size <= KEPT) {
        break;
      }
      this.#seen.delete(oldest);
    }
    return row;
  }
  /** One for each row. All of them are asked for that, once for as long as they are the same. */
  ids(count: number): string[] {
    if (this.#ids?.length !== count) {
      this.#ids = idsOf(count, (i) => this.#about(this.#read(i), i));
    }
    return this.#ids;
  }
  /**
   * Asks again, by another function or not. Gives what the ids were if anything is another one now, or null. The ids are
   * always known afterwards, as those of the rows before can't be asked for once there are others.
   */
  follow(count: number, other: boolean): readonly string[] | null {
    let differs = false;
    for (const [index, before] of [...this.#seen]) {
      if (index >= count) {
        this.#seen.delete(index);
        continue;
      }
      const row = this.#read(index);
      if (!same(before, row)) {
        differs = true;
        this.#seen.set(index, row);
      }
    }
    const before = this.#ids;
    if (differs || other || before?.length !== count) {
      this.#ids = null;
    }
    const now = this.ids(count);
    return differs || (before && (before.length !== now.length || before.some((id, i) => id !== now[i]))) ? (before ?? []) : null;
  }
}
