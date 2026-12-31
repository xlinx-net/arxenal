// What came with the catalogue's eleventh round: readings, words that go by, holes and several lines in a chart, and what nobody knows. The app says all of the values, and never the kit
import { type ReactNode, useState } from "react";
import { BarChart, Button, Card, Fader, LineChart, Marquee, Number, Page, Reading, Section, Slider, Sparkline, Stepper, Text, Toggle, useStage } from "../src/index.ts";
import { Few } from "./few.tsx";
import type { Specimen } from "./specimens.tsx";

const nothing = () => {};
const Readings = (): ReactNode => (
  <Few round={4}>
    <Reading label="Room" value={21.5} step={0.5} unit="°C" past={[19, 19, 19.5, 20, null, null, 20.5, 20.5, 21, 21, 21.5]} />
    <Reading label="Hall" value={21.1} step={0.1} unit="°C" past={[21, 21.1, 21, 21, 21.1, 21, 21.1]} leastStep={0.1} />
    <Reading label="Cellar" unit="%" past={[60, 62, null, 61, null]} />
    <Reading label="Water in the old tank" value={482} unit="l" past={[510, 508, 500, 497, 490, 482]} tone="success" />
    <Reading label="Door" text="Open" />
  </Few>
);

const storm = "The harbour office says that there will be a storm in the evening, so take the boats in";
/** What moves for more than five seconds beside other things to read needs a way to stop it. */
function Words(): ReactNode {
  const [moves, setMoves] = useState(true);
  const { tiny } = useStage().metrics;
  return (
    <>
      <Marquee text={storm} moves={moves} />
      {!tiny && <Marquee text="Night boat" title align="center" />}
      {!tiny && <Button label={moves ? "Stop the words" : "Let them go by"} size="small" variant="soft" tone="neutral" onPress={() => setMoves(!moves)} />}
    </>
  );
}

const hours = ["6:00", "", "", "9:00", "", "", "12:00", "", ""];
export const Holes = (): ReactNode => (
  <LineChart label="Cellar" unit="°" points={[11, 11.5, null, 12, null, 13, 14, 13.5, null].map((value, i) => ({ label: hours[i] ?? "", value }))} step={0.5} filled onChange={nothing} />
);
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => ({ label }));
export const Several = ({ own = false }: { own?: boolean }): ReactNode => (
  <LineChart
    label="Heat"
    unit="°"
    points={days}
    point={3}
    series={[
      { label: "Inside", values: [20, 20.5, 21, 21, 21.5, 21, 20.5], step: 0.5 },
      { label: "Outside", values: [8, 11, null, 14, 12, 9, 7] },
      { label: "Attic", values: [15, 17, 19, 22, null, 17, null] },
      ...(own ? [{ label: "Damp", values: [61, 60, 64, 66, 65, 62, 60], unit: "%" }] : []),
    ]}
    ownScales={own}
  />
);
/** What a machine hasn't said yet. Who says where to sets it, and a step more or the other way means nothing. */
const Unknown = (): ReactNode => (
  <>
    <Slider label="Heat" defaultValue={null} min={5} max={30} step={0.5} unit="°" resetTo={20} mustReach />
    <Number label="Cups" defaultValue={null} />
    <Stepper label="Way" defaultValue={null} units={[{ label: "km" }, { label: "mi", factor: 1.609344 }]} />
    <Toggle label="Pump" defaultOn={null} resetTo={false} width="fill" />
    <Slider aria-label="Light" defaultValue={null} icon="sun" />
  </>
);
/** What is in a card that can't be used can't be either, and a reading is as true as before. */
function Locked(): ReactNode {
  const [locked, setLocked] = useState(true);
  return (
    <>
      <Card title="Cellar" disabled={locked} whyDisabled="Locked">
        <Toggle label="Lamp" defaultOn width="fill" />
        <Slider label="Pump" defaultValue={40} unit="%" />
        <Reading label="Water" value={3} unit="cm" />
      </Card>
      <Button label={locked ? "Unlock the cellar" : "Lock the cellar"} variant="soft" tone="neutral" onPress={() => setLocked(!locked)} />
    </>
  );
}

export const eleventh: Specimen[] = [
  { name: "reading", view: () => <Readings /> },
  { name: "marquee", view: () => <Words /> },
];
export const eleventhPages: Record<string, () => ReactNode> = {
  Readings: () => (
    <Page title="Boathouse">
      <Words />
      <Readings />
      <Section label="With holes" />
      <Holes />
      <Sparkline label="Wind" values={[3, 4, null, 5, null, null, 4, 6, 5]} />
      <Sparkline label="Rain" bars values={[0, 2, null, 5, 1]} />
      <BarChart label="Snow" points={[{ label: "Mon", value: 2 }, { label: "Tue", value: null }, { label: "Wed", value: 4 }]} />
      <Section label="Several lines" />
      <Several />
      <Several own />
    </Page>
  ),
  "What nobody knows": () => (
    <Page title="Boiler">
      <Unknown />
      <Fader label="Oven" defaultValue={180} max={250} unit="°" pickup={90} takesHold="jump" mustReach />
      <Text text="The oven has to be reached first, whatever the fader in the hand is set to." muted />
      <Locked />
    </Page>
  ),
};
