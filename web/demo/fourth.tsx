// What came with the catalogue's fourth round, one by one and as whole pages
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  BadgeRow, BarChart, Button, Clock, CodeBlock, ComboBox, Countdown, type CountdownHandle, DateField, DatePicker, DateRange, Donut, DurationField, Empty, GradientField, HoldToConfirm, InARow, KeyValues, LevelMeter, LineChart, LogView,
  type LogViewHandle, Page, PinPad, type PinPadHandle, type Point, QrCode, RangeBar, ReadFirst, SlideToConfirm, Sparkline, Stat, StatusDot, StepProgress, Stepper, Stopwatch, TimeField, type StopwatchHandle, TagField, Text, Toast, TransferList, Tree, type TreeNode, UsageBar, useStage, Weekdays,
} from "../src/index.ts";
import type { Specimen } from "./specimens.tsx";

const nothing = () => {};
const terms =
  "The boat is yours until Sunday. Bring it back with a full tank. Whoever scratches it tells the harbour master. Dogs are welcome, but not at the wheel. After dark nobody sails without lights. Leave the key in the box beside the office, also when nobody is there. Thank you, and mind the step.";

/** Says on the stage what was just confirmed. */
function useSaying(): (text: string) => () => void {
  const stage = useStage();
  return (text) => () => void stage.show((done) => <Toast text={text} tone="success" ms={1500} onClosed={done} />);
}
function Undone(): ReactNode {
  const say = useSaying();
  return (
    <>
      <ReadFirst title="Before you sail" text={terms} button="I agree" onConfirm={say("Agreed")} />
      <SlideToConfirm label="Cast off" icon="arrow_right" tone="primary" onConfirm={say("Cast off")} />
      <HoldToConfirm label="Delete the log" icon="trash" onConfirm={say("Deleted")} />
      <HoldToConfirm label="Sink it" ms={4000} disabled whyDisabled="Somebody is aboard" />
    </>
  );
}
function Holding(): ReactNode {
  const say = useSaying();
  return (
    <>
      <HoldToConfirm label="Delete the log" icon="trash" onConfirm={say("Deleted")} />
      <HoldToConfirm label="Send it" tone="primary" ms={600} onConfirm={say("Sent")} />
      <HoldToConfirm label="Sink it" disabled />
    </>
  );
}
function Sliding(): ReactNode {
  const say = useSaying();
  return (
    <>
      <SlideToConfirm label="Power off" icon="power" onConfirm={say("Off")} />
      <SlideToConfirm label="Pay" tone="success" onConfirm={say("Paid")} />
      <SlideToConfirm label="Sink it" disabled />
    </>
  );
}
function Reading(): ReactNode {
  const say = useSaying();
  return (
    <>
      <ReadFirst title="Before you sail" text={terms} button="I agree" onConfirm={say("Agreed")} />
      <ReadFirst text="Mind the step." button="All right" onConfirm={say("Good")} />
    </>
  );
}

/** The app has the clock, and the buttons. */
const clock = () => performance.now();
function Tea(): ReactNode {
  const tea = useRef<CountdownHandle>(null);
  const [running, setRunning] = useState(true);
  return (
    <>
      <Countdown label="Tea" length={240000} elapsed={39500} running={running} clock={clock} ref={tea} />
      <InARow>
        <Button label={running ? "Wait" : "Go on"} size="small" onPress={() => setRunning(!running)} />
        <Button label="Anew" size="small" variant="soft" tone="neutral" onPress={() => tea.current?.reset()} />
      </InARow>
    </>
  );
}
function Lap(): ReactNode {
  const lap = useRef<StopwatchHandle>(null);
  const [running, setRunning] = useState(true);
  return (
    <>
      <Stopwatch label="Lap" tenths running={running} clock={clock} elapsed={63400} ref={lap} />
      <InARow>
        <Button label={running ? "Stop" : "Go on"} size="small" onPress={() => setRunning(!running)} />
        <Button label="Anew" size="small" variant="soft" tone="neutral" onPress={() => lap.current?.reset()} />
      </InARow>
    </>
  );
}

