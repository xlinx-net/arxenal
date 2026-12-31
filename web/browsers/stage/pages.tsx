// Pages for the tests of behaviour: what they are told is kept in window.told, so that a test sees what an app would get
import { type ReactNode, useRef, useState } from "react";
import type { DisabledPart, RangeSliderHandle, SliderHandle } from "../../src/index.ts";
import { DatePicker, LineChart, Marquee, MixerStrip, Reading, Sparkline } from "../../src/index.ts";
import {
  Channels, ColorPicker, Radial, TimePicker, Transport, Weekdays,
  Alert, Button, Card, CardHand, CardPile, Cell, CellGrid, Dial, Row, StepSequencer, Toast, CidrField, CodeField, ColorField, DateField, Dialog, Drawer, Envelope, Fader, HexField, HoldToConfirm, HostField, Ipv4Field, Ipv6Field, Keys, List, MacField, MpeKeys, Pad, Page, PianoRoll, PinPad, PlayingCard, PortField, RangeSlider, ReorderList, SearchField, SecretField, SlideToConfirm,
  Slider, TagField, Text, TextField, Toggle, Wheel, XyField, XyzSurface,
} from "../../src/index.ts";

import { pickers } from "./eighteenth.tsx";
import { nones } from "./seventeenth.tsx";
import { Fitting, lengths, Small } from "./sixteenth.tsx";

/** Without who did it, which the library says last. */
const tell = (what: string) => (...values: unknown[]) => void window.told.push([what, ...values.filter((one) => one !== "hand" && one !== "program")]);

function Keyboard(): ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <Page title="Keys">
      <Slider label="Level" defaultValue={40} onChange={tell("level")} />
      <Toggle label="Pump" onChange={tell("pump")} />
      <TextField label="Name" defaultValue="Attic" onChange={tell("name")} onDone={tell("name done")} />
      <Button label="Delete" onPress={() => setOpen(true)} />
      <Wheel label="Brew" items={["Filter", "Espresso", "Lungo", "Ristretto"]} defaultChosen={1} onChange={tell("brew")} />
      {open && (
        <Dialog
          title="Delete it?"
          text="It is gone from everywhere."
          buttons={[{ label: "Keep", onPress: tell("keep") }, { label: "Delete", tone: "danger", onPress: tell("delete") }]}
          onClosed={() => setOpen(false)}
        />
      )}
    </Page>
  );
}

/** Each of the ways in which what has the page's focus goes away from under it. */
function Vanishing(): ReactNode {
  const [gone, setGone] = useState<readonly string[]>([]);
  const [asks, setAsks] = useState(false);
  const go = (one: string) => setGone((all) => [...all, one]);
  Object.assign(window, { go });
  const is = (one: string) => gone.includes(one);
  return (
    <Page title="Going">
      <Button label="First" />
      <Button label="Send" disabled={is("send")} onPress={() => go("send")} />
      <Button label="Delete" disabled={is("delete")} onPress={() => setAsks(true)} />
      <Alert title="Low battery" canClose />
      {!is("row") && <Row label="Radio" onPress={() => go("row")} />}
      {!is("app") && <Button label="Old" />}
      <Button label="Last" onPress={tell("last")} />
      {asks && <Dialog title="Delete it?" buttons={[{ label: "Yes", onPress: () => go("delete") }]} onClosed={() => setAsks(false)} />}
      <Toast text="Saved" action="Undo" ms={600_000} />
    </Page>
  );
}

/** As a remote control has it: where things are comes back at once, and what they are called only when somebody far away has answered, which here the test does. */
function Remote(): ReactNode {
  const [at, setAt] = useState({ attack: 0.1, release: 0.5, sustain: 0.7 });
  const [words, setWords] = useState<Record<string, { value: number; text: string }[]>>({ attack: [{ value: 0.1, text: "5 ms" }], release: [{ value: 0.5, text: "80 ms" }], sustain: [{ value: 0.7, text: "-3 dB" }] });
  Object.assign(window, { answer: (stage: string, value: number, text: string) => setWords((all) => ({ ...all, [stage]: [{ value, text }] })) });
  return (
    <Page title="Remote">
      <Envelope
        label="Amp"
        stages={[
          { id: "attack", place: at.attack, steps: 100, level: 1, fixed: true, timeSays: words.attack },
          { id: "sustain", level: at.sustain, levelSays: words.sustain },
          { id: "release", place: at.release, steps: 100, level: 0, fixed: true, timeSays: words.release },
        ]}
        onChange={(stage, part, value) => {
          tell("amp")(stage, part, value);
          setAt((all) => ({ ...all, [stage]: value }));
        }}
      />
      <Button label="Next" />
    </Page>
  );
}

