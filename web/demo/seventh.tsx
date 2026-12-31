// What came with the catalogue's sixth and seventh rounds: faders, lit pads, and all of sound and MIDI. The app keeps the time in here, and never the kit
import { createElement, type FunctionComponent, type ReactNode, useEffect, useRef, useState } from "react";
import page from "../../catalogue/pages/synth.json";
import * as arx from "../src/index.ts";
import {
  Cell, CellGrid, type Clip, ClipGrid, Dial, Envelope, Fader, InARow, Keys, MidiMonitor, type MidiMonitorHandle, MixerStrip, NoteField, Page, PianoRoll, ScaleChooser, Scope, Slider, Spectrum, StepSequencer, StereoMeter, Transport, useStage,
  Waveform,
} from "../src/index.ts";
import * as begins from "../src/generated/begins.ts";
import { notesOf } from "../src/music.ts";
import type { Specimen } from "./specimens.tsx";

const nothing = () => {};
/** A size is in pixels, so a tiny screen has its own. */
const useSize = (size: number) => (useStage().metrics.tiny ? 0 : size);

const LEVEL = [{ at: 0, value: -60 }, { at: 0.2, value: -30 }, { at: 0.55, value: -10 }, { at: 0.8, value: 0 }, { at: 1, value: 6 }];
const FIFTY = Array.from({ length: 96 }, (_, i) => Math.sin((i / 96) * Math.PI * 4) * 0.7 + Math.sin((i / 96) * Math.PI * 12) * 0.2);
/** A drum, or something like it. */
const HIT = Array.from({ length: 900 }, (_, i) => Math.sin(i * 0.9 + 30 * Math.exp(-i / 90)) * Math.exp(-i / 260) * (1 - Math.exp(-i / 4)));
const LEVELS = Array.from({ length: 64 }, (_, i) => -18 - i * 0.7 + 14 * Math.sin(i * 0.55) * Math.exp(-i / 50));

function Faders(): ReactNode {
  const length = useSize(200);
  const [hand, setHand] = useState(20);
  return (
    <InARow gap={useStage().metrics.tiny ? 6 : 18}>
      <Fader label="Attack" unit="%" defaultValue={30} length={length} />
      <Fader label="Volume" unit="dB" scale={LEVEL} defaultValue={-12} marks={[{ value: 0, word: "0 dB" }]} ruler length={length} />
      {/* The one in the hand has no motor. A press moves it nearer */}
      {length > 0 && <Fader label="Hand" defaultValue={70} pickup={hand} length={length} tone="success" onChange={nothing} />}
      {length > 0 && <arx.Button label="Move" size="small" variant="soft" tone="neutral" onPress={() => setHand((now) => (now + 15) % 100)} />}
    </InARow>
  );
}
function Knobs(): ReactNode {
  const size = useSize(118);
  return (
    <InARow>
      <Dial label="Wave" endless size={size} defaultValue={2} max={3} fill="none" marks={[0, 1, 2, 3].map((value) => ({ value }))} says={["Sine", "Triangle", "Saw", "Square"].map((text, value) => ({ value, text }))} />
      <Dial label="Tune" endless size={size} min={-24} max={24} unit="st" defaultValue={7} marks={[{ value: 0 }]} resetTo={0} />
    </InARow>
  );
}

const rows = [{ label: "LFO" }, { label: "Env" }, { label: "Wheel" }];
const columns = [{ label: "Pitch" }, { label: "Cut" }, { label: "Pan" }, { label: "Vol" }];
const Matrix = (): ReactNode => (
  <CellGrid
    label="Matrix"
    rows={rows}
    columns={columns}
    twoSided
    defaultCells={[
      { row: "lfo", column: "pitch", on: true, amount: 0.1 },
      { row: "lfo", column: "pan", on: true, amount: -0.45 },
      { row: "env", column: "cut", on: true, amount: 0.75 },
      { row: "wheel", column: "cut", amount: -0.3 },
      { row: "wheel", column: "vol", on: true, amount: 0.5, color: "#c86bff" },
    ]}
  />
);