const week: Point[] = [3, 7.5, 12, 9, 11.5, 14, 13].map((value, i) => ({ label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i], value }));
const rain: Point[] = [4, 1, 12, 7, 9, 3].map((value, i) => ({ label: week[i]?.label, value }));
const balance: Point[] = [40, -15, -30, 22, 35].map((value, i) => ({ label: ["Jan", "Feb", "Mar", "Apr", "May"][i], value }));
const wind = [
  { to: 50, tone: "success" as const },
  { to: 80, tone: "warning" as const },
  { to: 120, tone: "danger" as const },
];

const engine = ["10:02 Oil 2.1 bar", "10:03 Running", "10:07 Oil 2.4 bar", "10:11 Water 61°", "10:15 Water 74°", "10:20 Water 80°", "10:31 Fan on"];
function Engine(): ReactNode {
  const log = useRef<LogViewHandle>(null);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (count) {
      log.current?.add(`10:${31 + count} Water ${80 + (count % 7)}°`);
    }
  }, [count]);
  return (
    <>
      <LogView label="Engine" lines={engine} ref={log} />
      <Button label="Another line" size="small" variant="soft" tone="neutral" onPress={() => setCount(count + 1)} />
    </>
  );
}
const source = "on boot:\n  light(1)\n  wait(500)\n  if button(2) is down then start_the_fan()\n  light(0)\n\non stop:\n  light(0)\n";
const boat = [
  { label: "Name", value: "Aurora" },
  { label: "Built", value: "1987" },
  { label: "Harbour", value: "Behind the old mill, second jetty on the left" },
  { label: "Length", value: "9.4 m" },
  { label: "Owner" },
];
const labels = [{ text: "New", tone: "success" as const }, { text: "Beta", variant: "soft" as const }, { text: "Paused", tone: "warning" as const, variant: "outline" as const }, { text: "Old" }, { text: "Late", tone: "danger" as const }];

const folders: TreeNode[] = [
  { label: "Music", icon: "music", detail: "128" },
  { label: "Jazz", parent: "music" },
  { label: "Dub", parent: "music" },
  { label: "Films", icon: "star", detail: "12" },
  { label: "Silent", parent: "films" },
  { label: "Notes", icon: "edit" },
];
const songs = ["Aurora", "Borealis", "Comet", "Dusk"].map((label) => ({ label }));
const countries = ["Austria", "Australia", "Belgium", "Chile", "Denmark", "Estonia", "Finland", "Greece", "Hungary", "Iceland"].map((label) => ({ label }));
const degrees = [{ label: "°C" }, { label: "°F", factor: 5 / 9, offset: -160 / 9, step: 1 }];

function Door(): ReactNode {
  const door = useRef<PinPadHandle>(null);
  const [locked, setLocked] = useState(false);
  return (
    <Page centered>
      <PinPad label="Front door" tries={3} ref={door} onDone={(code) => (code === "1234" ? door.current?.right() : door.current?.wrong())} onLocked={() => setLocked(true)} />
      {locked && (
        <Button
          label="Unlock"
          size="small"
          onPress={() => {
            door.current?.unlock();
            setLocked(false);
          }}
        />
      )}
    </Page>
  );
}
const evening = "#17181e 0%, #7a4bff 40%, #ff6f73 70%, #ffc93c 100%";

