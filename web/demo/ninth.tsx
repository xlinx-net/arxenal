// What came with the catalogue's ninth round: notes that come down on keys, a roll that edits, a keybed and a surface for several fingers, a field for two things, and playing
// cards. The app keeps the time and the rules in here, and never the kit
import { type ReactNode, useState } from "react";
import cardTable from "../../catalogue/pages/card_table.json";
import editor from "../../catalogue/pages/editor.json";
import piece from "../../catalogue/pages/piece.json";
import surfaces from "../../catalogue/pages/surfaces.json";
import { Button, CardHand, CardPile, InARow, Keys, MpeKeys, NoteLanes, Page, PianoRoll, PlayingCard, Section, Slider, Text, useStage, XyField, type XyTarget, XyzSurface } from "../src/index.ts";
import { deck, shuffle } from "../src/decks.ts";
import type { LaneNote, MpeNote, RollEdit, RollNote, SurfaceTouch } from "../src/index.ts";
import { Drawn, type Entry } from "./seventh.tsx";
import type { Specimen } from "./specimens.tsx";

const nothing = () => {};
const tune: LaneNote[] = [
  { note: 48, at: 0.75, length: 0.75, hand: "left", state: "due" },
  { note: 55, at: 0.5, length: 0.75, hand: "right", state: "hit" },
  { note: 60, at: 1.5, length: 0.5, hand: "right" },
  { note: 63, at: 2, length: 0.5, hand: "right" },
  { note: 50, at: 2.25, length: 1, hand: "left" },
  { note: 64, at: 0.75, length: 0.5, state: "missed" },
  { note: 57, at: 3, length: 1, color: "#FFC93C" },
];
function Lesson(): ReactNode {
  const [time, setTime] = useState(0.75);
  const { tiny, round } = useStage().metrics;
  const notes = tune.map((one) => ({ ...one, state: time > 0.8 ? ("waiting" as const) : one.state }));
  return (
    <div style={{ width: "100%" }}>
      <NoteLanes label="Aurora" from={48} to={64} notes={notes} time={time} height={round ? 170 : 0} />
      <Keys from={48} to={64} leastOctave={0} mostOctave={0} held={time > 0.8 ? [] : [48, 55]} height={tiny ? 18 : 80} />
      {!tiny && !round && <Slider label="Beat" min={0} max={4} step={0.25} value={time} onChange={setTime} passing />}
    </div>
  );
}

const lead: RollNote[] = [
  { id: "a", note: 53, at: 0, length: 2, velocity: 90 },
  { id: "b", note: 56, at: 2, length: 1, velocity: 60 },
  { id: "c", note: 60, at: 3, length: 2, velocity: 118 },
  { id: "d", note: 51, at: 4, length: 2, velocity: 40 },
  { id: "e", note: 58, at: 5, length: 1, velocity: 70 },
  { id: "f", note: 63, at: 6, length: 2, velocity: 100 },
];
/** An app that can undo: it puts back what was before, by the ids. */
function Editing(): ReactNode {
  const [notes, setNotes] = useState(lead);
  const [edits, setEdits] = useState<readonly RollEdit[]>([]);
  const undo = () => {
    const last = edits.at(-1);
    if (last) {
      setNotes((now) => [...now.filter((one) => !last.ids.includes(one.id ?? "")), ...last.before]);
      setEdits((all) => all.slice(0, -1));
    }
  };
  return (
    <>
      <PianoRoll label="Lead" from={48} to={65} notes={notes} onChange={setNotes} onEdit={(edit) => setEdits((all) => [...all, edit])} defaultSelected={["b", "c", "e"]} velocities tools playhead={3.5} loopFrom={2} loopTo={6} />
      {!useStage().metrics.tiny && <Button label={edits.length ? `Undo ${edits.length}` : "Nothing to undo"} variant="soft" disabled={!edits.length} onPress={undo} />}
    </>
  );
}

function Keybed(): ReactNode {
  const [heard, setHeard] = useState<MpeNote | null>(null);
  const { tiny } = useStage().metrics;
  const says = heard ? `${heard.note}, channel ${heard.channel}, bend ${heard.bend.toFixed(2)}, slide ${heard.slide.toFixed(2)}, pressure ${heard.pressure === null ? "not known" : heard.pressure.toFixed(2)}` : "Play it with several fingers";
  return (
    <>
      <MpeKeys label="Keybed" held={[52, 69]} highlight={[0, 2, 4, 5, 7, 9, 11]} onStart={setHeard} onMove={setHeard} onEnd={setHeard} />
      {!tiny && <Text text={says} />}
    </>
  );
}

const timbre: XyTarget[] = [
  { label: "Cutoff", value: 1200, min: 20, max: 20000, unit: "Hz", scale: "log", marks: [{ value: 100, word: "100" }, { value: 1000, word: "1k" }, { value: 10000, word: "10k" }], resetTo: 1000 },
  { label: "Resonance", value: 30 },
  { label: "Pan", value: 28, min: -50, max: 50, marks: [{ value: 0, word: "Middle" }] },
];
const Fields = (): ReactNode => (
  <>
    <XyField label="Timbre" defaultTargets={timbre} defaultY="pan" />
    {!useStage().metrics.tiny && <XyField label="Bend" defaultTargets={[{ label: "Pitch", min: -100, unit: "ct" }, { label: "Wheel" }]} canChoose={false} sprung size={150} tone="success" />}
  </>
);

