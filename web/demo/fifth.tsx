// What came with the catalogue's fifth round: what sensors say, one by one and as whole pages, and what else is new
import { type ReactNode, useState } from "react";
import {
  AirQuality, Altimeter, Attitude, Axes, Barometer, Battery, BottomBar, Button, Clock, Compass, DatePicker, Distance, Donut, Drawer, Hygrometer, InARow, Level, LightLevel, Page, Pad, Pager, Position, PowerMeter, Presence, Pulse, ReorderList,
  type Sample, Scale, type Share, StatusDot, Tank, Thermometer, UsageBar, useStage, Weekdays, Wind,
} from "../src/index.ts";
import { Few } from "./few.tsx";
import type { Specimen } from "./specimens.tsx";

const nothing = () => {};
/** A size is in pixels, so a tiny screen has its own. */
const useFace = (size: number) => (useStage().metrics.tiny ? 0 : size);

const falling: Sample[] = [0, 3600, 7200, 10800].map((at, i) => ({ at, value: 1015.8 + i * 0.74 }));
const freezer = [
  { from: -40, to: -15, word: "good", tone: "success" as const },
  { from: -15, to: 20, word: "Too warm", tone: "danger" as const },
];
const waste = [
  { from: 0, to: 80, tone: "primary" as const },
  { from: 80, to: 101, word: "Empty it soon", tone: "danger" as const },
];
const week: Share[] = [
  { label: "Sun", value: 42 },
  { label: "Wind", value: 27 },
  { label: "Bought", value: 11 },
];
const disk: Share[] = [
  { label: "Photos", value: 118 },
  { label: "Music", value: 64 },
  { label: "Apps", value: 41 },
  { label: "System", value: 22 },
];
const many: Share[] = ["A", "B", "C", "D", "E", "F", "G"].map((label, i) => ({ label, value: 10 + i }));
const sources = [
  { label: "Radio", icon: "music" as const },
  { label: "Phone", icon: "speaker" as const },
  { label: "Turntable", icon: "star" as const },
  { label: "Television" },
];
const rooms = [
  { label: "Kitchen", icon: "flame" as const },
  { label: "Living room", icon: "home" as const },
  { label: "Garden", icon: "sun" as const },
  { label: "Cellar", icon: "lock" as const },
  { label: "Attic" },
  { label: "Garage" },
];

/** The app turns it, as a sensor would. Nothing here moves by itself. */
function Turning(): ReactNode {
  const [heading, setHeading] = useState(350);
  const size = useFace(220);
  const [there, setThere] = useState(true);
  return (
    <>
      <Compass label="Course" heading={there ? heading : null} target={300} size={size} onCalibrate={nothing} />
      <InARow>
        <Button label="-40" size="small" variant="soft" tone="neutral" onPress={() => setHeading((heading + 320) % 360)} />
        <Button label="+40" size="small" variant="soft" tone="neutral" onPress={() => setHeading((heading + 40) % 360)} />
        <Button label={there ? "Gone" : "There"} size="small" variant="soft" tone="neutral" onPress={() => setThere(!there)} />
      </InARow>
    </>
  );
}
/** What was taken away is for the app to remember. */
function Weighing(): ReactNode {
  const [tare, setTare] = useState(215);
  return <Scale label="Flour" weight={697 - tare} tare={tare} capacity={5000} onTare={() => setTare(697)} />;
}
function Height(): ReactNode {
  const [reference, setReference] = useState(1021);
  return <Altimeter label="Height" pressure={954.6} reference={reference} onReference={setReference} />;
}
function Lying(): ReactNode {
  const [zero, setZero] = useState([0, 0]);
  const size = useFace(200);
  return <Level label="Table" x={2.26 - (zero[0] ?? 0)} y={-1.4 - (zero[1] ?? 0)} twoAxes size={size} onZero={() => setZero([2.26, -1.4])} />;
}
function Horizons(): ReactNode {
  return (
    <>
      <Attitude label="Boat" pitch={8} roll={14} size={useFace(200)} />
      <Attitude size={useFace(90)} />
    </>
  );
}
function Clocks(): ReactNode {
  return (
    <>
      <Clock label="Home" time="10:09:36" size={useFace(200)} />
      <Clock label="New York" time="4:09" digits twelve />
    </>
  );
}
function House(): ReactNode {
  const [at, setAt] = useState(1);
  const [open, setOpen] = useState(true);
  return (
    <Page centered>
      <Button label={rooms[at]?.label ?? "House"} icon="menu" variant="soft" tone="neutral" onPress={() => setOpen(true)} />
      {open && <Drawer title="House" choices={rooms} chosen={at} onChange={setAt} onClosed={() => setOpen(false)} />}
    </Page>
  );
}

