import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import {
  Accordion, Alert, AlphaSlider, Avatar, Badge, Breadcrumb, Button, type ButtonHandle, Calendar, Card, Carousel, CarouselPage, Channels, Checkbox, CidrField, CodeField, type CodeFieldHandle, ColorField, ColorWell, Chip, Chooser, ColorPicker,
  Dial, Dialog, Divider, Dots, Empty, Gauge, GradientField, type Handle, HexField, Hint, HostField, type HostFieldHandle, IconButton, Ipv4Field, Ipv6Field, Keyboard, InARow, Keypad, type KeypadHandle, List, type ListHandle, type ListItem, MacField, MaskField, Menu, NetworkRow, NowPlaying, Number,
  Page, Popover, PortField, PrefixField, Progress, ProgressRing, Radial, Radio, RangeSlider, Rating, Row, SearchField, SecretField, Section, Segmented, Signal, Select, Sheet, Skeleton, Slider, Sparkline, Spinner,
  Stat, Steps, Swatches, type SwatchesHandle, Table, Tabs, Text, TextField, Timeline, TimePicker, Toast, Toggle, Transport, UnseenField, useStage, Wheel,
} from "../src/index.ts";
import { eleventh, eleventhPages } from "./eleventh.tsx";
import { Few } from "./few.tsx";
import { fifth, fifthPages } from "./fifth.tsx";
import { fourth, fourthPages } from "./fourth.tsx";
import { Own } from "./own.tsx";
import { ninth, ninthPages, wholeNinth } from "./ninth.tsx";
import { remotePages } from "./remote.tsx";
import { seventh, seventhPages, wholeSynth } from "./seventh.tsx";

export interface Specimen {
  /** As in the catalogue. */
  name: string;
  /** It fills the screen, or opens over it, so there is no page around it. */
  screen?: boolean;
  view: () => ReactNode;
}

/** Opens again whenever it was closed and its button is pressed. */
function Opening({ label, open }: { label: string; open: (done: () => void) => ReactNode }): ReactNode {
  const [shown, setShown] = useState(true);
  return (
    <Page centered>
      <Button label={label} variant="soft" tone="neutral" onPress={() => setShown(true)} />
      {shown && open(() => setShown(false))}
    </Page>
  );
}

function About({ children }: { children: (about: React.RefObject<Handle | null>, done: () => void) => ReactNode }): ReactNode {
  const about = useRef<ButtonHandle>(null);
  const [shown, setShown] = useState(false);
  useLayoutEffect(() => setShown(true), []);
  return (
    <Page centered>
      <div style={{ height: 120 }} />
      <Button label="Volume" icon="speaker" ref={about} onPress={() => setShown(true)} />
      {shown && children(about, () => setShown(false))}
    </Page>
  );
}

const places: ListItem[] = [
  { label: "Living room", icon: "home", chosen: true },
  { label: "Kitchen", icon: "flame" },
  { label: "Bathroom", icon: "drop" },
  { label: "Garden", icon: "sun" },
  { label: "Forget all", icon: "trash", tone: "danger" },
];
const nothing = () => {};

/** The app has these texts elsewhere, and here only whether there is one and which. */
function Kept(): ReactNode {
  const [{ entered, mark }, setKept] = useState({ entered: true, mark: 1 });
  const [text, setText] = useState("");
  return (
    <>
      <UnseenField
        label="Search that isn't kept"
        entered={entered}
        mark={String(mark)}
        value={text}
        allowEmpty
        onChange={setText}
        onDone={(_, from, is) => {
          if (from === String(mark)) {
            setKept({ entered: is, mark: mark + 1 });
            setText("");
          }
        }}
      />
      <UnseenField label="Greeting" placeholder="For the door" required />
      <UnseenField label="On the other device" entered={null} />
    </>
  );
}

function Code(): ReactNode {
  const keys = useRef<KeypadHandle>(null);
  return <Keypad label="Enter the code" ref={keys} onDone={(code) => code !== "1234" && keys.current?.wrong()} />;
}