const PADS = Array.from({ length: 16 }, (_, i) => ({ note: 36 + (3 - Math.floor(i / 4)) * 4 + (i % 4), lit: i === 1 || i === 11, ...(i === 11 ? { color: "#FFC93C" } : {}) }));
function Surface(): ReactNode {
  const [touch, setTouch] = useState<SurfaceTouch | null>(null);
  const { tiny, round } = useStage().metrics;
  return (
    <>
      <XyzSurface label="Pads" modes={["pads", "faders", "drums", "free"]} pads={PADS} height={round ? 220 : 0} middleC="c3" onStart={setTouch} onMove={setTouch} onEnd={setTouch} />
      {!tiny && <Text text={touch ? `${touch.on || "beside all"}: ${touch.x.toFixed(2)}, ${touch.y.toFixed(2)}, pressure ${touch.pressure === null ? "not known" : touch.pressure.toFixed(2)}` : "Touch it"} />}
    </>
  );
}
const Kits = (): ReactNode => (
  <>
    <XyzSurface label="Sends" mode="faders" defaultFaders={[{ label: "Hall", value: 0.7 }, { label: "Echo", value: 0.35 }, { label: "Chorus", value: 0.9, color: "#FFC93C" }, { label: "Drive" }]} height={200} />
    <XyzSurface label="Kit" mode="drums" pads={[{ id: "snare", lit: true }]} height={240} />
    <XyzSurface label="Free" mode="free" height={120} />
  </>
);

const Some = (): ReactNode => (
  <InARow>
    <PlayingCard card="QH" />
    <PlayingCard card="9S" />
    <PlayingCard card="6D" faceUp={false} />
  </InARow>
);
const All = (): ReactNode => (
  <InARow gap={8}>
    {["AS", "2H", "3D", "4C", "5S", "6H", "7D", "8C", "9S", "10H", "JD", "QC", "KS", "JH", "QS", "KD", "JOKER", "JOKER-RED", ""].map((card) => (
      <PlayingCard key={card} card={card} />
    ))}
  </InARow>
);

const DECK = shuffle(deck(), 7);
/** Draw one, play one: the rules are this app's. */
function Table(): ReactNode {
  const [stock, setStock] = useState<readonly string[]>(DECK.slice(5));
  const [hand, setHand] = useState(DECK.slice(0, 5).map((card, i) => ({ id: `own-${i}`, card })));
  const [waste, setWaste] = useState<readonly string[]>([]);
  const draw = () => {
    const [card] = stock;
    if (card !== undefined && hand.length < 9) {
      setStock(stock.slice(1));
      setHand([...hand, { id: `own-${52 - stock.length}`, card }]);
    }
  };
  const play = (id: string) => {
    setWaste([hand.find((one) => one.id === id)?.card ?? "", ...waste]);
    setHand(hand.filter((one) => one.id !== id));
  };
  return (
    <>
      <InARow gap={16}>
        <CardPile label="Stock" count={stock.length} top={stock[0]} size={80} onPress={draw} />
        <CardPile label="Waste" count={waste.length} top={waste[0]} faceUp size={80} />
        <CardPile label="Hearts" size={80} />
      </InARow>
      <CardHand label="Hand" cards={hand} size={90} onPlay={play} />
    </>
  );
}

export const ninth: Specimen[] = [
  { name: "note_lanes", view: () => <Lesson /> },
  { name: "mpe_keys", view: () => <Keybed /> },
  { name: "xy_field", view: () => <Fields /> },
  { name: "xyz_surface", view: () => <Surface /> },
  { name: "playing_card", view: () => <Some /> },
  { name: "card_hand", view: () => <CardHand label="Hand" cards={[{ card: "3S" }, { card: "7H" }, { card: "8H" }, { card: "JD" }, { card: "KC" }, { card: "AS" }, { card: "5C", faceUp: false }]} onPlay={nothing} /> },
  { name: "card_pile", view: () => <InARow><CardPile label="Stock" count={23} top="2C" onPress={nothing} /><CardPile label="Waste" count={4} top="KH" faceUp /></InARow> },
];

const from = (page: { options: unknown }) => (): ReactNode => (page.options as Entry[]).map((entry, i) => <Drawn key={i} entry={entry} />);
/** One page for each of the groups. By the name of the group in the catalogue. */
export const ninthPages: Record<string, () => ReactNode> = {
  Surfaces: () => (
    <Page title="Surfaces">
      <Keybed />
      <Fields />
      <Surface />
      <Kits />
    </Page>
  ),
  Cards: () => (
    <Page title="Cards">
      <Table />
      <CardHand label="Throw away" cards={[{ card: "2S" }, { card: "9H" }, { card: "QD" }, { card: "4C" }, { card: "10S" }]} fan={false} picks most={3} defaultPicked={["card-2"]} onPick={nothing} />
      <Section label="All kinds" />
      <All />
    </Page>
  ),
};
export const wholeNinth: Record<string, () => ReactNode> = {
  "A roll that edits": () => (
    <Page title="Editor">
      <Editing />
    </Page>
  ),
  "The catalogue's piece": from(piece),
  "The catalogue's card table": from(cardTable),
  "The catalogue's surfaces": from(surfaces),
  "The catalogue's editor": from(editor),
};