/** One that keeps its values, and somebody far away who says others: the test. */
function Told(): ReactNode {
  const [slider, band] = [useRef<SliderHandle>(null), useRef<RangeSliderHandle>(null)];
  Object.assign(window, { say: { heat: (value: number) => slider.current?.setValue(value), band: (low: number, high: number) => band.current?.set(low, high) } });
  return (
    <Page title="Told">
      <Slider label="Heat" defaultValue={10} onChange={tell("heat")} ref={slider} />
      <RangeSlider label="Band" defaultLow={10} defaultHigh={90} onChange={tell("band")} ref={band} />
      <TimePicker label="Alarm" defaultHour={7} />
    </Page>
  );
}

/** Some of it can't be changed, while the rest can. */
function Locked(): ReactNode {
  const [parts, setParts] = useState<Record<string, DisabledPart[]>>({ band: [{ part: "low", why: "Fixed" }], head: [{ part: "x" }], days: [{ part: "tuesday", why: "A holiday" }], lamp: [{ part: "green" }] });
  Object.assign(window, { lock: (one: string, all: DisabledPart[]) => setParts((now) => ({ ...now, [one]: all })) });
  return (
    <Page title="Locked">
      <RangeSlider label="Band" defaultLow={20} defaultHigh={60} disabledParts={parts.band} onChange={tell("band")} />
      <Pad label="Head" size={200} disabledParts={parts.head} onChange={tell("head")} />
      <Weekdays label="Days" disabledParts={parts.days} onChange={tell("days")} />
      <Channels label="Lamp" defaultValue="#808080" disabledParts={parts.lamp} onChange={tell("lamp")} />
    </Page>
  );
}

/** As an app that asks somebody far away: it draws what it knows, and that is news of before until the test answers. */
function Late(): ReactNode {
  const [paint, setPaint] = useState("#102030");
  const [hue, setHue] = useState(0);
  Object.assign(window, { answer: { paint: setPaint, hue: setHue } });
  return (
    <Page title="Late">
      <Channels label="Paint" value={paint} onChange={tell("paint")} />
      <ColorPicker label="Lamp" size={240} hue={hue} light={50} onChange={(_, now) => tell("hue")(now)} />
    </Page>
  );
}

const rooms = Array.from({ length: 40 }, (_, i) => ({ label: `Room ${i + 1}` }));
function House(): ReactNode {
  const [open, setOpen] = useState(true);
  return (
    <Page centered>
      <Button label="House" onPress={() => setOpen(true)} />
      {open && <Drawer title="House" choices={rooms.slice(0, 5)} chosen={0} onChange={tell("room")} onClosed={() => {
        tell("closed")();
        setOpen(false);
      }} />}
    </Page>
  );
}

const FAR = "Words that are much too long for a place of so few pixels, whatever the font of this machine is";
/** Its clock is the test's, so nothing has to be waited for. */
function Going(): ReactNode {
  const [{ now, moves, wide }, setAll] = useState({ now: 0, moves: true, wide: 300 });
  Object.assign(window, { say: (more: object) => setAll((all) => ({ ...all, ...more })) });
  return (
    <Page title="Going">
      <Marquee text={FAR} at={now} speed={60} moves={moves} width={wide} />
      <Marquee text="Short" at={now} align="right" width={300} />
      <Button label="Next" />
    </Page>
  );
}
function Caught(): ReactNode {
  const [locked, setLocked] = useState(false);
  Object.assign(window, { lock: setLocked });
  return (
    <Page title="Caught">
      <Card title="Lamp" disabled={locked} whyDisabled="Locked">
        <Slider label="Light" defaultValue={40} onChange={tell("light")} />
        <Toggle label="Fan" onChange={tell("fan")} />
      </Card>
      <Button label="Next" onPress={tell("next")} />
    </Page>
  );
}

