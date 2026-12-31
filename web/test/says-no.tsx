// An app that says no (279 to 283): every component of the catalogue's pages that a hand can change, by all that a hand, a dial, a keyboard and others can do, and an app that answers each callback
// with what was there, at once or once the hand is off again, or with something that neither had said. As an app that draws all that it has, and as one that leaves it to the component and has
// a `ref`. After that it has to be one that is made from what the app said: what others are offered, and what is drawn. And nothing that the app says may be told to it.
//   ARXENAL_TRY="stop 0"   only what has that in its name, and how much was tried
import { act, cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Field } from "../src/core/field.ts";
import type { Control } from "../src/index.ts";
import { answers, Answering, better, type By, type Deed, deedsOf, optionsOf, type Values } from "./answering.tsx";
import type { Entry } from "./entries.tsx";
import { drawnOf, entries, firstOther, offered, other } from "./made.tsx";

interface Looks {
  offered: Values[];
  drawn: string;
}
/** With the dial on the first place of it, as where that is after a while is another matter. */
function looksOf(one: Answering): Looks {
  const { stage } = one.shown;
  act(() => {
    stage.letGo();
    stage.turnTo(one.model as Control, 0);
    (one.model as Partial<Field<object>>).wantsKeys?.(); // Whether a keyboard comes up goes by where a finger was last
  });
  return { offered: offered(stage), drawn: drawnOf(stage) };
}

/** What is as it should be though it isn't as in a new one, and why. */
function isFine(name: string, { what, opens }: Deed, others: boolean): { all?: true; drawn?: true } {
  if (name === "piano_roll" && (opens || what.includes("while it is down"))) {
    return { drawn: true }; // Which of its tools is on no app is told, so it stays as a person left it
  }
  if (name === "gradient_field" && others && what.startsWith("one-remove")) {
    return { all: true }; // Two others in place of the two that are left keep the names of those, as nobody can say which is which
  }
  return {};
}
const ways = ["no at once", "no afterwards", "something else"] as const;
const only = process.env.ARXENAL_TRY;

export function anAppThatSaysNo(by: By): void {
  let [tried, told] = [0, 0];
  beforeEach(() => {
    vi.useFakeTimers();
    // As large as this is everything, so that a finger can be somewhere
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, 0, 200, 200));
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
  afterAll(() => {
    if (only !== undefined) {
      process.stdout.write(`${answers.length} components, ${tried} tries, ${told} callbacks\n`);
    }
  });

  describe(`an app that says no, by ${by}`, () => {
    it.each(answers)("%s", (name) => {
      const options = optionsOf(entries.get(name) as Entry);
      const others = better(name, options);
      const looks = (says: Values): Looks => {
        const made = new Answering(name, says, { by, says, atOnce: false });
        const all = looksOf(made);
        made.shown.unmount();
        return all;
      };
      const like = new Answering(name, options, { by, says: options, atOnce: false });
      const deeds = deedsOf(like).filter(({ what }) => !only || what.includes(only));
      like.shown.unmount();
      const wanted = { [ways[0]]: looks(options), [ways[2]]: looks(others) };
      const wrong: string[] = [];
      const before = told;
      for (const deed of deeds) {
        for (const way of ways) {
          const [says, atOnce, where] = [way === "something else" ? others : options, way !== "no afterwards", `${deed.what}, ${way}`];
          const is = new Answering(name, options, { by, says, atOnce });
          deed.does(is);
          tried++;
          told += is.times;
          if (is.times && is.gave !== null && is.gave !== "done") {
            wrong.push(`${where}: gave ${is.gave}`);
          }
          if (is.times && !atOnce) {
            is.answer();
          }
          if (is.answered && atOnce && !deed.meant) {
            act(() => {
              is.shown.stage.letGo();
              is.shown.stage.turnTo(is.beside as Control, 0);
            });
            wrong.push(...is.done.map((one) => `${where}: ${one}, and that was the app's own`));
          }
          wrong.push(...is.again.map((call) => `${where}: ${call} told it what it had said`));
          // Where it was told what it says in any case, what a hand did is finer than the whole numbers that it is told
          if (is.answered && !is.same) {
            for (let i = 0; i < 3 && is.shown.stage.isCovered() && is.shown.back(); i++) {
              // What opened closes
            }
            const [now, made, fine] = [looksOf(is), wanted[way === "something else" ? way : ways[0]] as Looks, isFine(name, deed, way === "something else")];
            const differs = fine.all ? null : (other(now.offered, made.offered, false) ?? (fine.drawn || now.drawn === made.drawn ? null : `drawn: ${firstOther(now.drawn, made.drawn)}`));
            if (differs) {
              wrong.push(`${where}: ${differs}`);
            }
          }
          is.shown.unmount();
        }
      }
      expect(only || told, "it told of something").not.toBe(before);
      expect(wrong.slice(0, 6), `${wrong.length} of ${deeds.length * ways.length}`).toEqual([]);
    });
  });
}