const kicks = [1, 5, 9, 13].map((step) => ({ row: "kick", step }));
const snares = [5, 13].map((step) => ({ row: "snare", step, amount: 0.7 }));
/** The app has the clock, and says where it plays. */
function Beat(): ReactNode {
  const [playing, setPlaying] = useState(false);
  const [tempo, setTempo] = useState(112);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!playing) {
      return;
    }
    const timer = setInterval(() => setStep((now) => (now % 16) + 1), 15000 / tempo);
    return () => clearInterval(timer);
  }, [playing, tempo]);
  return (
    <>
      <Transport id="beat" playing={playing} onPlay={setPlaying} onStop={() => { setPlaying(false); setStep(0); }} tempo={tempo} onTempo={setTempo} clock={() => performance.now()} position={(Math.max(1, step) - 1) * 120} />
      <StepSequencer label="Beat" rows={[{ label: "Kick" }, { label: "Snare" }, { label: "Hat" }]} amounts defaultOn={[...kicks, ...snares]} playhead={step} />
    </>
  );
}
/** A scale lights the keys that are in it. */
function InScale(): ReactNode {
  const [scale, setScale] = useState<{ root: number; mode: string }>({ root: 9, mode: "minor" });
  return (
    <>
      <ScaleChooser label="Scale" root={scale.root} mode={scale.mode} onChange={(root, mode) => setScale({ root, mode })} />
      <Keys label="Keys" from={48} to={72} highlight={notesOf(scale.root, scale.mode as "minor")} computerKeys />
    </>
  );
}
/** What is pressed only asks. Here it waits a moment before it plays, as with a program that waits for the next bar. */
function Clips(): ReactNode {
  const [clips, setClips] = useState<Clip[]>([
    { track: "drums", scene: "intro", name: "Break", state: "playing" },
    { track: "bass", scene: "intro", name: "Low" },
    { track: "drums", scene: "drop", name: "Fill" },
    { track: "keys", scene: "drop", name: "Pad", state: "queued" },
    { track: "bass", scene: "drop", name: "Take", state: "recording" },
  ]);
  const say = (is: (one: Clip) => boolean, state: Clip["state"]) => setClips((all) => all.map((one) => (is(one) ? { ...one, state } : one)));
  return (
    <ClipGrid
      label="Set"
      tracks={[{ label: "Drums" }, { label: "Bass" }, { label: "Keys" }]}
      scenes={[{ label: "Intro" }, { label: "Drop" }]}
      clips={clips}
      onClip={(track, scene, on) => say((one) => one.track === track && one.scene === scene, on ? "queued" : "stopped")}
      onScene={(scene) => say((one) => one.scene === scene, "playing")}
      onStop={(track) => say((one) => one.track === track, "stopped")}
    />
  );
}
function Mixer(): ReactNode {
  const length = useSize(110);
  return (
  <InARow gap={useStage().metrics.tiny ? 2 : 10}>
    <MixerStrip length={length} label="Drums" defaultLevel={-6} defaultPan={-20} left={-12} right={-15} peakLeft={-6} peakRight={-9} onPan={nothing} onMute={nothing} onSolo={nothing} onArm={nothing} />
    <MixerStrip length={length} label="Bass" defaultLevel={-10} defaultMute left={-60} right={-60} onPan={nothing} onMute={nothing} onSolo={nothing} onArm={nothing} />
    <MixerStrip length={length} label="Keys" defaultLevel={0} defaultPan={35} defaultSolo defaultArm left={3} right={-4} peakLeft={5} clipLeft onPan={nothing} onMute={nothing} onSolo={nothing} onArm={nothing} />
  </InARow>
  );
}
function Out(): ReactNode {
  const [clip, setClip] = useState(true);
  return <StereoMeter label="Out" left={-9} right={-14} peakLeft={2} peakRight={-7} clipLeft={clip} correlation={0.7} onClear={() => setClip(false)} />;
}
/** Web MIDI, as an app wires it: only once somebody asks for it, and never by the kit. */
function Heard(): ReactNode {
  const log = useRef<MidiMonitorHandle>(null);
  return (
    <>
      <MidiMonitor
        label="Came in"
        rows={4}
        ref={log}
        events={[
          { kind: "note_on", channel: 1, number: 60, value: 96, at: "0:01.2" },
          { kind: "control", channel: 1, number: 74, value: 64, at: "0:01.4" },
          { kind: "bend", channel: 1, value: -820, at: "0:01.5" },
          { kind: "note_off", channel: 1, number: 60, value: 0, at: "0:01.9" },
          { kind: "sysex", value: 12, port: "Desk" },
        ]}
      />
      <Keys from={60} to={71} leastOctave={0} mostOctave={0} height={useSize(110)} onNote={(number, value, on) => log.current?.add({ kind: on ? "note_on" : "note_off", channel: 1, number, value })} />
    </>
  );
}