const networks = [
  { name: "Attic", dbm: -48, secured: true, inUse: true },
  { name: "Attic Guest", dbm: -62, secured: false },
  { name: "Neighbour 2.4", dbm: -78, secured: true },
];

/** An app that says which address it takes, and by what it gets, whether it is saved. */
function Address(): ReactNode {
  const [saved, setSaved] = useState("192.168.1.20");
  const [address, setAddress] = useState(saved);
  const [valid, setValid] = useState(true);
  return (
    <>
      <Ipv4Field
        label="Address"
        kind="host"
        prefix={24}
        value={address}
        changed={address !== saved}
        onChange={(text, fine) => {
          setAddress(text);
          setValid(fine);
        }}
      />
      <Button label="Save" size="small" disabled={!valid || address === saved} whyDisabled={valid ? "Nothing was changed" : "The address isn't one for a device"} onPress={() => setSaved(address)} />
    </>
  );
}

function Pairing(): ReactNode {
  const code = useRef<CodeFieldHandle>(null);
  return <CodeField label="Pairing code" ref={code} onDone={(text) => text !== "123456" && code.current?.wrong()} />;
}

function Searching(): ReactNode {
  const list = useRef<ListHandle>(null);
  return (
    <Page centered>
      <SearchField list={list} />
      <div style={{ height: 250, width: "100%", overflow: "hidden" }}>
        <div style={{ marginTop: -108 }}>
          <List title="" aria-label="Places" items={places} ref={list} />
        </div>
      </div>
    </Page>
  );
}

const mail = (text: string) => (text.includes("@") && text.includes(".") ? {} : { valid: false, id: "incomplete" });
const accents = [
  { color: "#ff6f73", name: "Coral" },
  { color: "#ffc93c", name: "Honey" },
  { color: "#4cc38a", name: "Mint" },
  { color: "#3d9bff", name: "Sky" },
  { color: "#9b6bff", name: "Violet" },
  { color: "#17181e80", name: "Smoke" },
];

function Picking(): ReactNode {
  const swatches = useRef<SwatchesHandle>(null);
  return (
    <>
      <Swatches label="Accent" colors={accents} defaultValue="#3d9bff" remember={4} ref={swatches} />
      <Button label="Another one" size="small" variant="soft" tone="neutral" onPress={() => swatches.current?.use(`#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0")}`)} />
    </>
  );
}

function Saying(): ReactNode {
  const stage = useStage();
  const [count, setCount] = useState(1);
  return (
    <Page centered>
      <Button label="Archive" onPress={() => setCount(count + 1)} />
      <Button label="Say more" variant="soft" tone="neutral" onPress={() => stage.show((done) => <Toast text="Saved on this device" tone="success" onClosed={done} />)} />
      <Toast key={count} text="Moved to the archive" icon="check" action="Undo" ms={1e6} />
    </Page>
  );
}

