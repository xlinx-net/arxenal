// What the catalogue's eighteenth round is tried with in the engines: three pickers that can have none and be unknown, a calendar with a first and a last day, and a length of time in steps
import type { ReactNode } from "react";
import { Button, Calendar, type CalendarHandle, Card, ColorWell, DatePicker, DurationField, HexField, MaskField, Page, SecretField, TextField } from "../../src/index.ts";

declare global {
  interface Window {
    /** What each picker on the page can be told, from the first on. */
    pickers: (Pick<CalendarHandle, "clear" | "setUnknown"> | null)[];
  }
}

const tell = (what: string) => (value: unknown) => void window.told.push([what, value]);
const Pickers = (): ReactNode => {
  window.pickers = [];
  const more = (i: number) => ({ allowEmpty: true, ref: (one: Pick<CalendarHandle, "clear" | "setUnknown"> | null) => void (window.pickers[i] = one) });
  return (
    <Page>
      <Card>
        <ColorWell label="Flag" defaultValue="#3d9bff" {...more(0)} onChange={tell("flag")} />
        <ColorWell label="Hull" defaultValue="#ffc93c" {...more(1)} />
      </Card>
      <DatePicker label="Leaves" defaultValue="2027-03-31" first="2027-01-01" last="2028-12-31" today="2027-01-05" {...more(2)} onChange={tell("leaves")} />
      <DatePicker defaultValue="2027-09-30" today="2027-01-05" {...more(3)} />
      <Calendar label="Booked" defaultDate="2027-03-04" first="2027-03-03" last="2027-04-20" today="2027-03-05" marked={["2027-03-02", "2027-03-09"]} {...more(4)} onChange={tell("booked")} />
    </Page>
  );
};
export const pickers: Readonly<Record<string, () => ReactNode>> = {
  "pickers that may be empty": () => <Pickers />,
  "half a value": () => (
    <Page>
      <MaskField label="Mask" onDone={tell("mask")} />
      <HexField label="Key" bytes={1} defaultValue="c0" onDone={tell("key")} />
      <DurationField label="Nap" defaultValue={3300} step={300} onDone={tell("nap")} />
      <Button label="Next" />
    </Page>
  ),
  "a shorter text": () => (
    <Page>
      <TextField label="Name" defaultValue="Alexandra" allowEmpty />
      <SecretField label="Password" defaultValue="horse" allowEmpty />
      <Button label="Next" />
    </Page>
  ),
};