export const fifth: Specimen[] = [
  { name: "level", view: () => <><Lying /><Level label="Shelf" x={-0.4} /></> },
  { name: "attitude", view: () => <Horizons /> },
  { name: "compass", view: () => <Turning /> },
  { name: "axes", view: () => <Few round={1}><Axes label="Movement" x={-3.2} y={1.1} z={9.4} age={2} onZero={nothing} /><Axes label="Field" kind="magnetism" x={22} z={-41} /></Few> },
  { name: "thermometer", view: () => <Few round={2}><Thermometer label="Outside" value={21.4} feels={19.8} /><Thermometer label="Freezer" value={-11} zones={freezer} age={70} /><Thermometer label="Attic" /></Few> },
  { name: "hygrometer", view: () => <Few round={2}><Hygrometer label="Bathroom" value={72} temperature={21} /><Hygrometer label="Study" value={44} /><Hygrometer label="Attic" /></Few> },
  { name: "barometer", view: () => <Barometer label="Pressure" value={1018} samples={falling} /> },
  { name: "altimeter", view: () => <><Height /><Altimeter label="Peak" pressure={612} unit="ft" referenceUnit="inhg" /></> },
  { name: "air_quality", view: () => <Few round={2}><AirQuality value={1240} /><AirQuality kind="voc" value={82} /><AirQuality kind="particles" value={88} onCalibrate={nothing} /></Few> },
  { name: "light_level", view: () => <Few round={2}><LightLevel label="Desk" value={420} /><LightLevel kind="uv" value={7} /><LightLevel label="Attic" /></Few> },
  { name: "wind", view: () => <Wind label="Pier" speed={9.2} from={240} gust={14.1} /> },
  { name: "battery", view: () => <Few round={2}><Battery label="Boat" level={76} left={15300} /><Battery label="Phone" level={34} charging left={3900} /><Battery label="Lock" level={8} /></Few> },
  { name: "power_meter", view: () => <Few round={1}><PowerMeter label="Sun" voltage={13.42} current={4.1} power={55} /><PowerMeter label="Workshop" voltage={229.8} power={1260} energy={8420} block onReset={nothing} /></Few> },
  {
    name: "position",
    view: () => (
      <Few round={1}>
        <Position label="Aurora" fix="three" satellites={9} latitude={54.31872} longitude={-10.14033} form="minutes" speed={3.1} speedUnit="kn" course={285} />
        <Position label="Dinghy" fix="none" satellites={2} />
      </Few>
    ),
  },
  { name: "distance", view: () => <Few round={2}><Distance label="Wall" value={2.36} nearAt={0.8} /><Distance label="Bumper" value={0.42} nearAt={0.8} unit="cm" /><Distance label="Water" value={6} /></Few> },
  { name: "presence", view: () => <><Presence label="Office" there since="14:05" /><Presence label="Hall" there={false} /><Presence label="Attic" /></> },
  { name: "tank", view: () => <><Tank label="Water" level={63} capacity={120} marks={[{ at: 25, label: "low" }, { at: 90, label: "full" }]} /><Tank label="Waste" level={91} zones={waste} height={120} /></> },
  { name: "scale", view: () => <><Weighing /><Scale label="Bag" weight={24600} capacity={20000} unit="kg" /></> },
  { name: "pulse", view: () => <><Pulse label="Pulse" rate={64} oxygen={98} /><Pulse label="Without a finger" worn={false} /></> },
  { name: "clock", view: () => <Clocks /> },
  { name: "weekdays", view: () => <><Weekdays label="Alarm" defaultDays={["monday", "tuesday", "wednesday", "friday"]} /><Weekdays id="sundays" aria-label="Rest" defaultDays={["sunday"]} firstWeekday={0} /></> },
  { name: "date_picker", view: () => <DatePicker label="Departure" defaultValue="2026-12-28" allowEmpty today="2026-12-28" /> },
  { name: "pad", view: () => <Pad label="Camera" defaultX={35} defaultY={20} unit="°" /> },
  { name: "donut", view: () => <><Donut label="This week" shares={week} unit="kWh" /><Donut shares={many} legend={false} size={110} /></> },
  { name: "usage_bar", view: () => <><UsageBar label="Disk" shares={disk} total={512} unit="GB" /><UsageBar shares={many} legend={false} /></> },
  { name: "status_dot", view: () => <><StatusDot text="Connected" /><StatusDot text="Low on ink" tone="warning" /><StatusDot text="Asleep" tone="neutral" hollow /></> },
  { name: "reorder_list", view: () => <ReorderList label="Sources" defaultItems={sources} /> },
  { name: "pager", view: () => <><Pager label="Letters" defaultPage={1} count={9} /><Pager label="One" count={1} /></> },
  {
    name: "bottom_bar",
    view: () => (
      <BottomBar
        label="Go to"
        defaultChosen={1}
        choices={[
          { label: "Home", icon: "home" },
          { label: "Light", icon: "bulb" },
          { label: "Heat", icon: "flame" },
          { label: "More", icon: "menu" },
        ]}
      />
    ),
  },
  { name: "drawer", screen: true, view: () => <House /> },
];

