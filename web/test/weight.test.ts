// What a page with one button ships: `pnpm weigh`. It fails if that grows, such as by a table that nobody can leave out any more
import { describe, expect, it } from "vitest";
import { pages, weigh } from "../scripts/weigh.ts";

/** Without React, as it is sent before anything zips it, and a little over what it was at the fifteenth round: 233 and 102 kB, as every component can have parts that are off, that somebody else marks or that the app has names for, and knows when somebody comes and goes. 1 kB more since a stage is as dark as the system and has stronger lines where that asks for more contrast, and 25 kB for the seventh skin where all are there. The words, icons and skins are of all components. */
const most = { "one button": 262_500, "one button and one skin": 105_700 };
/** Words that only the code of others has. */
const foreign = ["arx-waveform", "arx-piano", "arx-envelope", "arx-day", "arx-radial", "arx-gradient", "arx-keypad"];

describe("a page ships only what it uses", () => {
  it.each(Object.entries(pages))("%s", { timeout: 60_000 }, async (name, lines) => {
    const { js, code } = await weigh(lines);
    expect(js).toBeLessThan(most[name as keyof typeof most]);
    expect(js).toBeGreaterThan(20_000); // It was really built
    expect(foreign.filter((word) => code.includes(word))).toEqual([]);
  });
});