export const specimens: Specimen[] = [
  ...fourth,
  ...fifth,
  ...seventh,
  ...ninth,
  ...eleventh,
  {
    name: "page",
    screen: true,
    view: () => (
      <Page title="Lamp">
        <Toggle label="On" defaultOn width="fill" />
        <Slider label="Brightness" defaultValue={60} unit="%" />
        <Select label="Scene" choices={[{ label: "Reading" }, { label: "Movie night" }]} />
        <Button label="Save" primary />
        <Text muted text="Turning beyond the last control scrolls the page." />
      </Page>
    ),
  },
  {
    name: "button",
    view: () => (
      <>
        <InARow>
          <Button label="Save" />
          <Button label="Cancel" variant="soft" tone="neutral" />
        </InARow>
        <InARow>
          <Button label="Share" icon="share" variant="outline" />
          <Button label="Skip" variant="ghost" />
        </InARow>
        <InARow>
          <Button label="Delete" icon="trash" variant="soft" tone="danger" size="small" />
          <Button label="Off" size="small" disabled />
          <Button label="Busy" size="small" loading />
        </InARow>
        <Button label="Start the timer" icon="play" width="fill" />
      </>
    ),
  },
  {
    name: "icon_button",
    view: () => (
      <InARow>
        <IconButton icon="heart" label="Like" onPress={nothing} variant="solid" />
        <IconButton icon="settings" label="Settings" onPress={nothing} />
        <IconButton icon="bell" label="Alerts" onPress={nothing} variant="outline" />
        <IconButton icon="more" label="More" onPress={nothing} variant="ghost" />
      </InARow>
    ),
  },
  {
    name: "segmented",
    view: () => (
      <>
        <Segmented label="Period" choices={[{ label: "Day" }, { label: "Week" }, { label: "Month" }]} defaultChosen={1} />
        <Segmented label="Mode" choices={[{ id: "heat", icon: "flame" }, { id: "cool", icon: "snow" }, { id: "off", icon: "power" }]} />
      </>
    ),
  },
  {
    name: "toggle",
    view: () => (
      <>
        <Toggle label="Wi-Fi" defaultOn width="fill" />
        <Toggle label="Bluetooth" width="fill" />
        <Toggle label="Night light" defaultOn width="fill" />
      </>
    ),
  },
  {
    name: "checkbox",
    view: () => (
      <>
        <Checkbox label="Flour" defaultOn width="fill" />
        <Checkbox label="Two eggs" width="fill" />
        <Checkbox label="Sold out" defaultOn width="fill" disabled />
      </>
    ),
  },
  { name: "radio", view: () => <Radio label="Size" choices={[{ label: "Small" }, { label: "Medium" }, { label: "Large" }]} defaultChosen={1} /> },
  {
    name: "chip",
    view: () => (
      <InARow>
        <Chip label="Vegan" defaultOn />
        <Chip label="Quick" icon="clock" />
        <Chip label="Spicy" icon="flame" defaultOn />
        <Chip label="Baking" />
      </InARow>
    ),
  },
  {
    name: "slider",
    view: () => (
      <>
        <Slider label="Volume" defaultValue={40} unit="%" />
        <Slider label="Balance" defaultValue={-3} min={-10} max={10} />
        <Slider id="light" aria-label="Light" defaultValue={70} icon="sun" />
      </>
    ),
  },
  { name: "range_slider", view: () => <RangeSlider label="Comfort" defaultLow={19} defaultHigh={23} min={10} max={30} unit="°" /> },
  { name: "dial", screen: true, view: () => <Page centered><Dial label="Living room" defaultValue={21.5} min={5} max={30} step={0.5} unit="°" icon="flame" /></Page> },
  {
    name: "number",
    view: () => (
      <>
        <Number label="Servings" defaultValue={4} min={1} max={12} width="fill" />
        <Number id="minutes" aria-label="Minutes" defaultValue={0} max={90} unit="min" />
      </>
    ),
  },
  { name: "rating", view: () => <Rating defaultValue={3} /> },
  {
    name: "progress",
    view: () => (
      <>
        <Progress label="Downloading" value={0.64} />
        <Progress aria-label="Battery" value={0.9} tone="success" />
        <Progress aria-label="Ink" value={0.15} tone="danger" />
      </>
    ),
  },
  {
    name: "progress_ring",
    view: () => (
      <InARow gap={30}>
        <ProgressRing aria-label="Copied" value={0.72} />
        <ProgressRing aria-label="Tea" value={0.35} text="2:10" tone="warning" />
      </InARow>
    ),
  },
  {
    name: "gauge",
    view: () => (
      <Gauge label="Pressure" value={1.9} max={4} step={0.1} unit="bar" bands={[{ to: 1, tone: "warning" }, { to: 2.5, tone: "success" }, { to: 4, tone: "danger" }]} />
    ),
  },
  {
    name: "spinner",
    view: () => (
      <InARow gap={40}>
        <Spinner size="small" />
        <Spinner />
        <Spinner size="large" />
      </InARow>
    ),
  },
  {
    name: "skeleton",
    view: () => (
      <>
        <Skeleton shape="circle" height={72} />
        <Skeleton shape="line" />
        <Skeleton shape="line" width={220} />
      </>
    ),
  },
  { name: "stat", view: () => <Stat label="Outside" value="18.4" unit="°C" change="2.1°" trend="up" icon="sun" /> },
  {
    name: "sparkline",
    view: () => (
      <>
        <Sparkline values={[3, 4, 3.5, 5, 6, 5.2, 7, 6.4, 8, 7.5]} />
        <Sparkline values={[3, 6, 4, 8, 5, 9, 7]} bars />
      </>
    ),
  },
  {
    name: "badge",
    view: () => (
      <>
        <InARow>
          <Badge text="3" />
          <Badge text="New" tone="success" />
          <Badge text="99+" tone="danger" />
          <Badge />
        </InARow>
        <InARow>
          <Badge text="Beta" variant="soft" />
          <Badge text="Paused" tone="warning" variant="outline" />
        </InARow>
      </>
    ),
  },
  {
    name: "avatar",
    view: () => (
      <InARow gap={20}>
        <Avatar name="Ada Byron" size="large" dot />
        <Avatar name="Max" tone="success" />
        <Avatar icon="person" tone="neutral" />
      </InARow>
    ),
  },
  {
    name: "card",
    view: () => (
      <>
        <Card title="Kitchen" text="Two lights are on, and the window is open." icon="bulb" />
        <Card title="Heating">
          <Slider id="heat" aria-label="Heat" defaultValue={60} icon="flame" />
        </Card>
      </>
    ),
  },
  {
    name: "row",
    view: () => (
      <Card gap={0} flush>
        <Row label="Wi-Fi" value="Attic" icon="wifi" trailing="chevron" onPress={nothing} />
        <Row label="Porch" detail="On until sunrise" icon="bulb" tone="primary" trailing="switch" defaultOn />
        <Row label="Ada Byron" avatar="Ada Byron" trailing="check" defaultOn />
        <Row label="Forget" icon="trash" tone="danger" onPress={nothing} />
      </Card>
    ),
  },
  { name: "section", view: () => <Section label="Home" value="4 devices" /> },
  {
    name: "divider",
    view: () => (
      <>
        <Divider />
        <Divider label="or" />
      </>
    ),
  },
  {
    name: "text",
    view: () => (
      <>
        <Text text="Good morning" title />
        <Text text="It will rain from four until about seven, so take a coat." muted />
      </>
    ),
  },
  {
    name: "alert",
    view: () => (
      <>
        <Alert title="Update ready" text="It takes two minutes." canClose />
        <Alert title="Saved" tone="success" />
        <Alert title="Battery low" text="The front door lock has a week left." tone="warning" />
      </>
    ),
  },
  { name: "empty", view: () => <Empty icon="bell" title="All quiet" text="Messages from your home will be here." action="Ask for some" onAction={nothing} /> },
  {
    name: "timeline",
    view: () => (
      <Timeline
        moments={[
          { title: "Picked up", detail: "In Berlin", time: "9:12" },
          { title: "On the way", detail: "Three stops before you", time: "13:40" },
          { title: "Delivered", done: false },
        ]}
      />
    ),
  },
  { name: "steps", view: () => <Steps steps={["Cart", "Address", "Pay", "Done"]} now={2} /> },
  { name: "breadcrumb", view: () => <Breadcrumb label="Folder" path={[{ id: "home", label: "Home", icon: "home" }, { label: "Music" }, { label: "Albums" }, { label: "Live" }]} /> },
  {
    name: "table",
    view: () => (
      <Table
        head={["City", "High", "Low"]}
        rows={[["Oslo", "4", "-2"], ["Lisbon", "17", "11"], ["San Francisco", "15", "9"], ["Tokyo", "12", "5"]]}
        align={["left", "right", "right"]}
      />
    ),
  },
  {
    name: "tabs",
    view: () => (
      <>
        <Tabs label="View" choices={[{ label: "Lights" }, { label: "Heat" }, { label: "Music" }]} defaultChosen={1} />
        <Tabs label="Day" choices={[{ label: "Monday" }, { label: "Tuesday" }, { label: "Wednesday" }, { label: "Thursday" }]} defaultChosen={1} />
      </>
    ),
  },
  { name: "dots", view: () => <Dots count={5} now={2} /> },
  {
    name: "carousel",
    view: () => (
      <Carousel label="Rooms">
        {["Kitchen", "Attic", "Garden"].map((room) => (
          <CarouselPage key={room} label={room}>
            <Stat label={room} value="21" unit="°C" />
          </CarouselPage>
        ))}
      </Carousel>
    ),
  },
  { name: "list", screen: true, view: () => <List title="Go to" count={places.length} item={(i) => places[i] ?? {}} focused={2} /> },
  { name: "wheel", view: () => <Wheel label="Brew" items={["Filter", "Espresso", "Lungo", "Ristretto"]} defaultChosen={1} /> },
  {
    name: "select",
    view: () => (
      <>
        <Select label="Output" choices={[{ label: "Kitchen speaker", icon: "speaker" }, { label: "Headphones" }]} />
        <Select id="other" choices={[{ label: "One" }]} defaultChosen={-1} />
      </>
    ),
  },
  {
    name: "menu",
    view: () => (
      <InARow>
        <Menu label="Share" icon="share" items={[{ label: "Copy", icon: "edit" }, { label: "Delete", icon: "trash", tone: "danger" }]} />
        <Menu icon="more" radial items={[{ label: "Copy", icon: "edit" }, { label: "Like", icon: "heart" }, { label: "Delete", icon: "trash", tone: "danger" }]} />
      </InARow>
    ),
  },
  {
    name: "radial",
    screen: true,
    view: () => (
      <div style={{ display: "grid", placeItems: "center", height: "100%" }}>
        <Radial
          label="Mode"
          items={[
            { label: "Heat", icon: "flame" },
            { label: "Cool", icon: "snow" },
            { label: "Dry", icon: "drop" },
            { label: "Fan", icon: "refresh" },
            { label: "Sleep", icon: "moon" },
            { label: "Off", icon: "power" },
          ]}
        />
      </div>
    ),
  },
  {
    name: "accordion",
    view: () => (
      <>
        <Accordion label="Filter" icon="drop" text="Rinse it every week, and change it when the light turns red." defaultOpen />
        <Accordion label="Water" icon="info" text="Fresh every day." />
        <Accordion label="Beans" text="In the cupboard." />
      </>
    ),
  },
  {
    name: "dialog",
    screen: true,
    view: () => (
      <Opening
        label="Delete"
        open={(done) => (
          <Dialog title="Delete this recipe?" text="It is gone from all your devices." icon="trash" tone="danger" buttons={[{ label: "Keep" }, { label: "Delete", tone: "danger" }]} onClosed={done} />
        )}
      />
    ),
  },
  {
    name: "sheet",
    screen: true,
    view: () => (
      <Opening
        label="Lamp"
        open={(done) => (
          <Sheet title="Lamp" onClosed={done}>
            <Slider label="Brightness" defaultValue={60} unit="%" />
            <Toggle label="Follow the sun" defaultOn width="fill" />
            <Segmented label="Colour" choices={[{ label: "Warm" }, { label: "Cool" }]} width="fill" />
          </Sheet>
        )}
      />
    ),
  },
  {
    name: "popover",
    screen: true,
    view: () => (
      <About>
        {(about, done) => (
          <Popover about={about} onClosed={done}>
            <Slider label="Kitchen" defaultValue={30} />
            <Toggle label="Mute" width="fill" />
          </Popover>
        )}
      </About>
    ),
  },
  {
    name: "chooser",
    screen: true,
    view: () => (
      <Opening label="Go to" open={(done) => <Chooser id="places" list={{ title: "Go to", count: places.length, item: (i) => places[i] ?? {} }} onClosed={done} />} />
    ),
  },
  { name: "toast", screen: true, view: () => <Saying /> },
  { name: "hint", screen: true, view: () => <About>{(about, done) => <Hint about={about} text="Only on this device" ms={1e6} onClosed={done} />}</About> },
  { name: "keypad", view: () => <Code /> },
  { name: "time_picker", view: () => <TimePicker label="Wake up" defaultHour={6} defaultMinute={45} step={5} /> },
  { name: "color_picker", screen: true, view: () => <Page centered><ColorPicker label="Lamp" defaultHue={200} defaultLight={55} /></Page> },
  { name: "calendar", view: () => <Calendar aria-label="Bins" defaultDate="2026-12-22" marked={(day) => globalThis.Number(day.slice(8)) % 9 === 4} allowEmpty first="2026-12-07" last="2027-03-31" today="2026-12-28" /> },
  { name: "ipv4_field", view: () => <Few round={2}><Address /><Ipv4Field label="Router" kind="private" defaultValue="8.8.8.8" /><Ipv4Field label="Second server" allowEmpty /></Few> },
  { name: "ipv6_field", view: () => <><Ipv6Field label="Router" defaultValue="fe80::1" /><Ipv6Field label="Address" defaultValue="2001:db8:85a3::8a2e:370:7348" /></> },
  { name: "prefix_field", view: () => <><PrefixField label="Prefix" /><PrefixField label="IPv6 prefix" family="v6" /></> },
  { name: "mask_field", view: () => <MaskField label="Mask" /> },
  { name: "cidr_field", view: () => <><CidrField label="Allowed" defaultValue="10.8.0.0/16" /><CidrField label="Routed" defaultValue="2001:db8:12::/48" /></> },
  { name: "port_field", view: () => <><PortField label="Broker" names defaultValue={1883} /><PortField label="Web" now="8080" changed /></> },
  { name: "mac_field", view: () => <><MacField label="Device" defaultValue="02:1a:2b:3c:4d:5e" /><MacField label="Plain" separator="" defaultValue="001a2b3c4d5e" /></> },
  { name: "host_field", view: () => <><HostField label="Server" defaultValue="nas.home.arpa" /><HostField label="Another" required /></> },
  { name: "signal", view: () => <InARow gap={24}>{[-48, -66, -84, -95].map((dbm) => <Signal key={dbm} dbm={dbm} size="large" />)}<Signal dbm={-67} showsDbm /><Signal known={false} showsDbm /></InARow> },
  { name: "network_row", view: () => <>{networks.map((one) => <NetworkRow key={one.name} {...one} onPress={nothing} />)}</> },
  { name: "color_field", view: () => <><ColorField label="Text" defaultValue="#ffc93c" /><ColorField label="Shade" alpha defaultValue="#3d9bffcc" /></> },
  { name: "alpha_slider", view: () => <AlphaSlider label="Alpha" color="#3D9BFF" defaultValue={60} /> },
  { name: "channels", view: () => <><Channels label="Accent" space="hsl" alpha defaultValue="#3d9bffcc" /></> },
  { name: "swatches", view: () => <Picking /> },
  { name: "color_well", view: () => <><ColorWell label="Accent" defaultValue="#3d9bff" /><ColorWell label="Shade" alpha layout="sliders" defaultValue="#ffc93c80" /><ColorWell label="Ring" layout="ring" defaultValue="#4cc38a" /><ColorWell label="Edge" allowEmpty defaultValue="#ff6f73" /></> },
  { name: "keyboard", view: () => <Keyboard onKey={nothing} onDone={nothing} /> },
  {
    name: "text_field",
    view: () => (
      <>
        <TextField label="Name" placeholder="How you are called" />
        <TextField label="Mail" kind="email" defaultValue="ada@example" validate={mail} />
        <TextField label="Room" defaultValue="Zoë's attic" />
      </>
    ),
  },
  { name: "secret_field", view: () => <><SecretField label="Wi-Fi password" defaultValue="battery staple" /><SecretField label="New one" autoComplete="new-password" required /></> },
  { name: "unseen_field", view: () => <Kept /> },
  { name: "search_field", screen: true, view: () => <Searching /> },
  { name: "code_field", view: () => <><Pairing /><CodeField label="Seat" digits={4} letters defaultValue="B12C" /></> },
  { name: "hex_field", view: () => <><HexField label="Serial" defaultValue="00c0ffee" /><HexField label="Key" bytes={16} defaultValue="8f14e45fceea167a5a36dedd4bea2543" /></> },
  { name: "transport", view: () => <Transport aria-label="Radio" defaultPlaying onPrevious={nothing} onNext={nothing} /> },
  {
    name: "now_playing",
    screen: true,
    view: () => <NowPlaying title="Night Drive" artist="The Lanterns" seconds={230} defaultAt={84} onSeek={nothing} transport={{ defaultPlaying: true, onPrevious: nothing, onNext: nothing }} />,
  },
];