function Envelopes(): ReactNode {
  const [height, less] = [useSize(110), useSize(60)];
  return (
    <>
      <Envelope label="Filter" height={height} defaultStages={[{ id: "attack", time: 5, level: 1, fixed: true }, { id: "decay", time: 400 }, { id: "sustain", level: 0.4 }, { id: "release", time: 600, level: 0, fixed: true }]} />
      <Envelope label="Pitch" tone="success" curves height={less} defaultStages={[{ label: "Rise", time: 40, level: 0.8, curve: 0.6 }, { id: "decay", time: 900, level: 0, fixed: true, curve: 0.8 }]} />
    </>
  );
}
function Waves(): ReactNode {
  const height = useSize(70);
  return (
    <>
      <Waveform label="Kick" samples={HIT} unit="ms" length={820} defaultStart={20} defaultLoopFrom={240} defaultLoopTo={420} defaultEnd={700} />
      <Waveform label="LFO" shape="triangle" turns={2} playhead={30} height={height} tone="success" />
    </>
  );
}

export const seventh: Specimen[] = [
  { name: "fader", view: () => <Faders /> },
  { name: "cell", view: () => <InARow><Cell label="Kick" defaultOn defaultAmount={0.8} /><Cell label="Snare" defaultAmount={0.4} /><Cell label="Pan" twoSided defaultOn defaultAmount={-0.35} tone="success" held /></InARow> },
  { name: "cell_grid", view: () => <Matrix /> },
  { name: "envelope", view: () => <Envelopes /> },
  { name: "waveform", view: () => <Waves /> },
  { name: "scope", view: () => <Scope label="Scope" samples={FIFTY} trigger={0} /> },
  { name: "spectrum", view: () => <Spectrum label="Spectrum" levels={LEVELS} peaks={LEVELS.map((one, i) => one + 4 + (i % 5))} /> },
  { name: "keys", view: () => <Keys label="Keys" from={48} to={64} held={[52]} highlight={[0, 2, 4, 5, 7, 9, 11]} /> },
  { name: "step_sequencer", view: () => <StepSequencer label="Beat" rows={[{ label: "Kick" }, { label: "Snare" }]} amounts defaultOn={[...kicks, ...snares]} playhead={6} defaultLength={14} onLength={nothing} /> },
  { name: "piano_roll", view: () => <PianoRoll label="Bass" from={45} to={62} playhead={2.5} defaultNotes={[{ note: 48, at: 0, length: 1 }, { note: 55, at: 1, length: 0.5, velocity: 60 }, { note: 51, at: 2, length: 1.5 }, { note: 60, at: 4, length: 2, velocity: 120 }]} /> },
  { name: "clip_grid", view: () => <Clips /> },
  { name: "scale_chooser", view: () => <ScaleChooser label="Scale" defaultRoot={9} defaultMode="minor" /> },
  { name: "mixer_strip", view: () => <Mixer /> },
  { name: "stereo_meter", view: () => <><Out /><StereoMeter label="Reduction" left={-7} min={-24} max={0} hangs /></> },
  { name: "note_field", view: () => <><NoteField label="Root" defaultValue={61} /><NoteField label="Split" defaultValue={70} middleC="c4" flats max={64} /></> },
  { name: "midi_monitor", view: () => <Heard /> },
];

// --- The catalogue's own synthesizer --------------------------------------------------------------------------------------------------------

