// How an app says by a `ref` what is so: for the program that says no, and for the catalogue's cases with components that keep their values
import type { Control } from "../src/index.ts";
import { idsOf } from "../src/core/semantics.ts";

type Values = Readonly<Record<string, unknown>>;
/** All that a component has to say something with. */
interface Any extends Control {
  [method: string]: any;
}
const ids = (all: readonly Values[]): string[] => idsOf(all.length, (i) => all[i] as { id?: string; label?: string });
/** A field holds also what won't do, as it does by its option. */
const maybe = (one: Any, value: unknown): void => (value === null ? one.setUnknown() : one.holdValue ? one.holdValue(String(value)) : one.setValue(value));

const own: Readonly<Record<string, (one: Any, is: Values) => void>> = {
  range_slider: (one, is) => one.set(is.low, is.high),
  toggle: (one, is) => (is.on === null ? one.setUnknown() : one.setOn(is.on)),
  cell: (one, is) => one.set(is.on, is.amount),
  cell_grid: (one, is) => one.setCells(is.cells),
  line_chart: (one, is) => one.show(is.point),
  bar_chart: (one, is) => one.show(is.point),
  carousel: (one, is) => one.show(is.chosen),
  accordion: (one, is) => one.setOn(is.open),
  pager: (one, is) => one.set(is.page, is.count),
  tree: (one, is) => {
    one.choose(is.chosen);
    ids(is.nodes as Values[]).forEach((id) => one.setOpen(id, (is.open as string[]).includes(id)));
  },
  transfer_list: (one, is) => one.setChosen(is.chosen),
  tag_field: (one, is) => one.setTags(is.tags),
  stepper: (one, is) => {
    one.setUnit(is.unit);
    maybe(one, is.value);
  },
  pad: (one, is) => one.set(is.x, is.y),
  reorder_list: (one, is) => one.setItems(is.items),
  time_picker: (one, is) => {
    one.set(is.hour, is.minute);
    if ("second" in is) {
      one.setSecond(is.second);
    }
  },
  color_picker: (one, is) => one.setRgba(is.rgba),
  calendar: (one, is) => one.set(is.date),
  weekdays: (one, is) => one.setDays(is.days),
  altimeter: (one, is) => one.setReference(is.reference),
  swatches: (one, is) => one.choose(is.value),
  envelope: (one, is) => one.setStages(is.stages),
  waveform: (one, is) => {
    for (const [mark, option] of [["start", "start"], ["loop_from", "loopFrom"], ["loop_to", "loopTo"], ["end", "end"]] as const) {
      if (typeof is[option] === "number") {
        one.setMark(mark, is[option]);
      }
    }
  },
  keys: (one, is) => one.setOctave(is.octave),
  mpe_keys: (one, is) => one.setOctave(is.octave),
  step_sequencer: (one, is) => {
    one.setOn(is.on);
    one.setLength(is.length);
  },
  piano_roll: (one, is) => {
    one.setNotes(is.notes);
    one.select(is.selected);
    one.setView(is.zoom, is.view, is.zoomNotes, is.viewNotes);
  },
  scale_chooser: (one, is) => one.set(is.root, is.mode),
  xy_field: (one, is) => {
    one.setTargets(is.targets);
    const [first, second] = ids(is.targets as Values[]);
    one.choose(is.x || first, is.y || second);
  },
  xyz_surface: (one, is) => {
    one.setMode(is.mode);
    const faders = is.faders as Values[];
    ids(faders).forEach((id, i) => one.setFader(id, faders[i]?.value));
  },
  mixer_strip: (one, is) => {
    one.setLevel(is.level);
    one.setPan(is.pan);
    one.setMute(is.mute);
    one.setSolo(is.solo);
    one.setArm(is.arm);
  },
  transport: (one, is) => {
    one.setPlaying(is.playing);
    one.setRecord(is.record);
    one.setLoop(is.loop);
    one.setMetronome(is.metronome);
    one.setTempo(is.tempo);
    if (typeof is.loopFrom === "number") {
      one.setLoopEnds(is.loopFrom, is.loopTo);
    }
  },
  now_playing: (one, is) => one.setAt(is.at),
  unseen_field: (one, is) => {
    one.setEntered(is.entered);
    one.setValue(is.value);
  },
  card_hand: (one, is) => one.pick(is.picked),
};

/** `is`: all options, as the props that they are here. */
export function sayByRef(component: string, model: Control, is: Values): void {
  const one = model as Any;
  const how = own[component];
  if (how) {
    how(one, is);
  } else if ("chosen" in is) {
    one.choose(is.chosen);
  } else if ("on" in is) {
    one.setOn(is.on);
  } else {
    maybe(one, is.value);
  }
}