/** Whole pages, one for each of the groups that are mostly fields. By the name of the group in the catalogue. */
export const groupPages: Record<string, () => ReactNode> = {
  ...fourthPages,
  ...fifthPages,
  ...seventhPages,
  ...ninthPages,
  "Addresses and networks": () => (
    <Page title="Network">
      {networks.map((one) => (
        <NetworkRow key={one.name} {...one} onPress={nothing} />
      ))}
      <SecretField label="Password" />
      <Section label="Address" />
      <Address />
      <MaskField label="Mask" />
      <PrefixField label="Prefix" />
      <Ipv6Field label="IPv6" defaultValue="fe80::1" />
      <CidrField label="Allowed" />
      <Section label="Server" />
      <HostField label="Host" defaultValue="nas.home.arpa" />
      <PortField label="Port" names defaultValue={1883} />
      <MacField label="Wakes" defaultValue="02:1a:2b:3c:4d:5e" />
    </Page>
  ),
  Colour: () => (
    <Page title="Colours">
      <ColorWell label="Accent" defaultValue="#3d9bff" />
      <ColorField label="Text" defaultValue="#ffc93c" />
      <GradientField label="Evening" defaultValue="#17181e 0%, #7a4bff 40%, #ff6f73 70%, #ffc93c 100%" />
      <Channels label="Ground" space="hsv" alpha defaultValue="#17181ecc" />
      <AlphaSlider label="Shade" color="#17181E" defaultValue={45} />
      <Picking />
      <ColorPicker label="All" layout="sliders" defaultSaturation={80} defaultAlpha={90} defaultHue={140} />
      <ColorPicker label="Square" layout="square" defaultSaturation={80} defaultAlpha={90} defaultHue={20} />
      <ColorPicker label="Ring" defaultSaturation={80} defaultAlpha={60} defaultHue={260} />
    </Page>
  ),
  "Text and codes": () => (
    <Page title="Texts">
      <TextField label="Name" placeholder="How you are called" />
      <TextField label="Mail" kind="email" defaultValue="ada@example" validate={mail} />
      <SecretField label="Password" defaultValue="hunter2" />
      <Pairing />
      <HexField label="Key" bytes={6} separator=" " group={2} defaultValue="00c0ffee0102" />
      <TextField label="Another room" defaultValue="Attic" now="Cellar" changed />
    </Page>
  ),
};