export const fourth: Specimen[] = [
  { name: "hold_to_confirm", view: () => <Holding /> },
  { name: "slide_to_confirm", view: () => <Sliding /> },
  { name: "read_first", view: () => <Reading /> },
  {
    name: "date_field",
    view: () => (
      <>
        <DateField label="Departure" defaultValue="2026-12-28" week />
        <DateField label="Booked" order="month_day_year" required today="2026-12-28" />
        <DateField label="Until" order="year_month_day" defaultValue="2027-02-01" first="2026-01-01" last="2026-12-31" />
      </>
    ),
  },
  {
    name: "date_range",
    view: () => (
      <>
        <DateRange label="Away" defaultValue="2026-12-24/2027-01-02" />
        <DateRange label="Back" defaultValue="2027-01-02/2026-12-24" />
      </>
    ),
  },
  {
    name: "duration_field",
    view: () => (
      <>
        <DurationField label="Nap" defaultValue={5400} step={300} />
        <DurationField label="Flight" defaultValue={100000} days max={86400} />
        <DurationField label="Lap" defaultValue={95} />
      </>
    ),
  },
  {
    name: "time_field",
    view: () => (
      <>
        <TimeField label="Wake" defaultValue="06:45" first="06:00" last="09:30" />
        <TimeField label="Bell" defaultValue="21:30:15" twelve />
        <TimeField label="Quiet from" allowEmpty first="18:00" />
      </>
    ),
  },
  { name: "countdown", view: () => <Tea /> },
  { name: "stopwatch", view: () => <Lap /> },
  { name: "line_chart", view: () => <LineChart label="Outside" points={week} step={0.5} unit="°" filled /> },
  {
    name: "bar_chart",
    view: () => (
      <>
        <BarChart label="Rain" points={rain} unit="mm" />
        <BarChart label="Balance" points={balance} tone="success" defaultPoint={2} height={110} />
      </>
    ),
  },
  {
    name: "level_meter",
    view: () => (
      <>
        <LevelMeter label="Wind" value={34} peak={71} max={120} unit="km/h" bands={wind} />
        <LevelMeter label="Gusts" value={93} max={120} unit="km/h" bands={wind} />
        <LevelMeter label="Load" value={1.4} peak={2.6} max={4} step={0.1} />
      </>
    ),
  },
  {
    name: "range_bar",
    view: () => (
      <>
        <RangeBar label="Humidity" value={48} low={40} high={60} unit="%" />
        <RangeBar label="Pressure" value={1034} low={1000} high={1020} min={950} max={1050} unit="hPa" />
        <RangeBar label="pH" value={5.4} low={6.5} high={7.5} max={14} step={0.1} outside="danger" />
      </>
    ),
  },
  { name: "qr_code", view: () => <QrCode label="Pair a phone" text="https://arx.invalid/pair?code=1234" /> },
  { name: "log_view", view: () => <Engine /> },
  { name: "key_values", view: () => <KeyValues title="This boat" rows={boat} /> },
  {
    name: "code_block",
    view: () => (
      <>
        <CodeBlock label="Recovery key" text="8f14 e45f ceea 167a 5a36 dedd" />
        <CodeBlock text={source} rows={5} numbers />
      </>
    ),
  },
  {
    name: "badge_row",
    view: () => (
      <>
        <BadgeRow label="Labels" badges={labels} />
        <BadgeRow label="Labels" badges={labels} most={2} align="center" />
      </>
    ),
  },
  {
    name: "step_progress",
    view: () => (
      <>
        <StepProgress aria-label="Order" steps={["Account", "Address", "Pay", "Done"]} step={1} value={0.4} />
        <StepProgress aria-label="Backup" steps={["Copy", "Check"]} value={0.8} tone="warning" />
        <StepProgress aria-label="Finished order" steps={["Account", "Address", "Pay"]} step={3} />
      </>
    ),
  },
  { name: "tree", view: () => <Tree label="Folders" nodes={folders} defaultOpen={["music"]} defaultChosen="dub" /> },
  { name: "transfer_list", view: () => <TransferList label="Playlist" items={songs} defaultChosen={["comet"]} most={3} /> },
  {
    name: "tag_field",
    view: () => (
      <>
        <TagField label="Genres" defaultTags={["Jazz", "Late night", "Dub", "Folk"]} most={6} />
        <TagField label="People" required />
      </>
    ),
  },
  {
    name: "combo_box",
    view: () => (
      <>
        <ComboBox label="Country" choices={countries} defaultChosen={2} />
        <ComboBox label="Language" choices={[]} />
      </>
    ),
  },
  {
    name: "stepper",
    view: () => (
      <>
        <Stepper label="Heat" defaultValue={20} min={5} max={30} step={0.5} units={degrees} />
        <Stepper label="Oven" defaultValue={200} max={260} step={5} units={degrees} defaultUnit="f" />
        <Stepper aria-label="Copies" defaultValue={9} min={1} max={9} />
      </>
    ),
  },
  { name: "pin_pad", screen: true, view: () => <Door /> },
  {
    name: "gradient_field",
    view: () => (
      <>
        <GradientField label="Evening" defaultValue={evening} />
        <GradientField label="Fade" alpha defaultValue="#3d9bffff, #3d9bff00" />
      </>
    ),
  },
];

