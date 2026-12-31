// A value, none, or something that nobody knows: no two of them are the same (290 to 294). For fields, and for the three pickers that can have none (319)
import type { WordId } from "./words.ts";

export type Has = "value" | "none" | "unknown";
export class There {
  #is: Has = "value";

  is(): Has {
    return this.#is;
  }
  /** Somebody knows what is in it. */
  known(): boolean {
    return this.#is !== "unknown";
  }
  /** There is none, and that is known. */
  isNone(): boolean {
    return this.#is === "none";
  }
  has(): boolean {
    return this.#is === "value";
  }
  /** True if that wasn't so. */
  becomes(is: Has): boolean {
    const differs = this.#is !== is;
    this.#is = is;
    return differs;
  }
  /** What the option of an app says. `none`: that there is none, and that may be. */
  begins(value: unknown, none: boolean): void {
    this.#is = value === null ? "unknown" : none ? "none" : "value";
  }
  /** What is in it, as a text that is another one whenever anything is. What nobody knows is another thing than none. */
  text(value: string): string {
    return this.has() ? value : this.known() ? "" : "\0";
  }
  /** What others hear while there is no value. */
  word(): WordId {
    return this.known() ? "not_set" : "not_known";
  }
}
