// MIDI Polyphonic Expression: each note has a channel of its own, so that it can be bent, pressed and moved by itself. After the MIDI Association's M1-100-UM, version
// 1.1, as ../lvgl/src/music.cpp has it. All of it is numbers that an app can send: the kit sends nothing. Nothing here needs React, the DOM or the rest of the kit.
import type { Board } from "./board.ts";

/** Semitones, if nobody says it, of a member and of a manager, and at most. */
export const BEND = 48;
export const MANAGER_BEND = 2;
export const MOST_BEND = 96;
/** The controller for up and down a key. */
export const SLIDE = 74;
/** Its middle, and a velocity that nobody measured. */
export const MIDDLE = 64;

export type Zone = "lower" | "upper";
/** How many member channels each has. 0: it isn't there. */
export interface Zones {
  readonly lower: number;
  readonly upper: number;
}
/** Bytes as they are sent. */
export type Message = readonly number[];

const between = (least: number, value: number, most: number) => Math.min(Math.max(least, value), most);
const whole = (value: number) => Math.floor(value + 0.5);

/** As a receiver has it after that message: the newer one takes channels from the other. */
export function configured(now: Zones, zone: Zone, members: number): Zones {
  const mine = between(0, Math.trunc(members), 15);
  const theirs = zone === "lower" ? now.upper : now.lower;
  const left = mine === 0 ? theirs : mine >= 14 ? 0 : Math.min(theirs, 14 - mine);
  return zone === "lower" ? { lower: mine, upper: left } : { lower: left, upper: mine };
}
/** Its channel: 1 or 16. */
export const managerOf = (zone: Zone): number => (zone === "lower" ? 1 : 16);
/** Channels from 1 to 16, from the one beside its manager on. */
export const membersOf = (zones: Zones, zone: Zone): number[] => Array.from({ length: between(0, Math.trunc(zones[zone]), 15) }, (_, i) => (zone === "lower" ? 2 + i : 15 - i));

const message = (kind: number, channel: number, ...values: number[]): Message => [kind | (between(1, Math.trunc(channel), 16) - 1), ...values.map((one) => between(0, Math.trunc(one), 127))];
/** A registered parameter: controllers 101 and 100 choose it, and 6 sets it. */
const registered = (channel: number, parameter: number, value: number): Message[] => [message(0xb0, channel, 101, 0), message(0xb0, channel, 100, parameter), message(0xb0, channel, 6, value)];

/** To its manager: so many members. */
export const configuration = (zone: Zone, members: number): Message[] => registered(managerOf(zone), 6, between(0, members, 15));
/** To one channel. A zone's members have to have the same. */
export const bendRange = (channel: number, semitones: number): Message[] => registered(channel, 0, between(0, semitones, MOST_BEND));
/** `velocity`: from 1, as 0 would be an end. */
export const noteOn = (channel: number, note: number, velocity: number): Message => message(0x90, channel, note, between(1, velocity, 127));
export const noteOff = (channel: number, note: number, velocity: number): Message => message(0x80, channel, note, velocity);
/** 14 bits: 8192 is none. Beyond the range it is its end. */
export function bendOf(semitones: number, range: number): number {
  const most = between(0, Math.trunc(range), MOST_BEND);
  return most === 0 || !Number.isFinite(semitones) ? 8192 : between(0, whole(8192 + (between(-most, semitones, most) / most) * 8192), 16383);
}
export const semitonesOf = (bend: number, range: number): number => ((between(0, bend, 16383) - 8192) / 8192) * between(0, range, MOST_BEND);
/** From 0 to 1 as 0 to 127. */
export const inSeven = (share: number): number => (Number.isFinite(share) ? whole(between(0, share, 1) * 127) : 0);
/** The lower seven bits come first. */
export function bend(channel: number, semitones: number, range: number): Message {
  const all = bendOf(semitones, range);
  return message(0xe0, channel, all & 127, all >> 7);
}
/** `share`: from 0 to 1. One that nobody knows isn't 0: send none then. */
export const pressure = (channel: number, share: number): Message => message(0xd0, channel, inSeven(share));
export const slide = (channel: number, share: number): Message => message(0xb0, channel, SLIDE, inSeven(share));

interface Member {
  readonly channel: number;
  notes: number;
  last: number;
  freed: number;
}
/**
 * Which channel a new note gets, after its appendix A.3: one that is free and had this note last, else the one with the fewest notes, and of those the one that has been
 * free for longest. It counts, and asks no clock.
 */
export class Channels {
  readonly #all: Member[];
  #count = 0;

  constructor(members: readonly number[] = membersOf({ lower: 15, upper: 0 }, "lower")) {
    this.#all = members.map((channel) => ({ channel, notes: 0, last: -1, freed: 0 }));
  }
  /** 0 without any member. */
  take(note: number): number {
    const had = (one: Member) => one.notes === 0 && one.last === note;
    const [best] = this.#all.toSorted((a, b) => Number(had(b)) - Number(had(a)) || a.notes - b.notes || a.freed - b.freed);
    if (!best) {
      return 0;
    }
    best.notes++;
    best.last = note;
    return best.channel;
  }
  giveBack(channel: number, note: number): void {
    const one = this.#all.find((other) => other.channel === channel && other.notes > 0);
    if (one) {
      one.notes--;
      one.last = note;
      one.freed = ++this.#count;
    }
  }
}

/**
 * Semitones, of a finger that came down on this note at `began`, and is at `x` now. There it is 0, so that nobody has to hit the middle of a key. What it was beside that
 * is evened out on the way: from three semitones on, the middle of a key is that very note.
 */
export function bendAt(board: Board, note: number, began: number, x: number): number {
  const beside = between(-1, board.pitch(began) - note, 1);
  const by = board.pitch(x) - note;
  const far = Math.abs(by);
  return by - beside * (far <= 1 ? 1 : far >= 3 ? 0 : (3 - far) / 2);
}
/** Up and down the key. `relative`: where it came down is the middle, and the ends are the ends. */
export function slideAt(began: number, up: number, relative: boolean): number {
  const to = Number.isFinite(up) ? between(0, up, 1) : 0.5;
  if (!relative) {
    return to;
  }
  const from = Number.isFinite(began) ? between(0, began, 1) : 0.5;
  return to < from ? (0.5 * to) / from : to > from ? 0.5 + (0.5 * (to - from)) / (1 - from) : 0.5;
}
