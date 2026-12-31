// What the catalogue's sixteenth round is tried with in the engines: names that fit or don't, and values of full length
import { type ReactNode, useRef } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  BottomBar, Button, CidrField, DateField, DatePicker, DateRange, fits, type FitsIn, HostField, Ipv4Field, Ipv6Field, KeyValues, MacField, MaskField, MixerStrip, Page, PortField, PrefixField, Radio, Row, Segmented, type SkinId, skinIds, Stage, type StageCore, Tabs, Wheel,
} from "../../src/index.ts";

declare global {
  interface Window {
    /** Asks for so many with names by chance, makes each of them and looks: where the two don't agree, and how often it said yes and no. */
    fitting: (times: number, seed: number) => { wrong: string[]; yes: number; no: number };
  }
}

const words = ["", "On", "Saw", "Triangle", "Slow", "Noise and rain", "Ä", "iiiiiiiiiiii", "WWWWW", "Auto"];
const screens = [
  { width: 466, height: 466, round: true },
  { width: 240, height: 240, round: true },
  { width: 390, height: 844, round: false },
  { width: 128, height: 64, round: false },
];
const kinds = ["segmented", "radio", "tabs", "wheel", "bottom_bar"] as const;

/** How much more room the names have than they need. Less than none: one of them is cut. */
function roomIn(root: Element, kind: FitsIn): number {
  if (kind === "tabs") {
    const list = root.querySelector(".arx-tabs") as Element;
    return list.scrollWidth > list.clientWidth ? list.clientWidth - list.scrollWidth : 0;
  }
  const all = [...root.querySelectorAll(kind === "wheel" ? ".arx-wheel-row" : ".arx-line")].filter((one) => one.checkVisibility() && one.firstChild);
  return Math.min(
    Number.POSITIVE_INFINITY,
    ...all.map((one) => {
      const range = document.createRange();
      range.selectNodeContents(one);
      const { paddingLeft, paddingRight } = getComputedStyle(one);
      // A flex item is as wide as its words where there is room, so what counts there is what it is in
      return one.getBoundingClientRect().width - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight) - range.getBoundingClientRect().width;
    }),
  );
}

export function Fitting(): ReactNode {
  window.fitting = (times, seed) => {
    let state = seed;
    const dice = (count: number) => {
      state = (state * 48271) % 2147483647;
      return state % count;
    };
    const place = document.body.appendChild(document.createElement("div"));
    const result = { wrong: [] as string[], yes: 0, no: 0 };
    for (let turn = 0; turn < times; turn++) {
      const [screen, kind, skin] = [screens[turn % screens.length] as (typeof screens)[number], kinds[dice(kinds.length)] ?? "tabs", skinIds[dice(skinIds.length)] as SkinId];
      const choices = Array.from({ length: 1 + dice(5) }, (_, i) => ({ id: `${i}`, label: words[dice(words.length)] ?? "", icon: dice(3) ? null : ("flame" as const) }));
      const items = choices.map((one) => one.label);
      const wide = dice(3) ? Math.trunc((screen.width * (40 + dice(36))) / 100) : 0;
      let stage: StageCore | null = null;
      const root = createRoot(place);
      const draw = (inside: ReactNode) => flushSync(() => root.render(<Stage {...screen} skin={skin} motion="none" ref={(one) => void (stage = one ?? stage)}><Page>{inside}</Page></Stage>));
      draw(null);
      const says = fits(stage as unknown as StageCore, kind, { choices, items }, { width: wide });
      const all = { label: "One", choices, width: wide || ("fill" as const) };
      draw(kind === "segmented" ? <Segmented {...all} width={wide || (dice(2) ? "fill" : "natural")} /> : kind === "radio" ? <Radio {...all} /> : kind === "tabs" ? <Tabs {...all} /> : kind === "bottom_bar" ? <BottomBar {...all} /> : <Wheel label="One" items={items} rows={9} width={all.width} />);
      const room = roomIn(place, kind);
      // It goes by whole pixels, so of a name that is less than one narrower than its room it may say no
      if (says ? room < -0.06 : room > 1.1) {
        result.wrong.push(`${kind} on ${screen.width} in ${skin}, ${wide || "a column"} wide, ${choices.map((one) => `${one.label}${one.icon ? "+" : ""}`).join("|")}: it says ${says}, and there is ${room.toFixed(2)} more room`);
      }
      result[says ? "yes" : "no"]++;
      root.unmount();
    }
    place.remove();
    return result;
  };
  return <Button label="Fitting" />;
}

const v6 = "2001:db8:85a3:1111:2222:8a2e:370:7334";
/** The longest that a host can be. */
const host = [63, 63, 63, 61].map((count, i) => ("wmna"[i] ?? "a").repeat(count)).join(".");
const nothing = () => {};
/** What may hold much, as full as it can be. In rows, a table and fields. */
export const lengths: Readonly<Record<string, () => ReactNode>> = {
  rows: () => (
    <Page>
      <Row label="First number" value="192" trailing="chevron" onPress={nothing} />
      <Row label="Set to 255.255.255.255" onPress={nothing} />
      <Row label="Gateway" value="255.255.255.255" trailing="chevron" onPress={nothing} />
      <Row label="Name server" detail="Asked first" value={v6} icon="wifi" trailing="chevron" onPress={nothing} />
      <Row label="Name server" value={v6} />
      <KeyValues title="Network" rows={[{ label: "Address", value: "255.255.255.255" }, { label: "Name server", value: v6 }]} />
    </Page>
  ),
  addresses: () => (
    <Page>
      <Ipv4Field label="Gateway" defaultValue="255.255.255.255" />
      <Ipv6Field label="Address" defaultValue={v6} />
      <PrefixField label="Prefix" defaultValue={32} />
      <MaskField label="Mask" defaultValue="255.255.255.255" />
      <CidrField label="Network" defaultValue="255.255.255.255/32" />
      <CidrField label="Network" defaultValue={`${v6}/128`} />
      <PortField label="Port" defaultValue={65535} />
      <MacField label="Device" defaultValue="88:88:88:88:88:88" />
      <HostField label="Host" defaultValue={host} />
    </Page>
  ),
  dates: () => (
    <Page>
      <DateField label="Day" defaultValue="2026-09-30" week />
      <DateField label="Day" defaultValue="2026-09-30" order="month_day_year" />
      <DateRange label="Away" defaultValue="2026-09-20/2026-09-30" />
      <DatePicker label="Day" defaultValue="2026-09-30" />
    </Page>
  ),
};

/** A strip whose switches are smaller than a finger. */
export function Small(): ReactNode {
  const told = useRef(window.told);
  return (
    <Page title="Strip">
      <MixerStrip label="Drums" onMute={(on) => void told.current.push(["mute", on])} onSolo={(on) => void told.current.push(["solo", on])} onArm={(on) => void told.current.push(["arm", on])} />
      <Button label="Next" onPress={() => void told.current.push(["next"])} />
    </Page>
  );
}
