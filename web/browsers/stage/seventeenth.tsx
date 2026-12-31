// What the catalogue's seventeenth round is tried with in the engines: every field with a place for none, with none, and with what nobody knows, and a text that is kept elsewhere
import { type ReactNode, useState } from "react";
import {
  Button, CidrField, CodeField, ColorField, DateField, DateRange, DurationField, type FieldHandle, fits, HexField, HostField, Ipv4Field, Ipv6Field, MacField, MaskField, NoteField, Page, PortField, PrefixField, SearchField, SecretField, sizedAs, type SkinId, skinIds, skins, type StageCore,
  TextField, TimeField, UnseenField,
} from "../../src/index.ts";
import { controlOf } from "../../src/core/fits.ts";

declare global {
  interface Window {
    /** What each field on the page can be told, from the first on. */
    fields: (FieldHandle | null)[];
    /** How high a control of each size is on this stage. */
    controls: () => number[];
    /** Whether names fit, by the stage that is there and by none: where the two differ. */
    withoutStage: () => { wrong: string[]; yes: number; no: number };
  }
}

const v6 = "2001:db8:85a3:1111:2222:8a2e:370:7334";
/** Each of them with a value of full length. */
const all = (is: "full" | "" | null): ReactNode[] => {
  const its = <T,>(full: T): T | "" | null => (is === "full" ? full : is);
  window.fields = [];
  const more = (i: number) => ({ allowEmpty: true, ref: (one: FieldHandle | null) => void (window.fields[i] = one) });
  return [
    <TextField key="0" label="Name" defaultValue={its("Ada")} {...more(0)} />,
    <SecretField key="1" label="Password" defaultValue={its("horse")} {...more(1)} />,
    <SearchField key="2" label="Find" defaultValue={its("sail")} {...more(2)} />,
    <CodeField key="3" label="Code" digits={4} defaultValue={its("4711")} {...more(3)} />,
    <HexField key="4" label="Serial" defaultValue={its("8888ffee")} {...more(4)} />,
    <ColorField key="5" label="Hull" alpha defaultValue={its("#8888ff80")} {...more(5)} />,
    <DateField key="6" label="Booked" defaultValue={its("2026-09-30")} {...more(6)} />,
    <DateRange key="7" label="Away" defaultValue={its("2026-09-20/2026-09-30")} {...more(7)} />,
    <TimeField key="8" label="Leaves" twelve defaultValue={its("20:45:58")} {...more(8)} />,
    <DurationField key="9" label="Takes" days defaultValue={its(8_639_999)} {...more(9)} />,
    <Ipv4Field key="10" label="Gateway" defaultValue={its("255.255.255.255")} {...more(10)} />,
    <Ipv6Field key="11" label="Name server" defaultValue={its(v6)} {...more(11)} />,
    <PrefixField key="12" label="Prefix" defaultValue={its(32)} {...more(12)} />,
    <MaskField key="13" label="Mask" defaultValue={its("255.255.255.0")} {...more(13)} />,
    <CidrField key="14" label="Network" defaultValue={its("255.255.255.255/32")} {...more(14)} />,
    <PortField key="15" label="Port" names defaultValue={its(65535)} {...more(15)} />,
    <MacField key="16" label="Radio" defaultValue={its("88:88:88:88:88:88")} {...more(16)} />,
    <HostField key="17" label="Host" defaultValue={its("nas.home.arpa")} {...more(17)} />,
    <NoteField key="18" label="Horn" defaultValue={its(61)} {...more(18)} />,
    <UnseenField key="19" label="Kept" defaultEntered={is === "full" ? true : is === null ? null : false} mark="mark-one" {...more(19)} />,
  ];
};
export const nones: Readonly<Record<string, () => ReactNode>> = {
  "fields that may be empty": () => <Page>{all("full")}</Page>,
  "fields with none": () => <Page>{all("")}</Page>,
  "fields that nobody knows": () => <Page>{all(null)}</Page>,
  "a time and a host": () => (
    <Page>
      <TimeField label="Leaves" defaultValue="06:45" allowEmpty onDone={(text) => void window.told.push(["leaves", text])} />
      <HostField label="Host" defaultValue="nas" allowEmpty onDone={(text) => void window.told.push(["host", text])} />
      <Button label="Next" />
    </Page>
  ),
  "kept elsewhere": () => <Kept />,
  "no stage": () => {
    window.controls = () => (["small", "medium", "large"] as const).map((size) => controlOf(window.stage as StageCore, size));
    window.withoutStage = () => {
      const result = { wrong: [] as string[], yes: 0, no: 0 };
      const words = ["On", "Saw", "Triangle", "Slow", "Noise and rain", "iiiiiiiiiiii", "WWWWW"];
      const { metrics } = window.stage as StageCore;
      for (const id of skinIds as readonly SkinId[]) {
        const where = { skin: skins[id], metrics };
        const without = sizedAs({ skin: skins[id], width: metrics.width, height: metrics.height, round: metrics.round });
        for (let i = 0; i < words.length; i++) {
          for (const component of ["segmented", "radio", "tabs", "wheel", "bottom_bar"] as const) {
            for (const width of [80, 140, 200, 260]) {
              const choices = [0, 1, 2].map((k) => ({ label: words[(i + k) % words.length] ?? "" }));
              const names = { choices, items: choices.map((one) => one.label) };
              const [is, wanted] = [fits(without, component, names, { width }), fits(Object.assign(Object.create(window.stage), where) as StageCore, component, names, { width })];
              result[is ? "yes" : "no"]++;
              if (is !== wanted) {
                result.wrong.push(`${component} in ${id}, ${width}: ${choices.map((one) => one.label)}`);
              }
            }
          }
        }
      }
      return result;
    };
    return <Page><Button label="One" /></Page>;
  },
};

function Kept(): ReactNode {
  const [text, setText] = useState("");
  const [mark, setMark] = useState("mark-one");
  return (
    <Page>
      <UnseenField label="Search" entered mark={mark} value={text} allowEmpty onChange={setText} onDone={(...given) => void window.told.push(given)} />
      <Button label="Another" onPress={() => setMark("mark-two")} />
    </Page>
  );
}
