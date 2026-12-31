import { join } from "node:path";

/** The catalogue that src/generated is written from, and that the tests hold the kit to. Only here: when another round is made beside it, this says which one it is. */
export const folder = join(import.meta.dirname, "../../catalogue");