/** Something of the app's own, and the kit's components over it. */
const Scene = (): ReactNode => (
  <div style={{ position: "relative", display: "grid", justifyItems: "start", gap: 8, height: "100%" }}>
    <div id="behind" onClick={() => tell("behind")()} style={{ position: "absolute", inset: 0 }} />
    <Dial label="Mix" size={100} defaultValue={45} letsThrough onChange={tell("mix")} />
    <Dial label="Turn" size={100} endless letsThrough onChange={tell("turn")} />
    <Radial label="Tools" size={130} items={[{ label: "One" }, { label: "Two" }]} letsThrough onPick={tell("pick")} />
    <CardHand label="Hand" size={40} width={200} cards={[{ card: "7H" }, { card: "QS" }]} letsThrough onPlay={tell("play")} />
  </div>
);
/** All that a hand drags, and each can be taken away from under it. */
function Taken(): ReactNode {
  const [gone, setGone] = useState<readonly string[]>([]);
  Object.assign(window, { take: (one: string) => setGone((all) => [...all, one]) });
  const all: Record<string, ReactNode> = {
    slider: <Slider label="Heat" defaultValue={10} onChange={tell("slider")} />,
    dial: <Dial label="Bend" size={120} min={-60} max={60} sprung onChange={tell("dial")} />,
    pad: <Pad label="Head" size={120} onChange={tell("pad")} />,
    fader: <Fader label="Level" length={100} onChange={tell("fader")} />,
    cell: <Cell label="Kick" onChange={tell("cell")} onHold={tell("held")} />,
    order: <ReorderList defaultItems={[{ label: "One" }, { label: "Two" }, { label: "Three" }]} onChange={tell("order")} />,
  };
  return (
    <Page title="Taken">
      {Object.entries(all).map(([name, one]) => !gone.includes(name) && <div key={name} id={name}>{one}</div>)}
      <Button label="Next" onPress={tell("next")} />
    </Page>
  );
}
/** Marks that somebody else gives. `mark("Head", "y", true)` */
function Marked(): ReactNode {
  const [marks, setMarks] = useState<Record<string, { markedPart: string; markedPartHeld: boolean }>>({});
  Object.assign(window, { mark: (one: string, markedPart: string, markedPartHeld = false) => setMarks((all) => ({ ...all, [one]: { markedPart, markedPartHeld } })) });
  return (
    <Page title="Marked">
      <Pad label="Head" size={140} defaultX={30} defaultY={60} {...marks.pad} />
      <XyField label="Field" size={140} canChoose={false} defaultTargets={[{ id: "x", value: 30 }, { id: "y", value: 60 }]} {...marks.xy_field} />
      <Cell label="Echo" defaultOn defaultAmount={0.4} {...marks.cell} />
      <Envelope label="Amp" {...marks.envelope} />
      <RangeSlider label="Band" defaultLow={20} defaultHigh={70} {...marks.range_slider} />
      <MixerStrip label="Drums" length={110} onLevel={tell("level")} onPan={tell("pan")} onMute={tell("mute")} {...marks.mixer_strip} />
      <Transport defaultTempo={100} onTempo={tell("tempo")} defaultLoopFrom={0} defaultLoopTo={3840} onLoopEnds={tell("loop")} {...marks.transport} />
      <TimePicker label="Time" defaultHour={7} {...marks.time_picker} />
      <Weekdays label="Days" {...marks.weekdays} />
      <Channels label="Lamp" defaultValue="#3D9BFF" {...marks.channels} />
      <ColorPicker label="Ring" size={240} defaultHue={200} defaultSaturation={80} defaultAlpha={50} {...marks.ring} />
      <ColorPicker label="Square" layout="square" size={240} defaultHue={200} defaultSaturation={80} defaultAlpha={50} {...marks.square} />
    </Page>
  );
}

