// A panel as a remote control draws it: it knows where each value is on its way, and the app's words for that, and never what the value itself is. Until an app has answered nothing is
// written for what was moved. And parts that can't be changed now, while the others of the same component can.
import { type ReactNode, useState } from "react";
import { CardHand, Cell, Channels, ColorPicker, Envelope, type EnvelopeStage, InARow, MixerStrip, Pad, Page, RangeSlider, type Says, Text, TimePicker, Toggle, Transport, useStage, Weekdays, XyField, type XyTarget } from "../src/index.ts";

const STEPS = 200;
const hz = (place: number) => 20 * 1000 ** place;
const written: Record<string, (place: number) => string> = {
  attack: (place) => `${(2000 ** place).toPrecision(2)} ms`,
  decay: (place) => `${Math.round(5 * 2000 ** place)} ms`,
  sustain: (place) => (place > 0 ? `${(20 * Math.log10(place)).toFixed(1)} dB` : "Off"),
  release: (place) => `${Math.round(5 * 2000 ** place)} ms`,
  cutoff: (place) => (hz(place) < 1000 ? `${Math.round(hz(place))} Hz` : `${(hz(place) / 1000).toFixed(1)} kHz`),
  peak: (place) => `Q ${(0.5 + 9.5 * place).toFixed(1)}`,
  low: (place) => `${Math.round(hz(place / STEPS))} Hz`,
  high: (place) => `${(hz(place / STEPS) / 1000).toFixed(1)} kHz`,
  level: (place) => `${(place * 66 - 60).toFixed(1)} dB`,
  pan: (place) => (place === 0 ? "Middle" : `${Math.abs(Math.round(place * 100))}% ${place < 0 ? "left" : "right"}`),
  tempo: (place) => `${(60 + place).toFixed(1)}`,
};

function Remote(): ReactNode {
  const { tiny } = useStage().metrics;
  const [at, setAt] = useState<Record<string, number>>({ attack: 0.2, decay: 0.45, sustain: 0.7, release: 0.5, cutoff: 0.6, peak: 0.2, low: 40, high: 150, level: 0.82, pan: -0.3, tempo: 60 });
  const [answers, setAnswers] = useState(true);
  /** What it answered last, each with the value that it was for. */
  const [heard, setHeard] = useState(at);
  const move = (more: Record<string, number>) => {
    const next = { ...at, ...more };
    setAt(next);
    if (answers) {
      setHeard(next);
    }
  };
  const says = (part: string): Says => [{ value: heard[part] ?? 0, text: written[part]?.(heard[part] ?? 0) ?? "" }];
  const stage = (id: string): EnvelopeStage => ({ id, place: at[id] ?? 0, steps: STEPS, timeSays: says(id) });
  const target = (id: string, label: string): XyTarget => ({ id, label, value: at[id] ?? 0, max: 1, scale: "even", steps: STEPS, says: says(id) });
  return (
    <Page title="Remote">
      {!tiny && <Text text="Switch the answers off and move something: nothing is written for it until they are on again." />}
      <Toggle
        label="The app answers"
        on={answers}
        onChange={(on) => {
          setAnswers(on);
          if (on) {
            setHeard(at);
          }
        }}
        width="fill"
      />
      <Envelope label="Amp" stages={[{ ...stage("attack"), level: 1, fixed: true }, stage("decay"), { id: "sustain", level: at.sustain ?? 0, levelSays: says("sustain") }, { ...stage("release"), level: 0, fixed: true }]} onChange={(id, _, value) => move({ [id]: value })} />
      <XyField label="Filter" canChoose={false} targets={[target("cutoff", "Cutoff"), target("peak", "Peak")]} onChange={(id, value) => move({ [id]: value })} />
      <RangeSlider label="Band" max={STEPS} low={at.low} high={at.high} lowSays={says("low")} highSays={says("high")} onChange={(low, high) => move({ low, high })} />
      <InARow>
        <MixerStrip
          label="Drums"
          min={0}
          max={1}
          levelSteps={STEPS}
          level={at.level}
          levelSays={says("level")}
          panMin={-1}
          panMax={1}
          panStep={0.01}
          pan={at.pan}
          panSays={says("pan")}
          onLevel={(level) => move({ level })}
          onPan={(pan) => move({ pan })}
        />
      </InARow>
      <Transport slowest={0} fastest={STEPS} tempo={at.tempo} tempoSays={says("tempo")} onTempo={(tempo) => move({ tempo })} />
      {/* Nobody told it which cards lie face down */}
      <CardHand label="Hand" cards={[{ card: "7H" }, { faceUp: false }, { faceUp: false }]} />
    </Page>
  );
}

const off = (part: string, why = "") => [{ part, why }];
const nothing = () => {};
/** One of each, and none of them without something that can be changed. */
function Locked(): ReactNode {
  const size = useStage().metrics.tiny ? 0 : 110;
  return (
    <Page title="Some of it">
      <Envelope label="Amp" defaultStages={[{ id: "attack", time: 10, level: 0.9 }, { id: "sustain", level: 0.5 }, { id: "release", time: 300, level: 0, fixed: true }]} disabledParts={[...off("attack", "Set by the patch"), ...off("release")]} />
      <XyField label="Filter" defaultTargets={[{ label: "Cutoff", value: 40 }, { label: "Peak", value: 20 }]} canChoose={false} disabledParts={off("cutoff", "Follows the keys")} />
      <Pad label="Head" disabledParts={off("y", "Locked")} />
      <RangeSlider label="Band" disabledParts={off("high", "Fixed")} />
      <InARow>
        <MixerStrip label="Drums" onLevel={nothing} onPan={nothing} onMute={nothing} onSolo={nothing} disabledParts={[...off("level", "Automated"), ...off("solo")]} />
        <Cell label="Echo" size={size} defaultOn defaultAmount={0.5} disabledParts={off("amount", "Not on this one")} />
        <Cell label="Gone" size={size} disabledParts={[...off("on"), ...off("amount")]} />
      </InARow>
      <Transport onPrevious={nothing} onNext={nothing} tempo={120} onTempo={nothing} disabledParts={[...off("previous", "It is the first"), ...off("tempo", "Follows the clock")]} />
      <TimePicker label="Alarm" defaultHour={7} disabledParts={off("minute", "Whole hours only")} />
      <Weekdays label="Days" defaultDays={["monday", "sunday"]} disabledParts={off("sunday", "Never on Sundays")} />
      <Channels label="Lamp" defaultValue="#FF8800" alpha disabledParts={off("alpha", "It has none")} />
      <ColorPicker label="Wall" defaultHue={30} disabledParts={off("hue", "Warm only")} />
      <ColorPicker label="Paint" layout="sliders" defaultHue={200} disabledParts={off("light")} />
      <ColorPicker label="Sky" layout="square" defaultHue={200} disabledParts={off("hue")} />
    </Page>
  );
}

export const remotePages: Record<string, () => ReactNode> = { Remote: () => <Remote />, "Some of it": () => <Locked /> };