export type Entry = { component: string; children?: Entry[] } & Record<string, unknown>;
const camel = (name: string) => name.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase());
const all = arx as unknown as Record<string, FunctionComponent<Record<string, unknown>>>;
/** What each keeps itself here, as this app has no sound behind it. */
const starts: Readonly<Record<string, Readonly<Record<string, string>>>> = begins;
const named = (option: string) => (option === "default_value" ? "resetTo" : camel(option));
const camels = (value: unknown): unknown =>
  Array.isArray(value) ? value.map(camels) : typeof value === "object" && value ? Object.fromEntries(Object.entries(value).map(([key, one]) => [named(key), camels(one)])) : value;
/** A page of the catalogue as it is written there: ../catalogue/pages. */
export function Drawn({ entry }: { entry: Entry }): ReactNode {
  const { component, children = [], ...options } = entry;
  const found = all[camel(`_${component}`)];
  const props = Object.fromEntries(
    Object.entries(options).map(([name, value]) =>
      name.startsWith("on_") ? [camel(name), nothing] : [starts[component]?.[camel(name)] ?? named(name), camels(value)],
    ),
  );
  return found && createElement(found, props, ...children.map((child, i) => <Drawn key={i} entry={child} />));
}
const Synth = (): ReactNode => (page.options as unknown as Entry[]).map((entry, i) => <Drawn key={i} entry={entry} />);

export const seventhPages: Record<string, () => ReactNode> = {
  "Shaping sound": () => (
    <Page title="Shaping">
      <Slider label="Cutoff" min={20} max={20000} scale="log" unit="Hz" defaultValue={440} marks={[{ value: 100, word: "100" }, { value: 1000, word: "1k" }, { value: 10000, word: "10k" }]} />
      <Knobs />
      <Envelope label="Loudness" />
      <Waveform label="Kick" samples={HIT} defaultStart={2} defaultEnd={80} />
      <Scope label="Scope" samples={FIFTY} trigger={0} />
      <Spectrum label="Spectrum" levels={LEVELS} />
    </Page>
  ),
  Playing: () => (
    <Page title="Playing">
      <Beat />
      <InScale />
      <PianoRoll label="Bass" />
      <Clips />
    </Page>
  ),
  Mixing: () => (
    <Page title="Mixing">
      <Mixer />
      <Out />
    </Page>
  ),
  "Notes and messages": () => (
    <Page title="MIDI">
      <NoteField label="Root" />
      <Slider label="Cutoff" learning defaultValue={40} />
      <Heard />
    </Page>
  ),
};
/** What sliders, dials and numbers got: marks, a scale, words, and a dial without an end. */
const Marked = (): ReactNode => (
  <Page title="Marks">
    <Slider label="Pan" min={-50} max={50} marks={[{ value: 0, word: "Middle" }]} resetTo={0} />
    <Slider label="Cutoff" min={20} max={20000} scale="log" unit="Hz" defaultValue={440} marks={[{ value: 100, word: "100" }, { value: 1000, word: "1k" }, { value: 10000, word: "10k" }]} />
    <arx.Number label="Voices" defaultValue={8} max={32} marks={[{ value: 8, word: "usual" }, { value: 16 }]} />
    <Knobs />
    <Dial label="Cutoff" size={280} min={20} max={20000} scale="log" unit="Hz" defaultValue={1200} marks={[{ value: 100, word: "100" }, { value: 1000, word: "1k" }, { value: 10000, word: "10k" }]} />
    <Dial label="Level" size={280} endless scale={LEVEL} unit="dB" defaultValue={-10} fill="start" marks={[{ value: 0, word: "0 dB" }, { value: -30, word: "-30" }]} />
    <Dial label="Hand" size={160} defaultValue={80} pickup={25} />
    <Dial label="Heat" size={160} defaultValue={null} unit="°C" />
    <Fader label="Heat" defaultValue={null} length={160} marks={[{ value: 50, word: "half" }]} />
    <Slider label="Cutoff" learning defaultValue={40} />
  </Page>
);
export const wholeSynth: Record<string, () => ReactNode> = { "Marks and scales": () => <Marked />, "The catalogue's synth": () => <Synth /> };
