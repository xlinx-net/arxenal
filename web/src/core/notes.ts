// The names of notes as people read them: words, so that C can be Do.
import { inOctave, type MiddleC, octaveOf } from "../music.ts";
import type { StageCore } from "./stage.ts";
import type { WordId } from "./words.ts";

const SHARPS = ["c", "c_sharp", "d", "d_sharp", "e", "f", "f_sharp", "g", "g_sharp", "a", "a_sharp", "b"];
const FLATS = ["c", "d_flat", "d", "e_flat", "e", "f", "g_flat", "g", "a_flat", "a", "b_flat", "b"];

export const pitchWord = (stage: StageCore, note: number, flats = false): string => stage.word(`note_${(flats ? FLATS : SHARPS)[inOctave(note)]}` as WordId);
export const noteText = (stage: StageCore, note: number, middle: MiddleC, flats = false): string => stage.word("note_name", { note: pitchWord(stage, note, flats), octave: octaveOf(note, middle) });
/** Whether these have it, in whichever octave. */
export const hasNote = (notes: readonly number[], note: number): boolean => nearestNotes(notes).some((one) => inOctave(one) === inOctave(note));
/** A note that somebody says with a fraction is the nearest one. */
export const nearestNotes = (notes: readonly number[]): number[] => notes.filter(Number.isFinite).map(Math.round);