export const pages: Record<string, () => ReactNode> = {
  scene: () => <Scene />,
  taken: () => <Taken />,
  marked: () => <Marked />,
  /** Names that have room and names that haven't, at three sizes, with one value to change and with several. */
  names: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {[420, 280, 150].flatMap((size) => ["Sofa", "Living room", "Donaudampfschifffahrtsgesellschaft"].flatMap((label) => [-1, 80].map((saturation) => <ColorPicker key={`${size} ${label} ${saturation}`} label={label} size={size} defaultHue={30} defaultSaturation={saturation} />)))}
      <ColorPicker label="Empty" size={280} emptyMiddle />
    </div>
  ),
  "edge button": () => <Button label="Go" width="fill" />,
  going: () => <Going />,
  late: () => <Late />,
  told: () => <Told />,
  locked: () => <Locked />,
  /** Nothing around them that would hide what is drawn beyond their own edges. */
  rings: () => (
    <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
      {[60, 120, 240].map((size) => <ColorPicker key={size} label="Lamp" size={size} defaultHue={size} defaultSaturation={60} defaultAlpha={100} />)}
    </div>
  ),
  /** As wide as the page, with the wheels in the middle, at the end, and where they are by themselves. */
  times: () => (
    <Page title="Times">
      <style>{".times > .arx-time { width: 100% }"}</style>
      {["center", "flex-end", "flex-start"].map((where) => (
        <div key={where} className="times" style={{ width: "100%" }}>
          <style>{`.${where} > .arx-time { justify-content: ${where} }`}</style>
          <div className={`times ${where}`}><TimePicker label={where} defaultHour={7} twelve /></div>
        </div>
      ))}
    </Page>
  ),
  touched: () => (
    <Page title="Phone">
      <Slider label="Light" defaultValue={40} onChange={tell("light")} />
      <Toggle label="Fan" onChange={tell("fan")} />
      <TimePicker label="Wake up" onChange={tell("time")} />
      <Weekdays label="Bins" onChange={tell("days")} />
      <TextField label="Name" />
      {Array.from({ length: 8 }, (_, i) => <Text key={i} text={`Line ${i + 1} makes the page longer than the screen, so that a finger can scroll it.`} />)}
    </Page>
  ),
  caught: () => <Caught />,
  /** With a flat line, so that a hole and a break are all that there can be in it. */
  lines: () => (
    <div style={{ display: "grid", gap: 4, width: 330 }}>
      <Sparkline values={[5, 5, 5, null, 5, null, null, 5, 5, 5, 5]} marked={0} width={320} height={60} />
      {[0, 1, 2, 3].map((at) => (
        <LineChart key={at} point={0} min={0} max={10} height={60} series={[0, 1, 2, 3].map((i) => (i === at ? { label: "x", values: [5, 5, 5], tone: "primary" } : { label: "x" }))} />
      ))}
    </div>
  ),
  unknown: () => (
    <Page title="Boiler">
      <Fader label="Heat" defaultValue={null} pickup={20} onChange={tell("heat")} onControl={tell("control")} />
      <Slider label="Level" defaultValue={null} onChange={tell("level")} />
      <Toggle label="Pump" defaultOn={null} onChange={tell("pump")} />
      <Toggle label="Fan" onChange={tell("fan")} />
    </Page>
  ),
  room: () => (
    <Page title="Rooms">
      <Reading label="Room" value={21.5} step={0.5} unit="°C" past={[19, 20, null, 21, 21.5]} />
      <Reading label="The door of the boathouse by the pier, and its lock" text="Open" past={[1, 2, 3]} />
      <Button label="Next" />
    </Page>
  ),
  keyboard: () => <Keyboard />,
  sliders: () => (
    <Page title="Levels">
      <Slider label="Level" defaultValue={40} onChange={tell("level")} />
      <RangeSlider label="Comfort" defaultLow={19} defaultHigh={23} min={10} max={30} onChange={tell("comfort")} />
      {Array.from({ length: 12 }, (_, i) => (
        <Text key={i} text={`Line ${i + 1} makes the page longer than the screen, so that a finger can scroll it.`} />
      ))}
      <Button label="The end" onPress={tell("end")} />
    </Page>
  ),
  rooms: () => <List title="Rooms" items={rooms} onPick={tell("room")} />,
  wheel: () => (
    <Page centered>
      <Wheel label="Brew" items={["Filter", "Espresso", "Lungo", "Ristretto", "Cold", "Iced"]} defaultChosen={1} onChange={tell("brew")} />
    </Page>
  ),
  confirm: () => (
    <Page centered>
      <HoldToConfirm label="Delete the log" ms={600} onConfirm={tell("held")} />
      <SlideToConfirm label="Power off" onConfirm={tell("slid")} />
    </Page>
  ),
  order: () => (
    <Page title="Sources">
      <ReorderList label="Sources" defaultItems={["Radio", "Phone", "Turntable", "Television"].map((label) => ({ label }))} onChange={tell("order")} />
      {Array.from({ length: 10 }, (_, i) => (
        <Text key={i} text={`Line ${i + 1} makes the page longer than the screen.`} />
      ))}
    </Page>
  ),
  pad: () => (
    <Page centered>
      <Pad label="Camera" defaultX={50} defaultY={50} onChange={tell("pad")} />
    </Page>
  ),
  drawer: () => <House />,
  vanishing: () => <Vanishing />,
  dials: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      {[80, 100, 120, 140, 160, 180, 200, 220, 240].flatMap((size) => [48, 448, 8848, 18848].map((value) => <Dial key={`${size} ${value}`} label={`${size} ${value}`} showsLabel={false} endless size={size} min={20} max={20000} scale="log" unit="Hz" defaultValue={value} />))}
    </div>
  ),
  panel: () => (
    <Page title="Panel">
      <StepSequencer label="Pattern" id="pattern" rows={["Bb3", "WWW", "C1"].map((label) => ({ id: label, label }))} steps={8} size={24} onChange={tell("step")} />
      <CellGrid label="Matrix" id="matrix" rows={[{ label: "A" }]} columns={[{ label: "X" }, { label: "Y" }]} size={60} gap={{ column: 21, row: 9 }} onChange={tell("on")} onAmount={tell("amount")} />
      <Fader label="Level" tone="neutral" defaultValue={50} />
    </Page>
  ),
  hebrew: () => (
    <Page centered>
      <Button label="למחוק?" />
      <Dialog title="למחוק?" text="למחוק את הקובץ?" buttons={[{ label: "לא" }, { label: "כן" }]} />
    </Page>
  ),
  pin: () => (
    <Page centered>
      <PinPad label="Front door" onDone={(code) => tell("pin")(code.length)} />
    </Page>
  ),
  remote: () => <Remote />,
  // Each by itself on the stage, without a page around it, and as wide as that
  "edge field": () => <XyField label="Timbre" canChoose={false} width="fill" defaultTargets={[{ label: "Cutoff", value: 50 }, { label: "Drive", value: 50 }]} onChange={tell("edge")} />,
  "edge pad": () => <Pad label="Head" width="fill" size={2000} defaultX={0} onChange={tell("edge")} />,
  "edge band": () => <RangeSlider label="Band" width="fill" defaultLow={0} defaultHigh={100} onChange={tell("edge")} />,
  "edge envelope": () => <Envelope label="Amp" width="fill" steps={40} defaultStages={[{ id: "attack", time: 1, level: 1, fixed: true }, { id: "release", time: 10000, level: 0, fixed: true }]} onChange={tell("edge")} />,
  "edge strip": () => <MixerStrip label="Drums" onLevel={tell("edge")} onPan={tell("edge")} onMute={() => {}} onSolo={() => {}} onArm={() => {}} />,
  "edge slider": () => <Slider label="Level" width="fill" defaultValue={50} onChange={tell("edge")} />,
  faders: () => (
    <Page title="Levels">
      <Fader label="Level" defaultValue={50} onChange={tell("level")} />
      <Fader label="Bend" min={-100} sprung onChange={tell("bend")} />
      {Array.from({ length: 12 }, (_, i) => (
        <Text key={i} text={`Line ${i + 1} makes the page longer than the screen.`} />
      ))}
    </Page>
  ),
  piano: () => (
    <Page title="Keys">
      <Keys from={60} to={71} computerKeys onNote={tell("note")} />
      <Button label="Next" onPress={tell("next")} />
    </Page>
  ),
  envelope: () => (
    <Page title="Envelope">
      <Envelope
        label="Filter"
        steps={40}
        defaultStages={[{ id: "attack", time: 1, level: 1, fixed: true }, { id: "decay", time: 1 }, { id: "sustain", level: 0.5 }]}
        onChange={tell("envelope")}
      />
    </Page>
  ),
  keybed: () => (
    <Page title="Keybed">
      <MpeKeys from={60} to={71} leastOctave={0} mostOctave={0} onStart={tell("start")} onMove={tell("move")} onEnd={tell("end")} />
      <Button label="Next" onPress={tell("next")} />
    </Page>
  ),
  surface: () => (
    <Page title="Surface">
      <XyzSurface columns={2} rows={2} onStart={tell("start")} onMove={tell("move")} onEnd={tell("end")} />
      <XyzSurface id="sends" mode="faders" defaultFaders={[{ label: "Hall" }, { label: "Echo" }]} onFader={tell("fader")} />
      {Array.from({ length: 12 }, (_, i) => (
        <Text key={i} text={`Line ${i + 1} makes the page longer than the screen.`} />
      ))}
    </Page>
  ),
  roll: () => (
    <Page title="Roll">
      <PianoRoll
        label="Lead"
        from={60}
        to={65}
        length={4}
        snap={0.5}
        velocities
        tools
        defaultNotes={[{ id: "a", note: 60, at: 0, length: 1 }, { id: "b", note: 62, at: 1, length: 1 }]}
        onChange={(notes) => tell("change")(notes.length)}
        onEdit={tell("edit")}
        onSelect={tell("selected")}
      />
    </Page>
  ),
  field: () => (
    <Page title="Field">
      <XyField label="Timbre" defaultTargets={[{ label: "Cutoff", value: 50 }, { label: "Drive", value: 50 }, { label: "Pan" }]} onChange={tell("xy")} onChoose={tell("axes")} />
    </Page>
  ),
  /** Fields that say when a person is done, and one for any text, which doesn't by being left. */
  done: () => (
    <Page title="Done">
      <Ipv4Field label="Gateway" defaultValue="192.168.1.5" onChange={tell("change")} onDone={tell("done")} />
      <HostField label="Host" defaultValue="nas" onDone={tell("host")} />
      <TextField label="Text" onDone={tell("text")} />
      <DatePicker label="Day" defaultValue="2026-12-28" first="2026-01-01" last="2026-12-31" onDone={tell("day")} />
      <Button label="Next" onPress={tell("next")} />
    </Page>
  ),
  /** Three wheels, which have less beside their digits where the screen is narrow. */
  seconds: () => (
    <Page title="Seconds">
      <TimePicker label="Start" defaultHour={6} defaultMinute={45} defaultSecond={30} onChange={tell("change")} onTime={tell("time")} />
      <TimePicker label="End" twelve defaultHour={22} defaultMinute={58} defaultSecond={59} onTime={tell("end")} />
    </Page>
  ),
  /** Parts by the app's names, with one that it writes itself beside the envelope. */
  named: () => (
    <Page title="Klang">
      <Envelope label="Amp" partNames={[{ part: "attack", name: "Anschlag" }, { part: "decay", name: "Abfall" }, { part: "sustain" }, { part: "release", name: "Ausklang" }]} />
      <MixerStrip label="Drums" onMute={tell("mute")} onSolo={tell("solo")} partNames={[{ part: "mute", name: "Stumm", letter: "M" }, { part: "solo", name: "Solo" }]} />
      <Weekdays label="Tage" partNames={[{ part: "monday", name: "Montag" }, { part: "wednesday", name: "Mittwoch", letter: "Mi" }]} />
    </Page>
  ),
  fitting: () => <Fitting />,
  prompts: () => (
    <Page>
      <TextField label="Room" placeholder="Where is it?" />
      <TextField placeholder="Where is it?" />
      <TextField defaultValue="Attic" placeholder="Where is it?" />
      <SecretField label="Password" placeholder="At least 8" />
      <SecretField defaultValue="horse" placeholder="At least 8" />
      <SearchField label="Songs" placeholder="Title or artist" />
      <SearchField placeholder="Title or artist" />
      <HostField />
    </Page>
  ),
  small: () => <Small />,
  ...Object.fromEntries(Object.entries(lengths).map(([name, page]) => [`full ${name}`, page])),
  ...nones,
  ...pickers,
  /** Three that nobody may know, and one that everybody can see. */
  table: () => (
    <Page title="Table">
      <CardPile label="Stock" count={23} top="QS" onPress={tell("draw")} />
      <PlayingCard label="Trump" card="KD" faceUp={false} onPress={tell("trump")} />
      <CardHand label="Hand" cards={[{ card: "7H" }, { card: "JC", faceUp: false }]} onPlay={tell("play")} />
    </Page>
  ),
  pads: () => (
    <Page title="Pads">
      <Cell label="Kick" onChange={tell("on")} onAmount={tell("amount")} onHold={tell("held")} />
      <CellGrid label="Matrix" rows={[{ label: "A" }, { label: "B" }]} columns={[{ label: "X" }, { label: "Y" }]} onChange={tell("on")} onAmount={tell("amount")} onHold={tell("held")} />
    </Page>
  ),
  fields: () => (
    <Page title="Fields">
      <TextField label="Text" onChange={tell("text")} onDone={tell("text done")} />
      <SecretField label="Secret" onChange={tell("secret")} />
      <SearchField onChange={tell("search")} />
      <HostField label="Host" onChange={tell("host")} />
      <Ipv4Field label="IPv4" onChange={tell("ipv4")} />
      <Ipv6Field label="IPv6" onChange={tell("ipv6")} />
      <CidrField label="Network" onChange={tell("network")} />
      <PortField label="Port" onChange={tell("port")} />
      <MacField label="MAC" onChange={tell("mac")} />
      <ColorField label="Color" onChange={tell("color")} />
      <CodeField label="Code" digits={4} onChange={tell("code")} />
      <HexField label="Hex" onChange={tell("hex")} />
      <DateField label="Date" onChange={tell("date")} />
      <TagField label="Tags" onChange={tell("tags")} />
    </Page>
  ),
};