interface Boiler {
  pump: boolean;
  night: boolean;
  level: number;
  low: number;
  high: number;
  mode: number;
  hour: number;
  minute: number;
  broker: string;
  code: string;
}
const modes = [{ label: "Heat" }, { label: "Cool" }];
const said: { [K in keyof Boiler]: (value: Boiler[K]) => string } = {
  pump: (on) => (on ? "on" : "off"),
  night: (on) => (on ? "on" : "off"),
  level: (level) => `${level}%`,
  low: (low) => `${low}°`,
  high: (high) => `${high}°`,
  mode: (mode) => modes[mode]?.label ?? "",
  hour: String,
  minute: String,
  broker: String,
  code: String,
};

/** Nothing counts before it is sent. What wasn't sent has a dot, and what somebody else changed meanwhile is said beside it. */
function Form(): ReactNode {
  const [saved, setSaved] = useState<Boiler>({ pump: false, night: false, level: 55, low: 19, high: 22, mode: 0, hour: 6, minute: 30, broker: "nas", code: "" });
  const [start, setStart] = useState(saved);
  const [draft, setDraft] = useState(saved);
  const put = (more: Partial<Boiler>) => setDraft((now) => ({ ...now, ...more }));
  /** Whether it differs from what was sent, and what it is elsewhere if that is something else than when the person began. */
  function about<K extends keyof Boiler>(name: K, words = said[name](saved[name])) {
    return { changed: draft[name] !== start[name], now: saved[name] !== start[name] && saved[name] !== draft[name] ? words : "" };
  }
  const broker = useRef<HostFieldHandle>(null);
  const names = Object.keys(draft) as (keyof Boiler)[];
  const differs = names.some((name) => draft[name] !== start[name]);
  const time = `${saved.hour}:${`${saved.minute}`.padStart(2, "0")}`;
  const fine = !broker.current?.whyNot(draft.broker) && (draft.code === "" || /^\d{4}$/.test(draft.code));
  const send = () => {
    // Only what this person changed. The rest is as it is by now
    const sent = { ...saved, ...Object.fromEntries(names.filter((name) => draft[name] !== start[name]).map((name) => [name, draft[name]])) };
    setSaved(sent);
    setStart(sent);
    setDraft(sent);
  };
  return (
    <Page title="Boiler">
      <Toggle label="Pump" width="fill" on={draft.pump} onChange={(pump) => put({ pump })} {...about("pump")} />
      <Row label="Night mode" trailing="switch" on={draft.night} onChange={(night) => put({ night })} {...about("night")} />
      <Slider label="Level" unit="%" value={draft.level} onChange={(level) => put({ level })} {...about("level")} />
      <RangeSlider
        label="Comfort"
        unit="°"
        min={10}
        max={30}
        low={draft.low}
        high={draft.high}
        onChange={(low, high) => put({ low, high })}
        changed={draft.low !== start.low || draft.high !== start.high}
      />
      <Select label="Mode" choices={modes} chosen={draft.mode} onChange={(mode) => put({ mode })} {...about("mode")} />
      <TimePicker label="Start" hour={draft.hour} minute={draft.minute} onChange={(hour, minute) => put({ hour, minute })} changed={draft.hour !== start.hour || draft.minute !== start.minute} now={about("hour").now && time} />
      <HostField label="Broker" ref={broker} value={draft.broker} onChange={(text) => put({ broker: text })} {...about("broker")} />
      <CodeField label="Code" digits={4} value={draft.code} onChange={(code) => put({ code })} {...about("code")} />
      <Button label="Send" primary disabled={!differs || !fine} whyDisabled={differs ? "Something in it isn't right yet" : "Nothing was changed"} onPress={send} />
      <Button label="Somebody else changes it" size="small" variant="soft" tone="neutral" onPress={() => setSaved((now) => ({ ...now, pump: !now.pump, level: (now.level + 15) % 101, mode: 1 - now.mode, hour: (now.hour + 1) % 24, broker: `nas-${now.hour}` }))} />
    </Page>
  );
}

/** Whole pages that show how several work together. */
export const wholePages: Record<string, () => ReactNode> = { "A form": () => <Form />, ...wholeSynth, ...wholeNinth, ...eleventhPages, ...remotePages, "An app's own component": () => <Own /> };