/** By the name of the group in the catalogue. */
export const fifthPages: Record<string, () => ReactNode> = {
  "Motion and orientation": () => (
    <Page title="Movement">
      <Lying />
      <Attitude label="Boat" pitch={8} roll={14} size={200} />
      <Turning />
      <Compass label="North up" heading={38} fixed size={160} />
      <Axes label="Movement" x={-3.2} y={1.1} z={9.4} onZero={nothing} />
    </Page>
  ),
  "Air and weather": () => (
    <Page title="Weather">
      <Thermometer label="Outside" value={21.4} feels={19.8} age={70} />
      <Hygrometer label="Bathroom" value={72} temperature={21} />
      <Barometer label="Pressure" value={1018} samples={falling} />
      <Height />
      <AirQuality value={1240} />
      <LightLevel label="Desk" value={420} />
      <Wind label="Pier" speed={9.2} from={240} gust={14.1} />
    </Page>
  ),
  "Power and place": () => (
    <Page title="Aboard">
      <Battery label="Boat" level={76} left={15300} />
      <PowerMeter label="Sun" voltage={13.42} current={4.1} power={55} />
      <PowerMeter label="Workshop" voltage={229.8} power={1260} energy={8420} block onReset={nothing} />
      <Position label="Aurora" fix="three" satellites={9} latitude={54.31872} longitude={-10.14033} form="minutes" speed={3.1} speedUnit="kn" course={285} />
    </Page>
  ),
  "Near and far": () => (
    <Page title="Near">
      <Distance label="Bumper" value={0.42} nearAt={0.8} unit="cm" />
      <Presence label="Office" there since="14:05" />
      <Tank label="Water" level={63} capacity={120} marks={[{ at: 25, label: "low" }, { at: 90, label: "full" }]} />
      <Weighing />
    </Page>
  ),
  Body: () => (
    <Page title="Body" centered>
      <Pulse label="Pulse" rate={64} oxygen={98} />
      <Pulse label="Wrist" worn={false} withOxygen />
    </Page>
  ),
  "Choosing and moving": () => (
    <Page title="House">
      <ReorderList label="Sources" defaultItems={sources} />
      <Pad label="Camera" defaultX={35} defaultY={20} unit="°" />
      <Pager label="Letters" defaultPage={1} count={9} />
      <BottomBar label="Go to" defaultChosen={0} choices={[{ label: "Home", icon: "home" }, { label: "Light", icon: "bulb" }, { label: "Heat", icon: "flame" }]} />
    </Page>
  ),
};