/** By the name of the group in the catalogue. */
export const fourthPages: Record<string, () => ReactNode> = {
  "For what can't be undone": () => (
    <Page title="Boat">
      <Undone />
    </Page>
  ),
  "Dates and lengths of time": () => (
    <Page title="Trip">
      <DateField label="Day" defaultValue="2026-12-28" week />
      <DateField label="Booked" order="month_day_year" required today="2026-12-28" />
      <DateRange label="Away" defaultValue="2026-12-24/2027-01-02" changed now="until Sunday" />
      <DurationField label="Nap" defaultValue={5400} seconds={false} />
      <DurationField label="Flight" defaultValue={100000} days max={86400} />
      <Tea />
      <Lap />
      <Clock label="Home" time="10:09:36" size={200} />
      <Weekdays label="Alarm" defaultDays={["monday", "friday"]} />
      <DatePicker label="Departure" defaultValue="2026-12-28" />
    </Page>
  ),
  Charts: () => (
    <Page title="Weather">
      <LineChart label="Outside" points={week} step={0.5} unit="°" filled />
      <BarChart label="Rain" points={rain} unit="mm" />
      <LineChart label="Snow" points={[]} />
      <LevelMeter label="Wind" value={34} peak={71} max={120} unit="km/h" bands={wind} />
      <RangeBar label="Humidity" value={72} low={40} high={60} unit="%" />
      <Stat label="Sun" value="4.5" unit="h" change="1.2 h" trend="up" />
      <Sparkline label="Cloud" values={[80, 60, 20, 45, 50, 30]} marked={2} unit="%" height={60} />
      <Donut label="This week" unit="kWh" shares={[{ label: "Sun", value: 42 }, { label: "Wind", value: 27 }, { label: "Bought", value: 11 }]} />
      <UsageBar label="Disk" total={512} unit="GB" shares={[{ label: "Photos", value: 118 }, { label: "Music", value: 64 }, { label: "Apps", value: 41 }]} />
    </Page>
  ),
  "More to show": () => (
    <Page title="About">
      <StatusDot text="Connected" />
      <StepProgress aria-label="Order" steps={["Account", "Address", "Pay"]} step={1} value={0.4} />
      <QrCode label="Pair a phone" text="https://arx.invalid/pair?code=1234" size={200} />
      <BadgeRow label="Labels" badges={labels} most={3} align="center" />
      <KeyValues title="This boat" rows={boat} />
      <Engine />
      <CodeBlock text={source} rows={5} numbers />
      <Empty icon="music" title="No music" text="Add some and it shows up here." action="Add some" onAction={nothing} />
    </Page>
  ),
  "More to choose with": () => (
    <Page title="Library">
      <Tree label="Folders" nodes={folders} defaultOpen={["music"]} defaultChosen="dub" />
      <TransferList label="Playlist" items={songs} defaultChosen={["comet"]} most={2} />
      <TagField label="Genres" defaultTags={["Jazz", "Late night"]} most={5} />
      <ComboBox label="Country" choices={countries} defaultChosen={2} />
      <Stepper label="Heat" defaultValue={20} min={5} max={30} step={0.5} units={degrees} />
      <Text text="A code to get in has a screen of its own: pin_pad." muted />
    </Page>
  ),
};
