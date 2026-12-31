// How a whole is divided, as a ring or as a bar, and a dot with a word.
import type { ReactNode } from "react";
import { Shown } from "../core/control.ts";
import { idsOf, makeId } from "../core/semantics.ts";
import { numberText } from "../core/text.ts";
import {
  type DonutHandle,
  type DonutOptions,
  type Share,
  type StatusDotHandle,
  type StatusDotOptions,
  type Tone,
  type UsageBarHandle,
  type UsageBarOptions,
} from "../generated/options.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { define, rootProps, type ViewProps } from "../react/define.tsx";
import { arcPath } from "../react/Icon.tsx";
import { vars } from "../react/parts.tsx";
import { FaceDrawing, Ray } from "./sensed.tsx";
import { Head } from "./values.tsx";

// --- What a ring and a bar share -----------------------------------------------------------------------------------------------------

/** How many colours there are, one after the other. After the last it begins again. */
export const COLOURS = 10;
/** The property that has the colour of this one. */
const share = (color: number) => ({ "--share": `var(--arx-share-${color})` });
interface Part {
  id: string;
  label: string;
  /** Never less than nothing. */
  value: number;
  color: number;
  /** With one colour every other one is left empty. */
  empty: boolean;
}

abstract class SharesModel<O extends DonutOptions | UsageBarOptions> extends Shown<O> {
  protected abstract readonly what: string;

  override wants(): string {
    return makeId(this.options.label as string) || this.what;
  }
  protected override ownName(): string {
    return this.options.label as string;
  }
  setShares(shares: Share[]): void {
    this.options.shares = shares as typeof this.options.shares;
    this.notify();
  }
  parts(): Part[] {
    const shares = this.options.shares as readonly Share[];
    const ids = idsOf(shares.length, (i) => shares[i] ?? {});
    return shares.map(({ label = "", value = 0 }, i) => ({
      id: ids[i] ?? "",
      label,
      value: Number.isFinite(value) && value > 0 ? value : 0, // What isn't a number, or less than nothing, has no part of it
      color: i % COLOURS,
      empty: i % 2 === 1,
    }));
  }
  sum(): number {
    return this.parts().reduce((all, one) => all + one.value, 0);
  }
  /** If it is more than the parts the rest stays empty. */
  whole(): number {
    return Math.max(this.sum(), this.options.total as number);
  }
  text(value: number, withUnit = true): string {
    return numberText(value, this.options.step as number, withUnit ? (this.options.unit as string) : "");
  }
  percent(value: number): string {
    const all = this.whole();
    return numberText(all > 0 ? (value / all) * 100 : 0, 1, "%");
  }
  /** Where each part is, from 0 to 1. */
  places(): (Part & { from: number; to: number })[] {
    const all = this.whole();
    let sum = 0;
    return this.parts().map((one) => {
      const from = all > 0 ? sum / all : 0;
      sum += one.value;
      return { ...one, from, to: all > 0 ? sum / all : 0 };
    });
  }
  reads(): string {
    const { onStage: stage } = this;
    const all = this.parts().flatMap(({ label, value }) => [stage.word("name_and_value", { name: label, value: this.text(value) }), this.percent(value)]);
    const value = all.length ? stage.joined(...all) : stage.word("no_points");
    const label = this.label();
    return label ? stage.word("label_and_value", { label, value }) : value;
  }
}

/** Nothing is known by its colour alone: these are in the order of the parts. */
const Legend = <O extends DonutOptions | UsageBarOptions>({ model }: { model: SharesModel<O> }): ReactNode =>
  model.options.legend &&
  model.parts().length > 0 && (
    <span className="arx-legend">
      {model.parts().map(({ id, label, value, color, empty }) => (
        <span key={id}>
          <span className="arx-legend-mark" style={vars(share(color))} data-arx-empty={empty || undefined} />
          <span className="arx-line arx-legend-label">{label}</span>
          <span>{model.text(value)}</span>
          <span className="arx-legend-percent">{model.percent(value)}</span>
        </span>
      ))}
    </span>
  );

// --- Donut -------------------------------------------------------------------------------------------------------------------------------

class DonutModel extends SharesModel<DonutOptions> implements DonutHandle {
  protected readonly what = "donut";
}

function DonutView({ model }: ViewProps<DonutModel>): ReactNode {
  const stage = model.onStage;
  const { tiny } = stage.metrics;
  const { one_bit: bit } = stage.skin;
  const wide = model.options.size > 0 ? model.options.size : tiny ? sizes.tiny.parts.shares.ring : stage.px(sizes.parts.shares.ring);
  const radius = wide / 2 - 1;
  const thick = Math.max(3, wide * 0.13);
  const room = (radius - thick) * 1.7;
  const label = model.labelShown();
  const named = label && !tiny && wide >= stage.px(130);
  /** About as wide as letters are. */
  const fits = (text: string, size: number) => text.length * (tiny ? 5.5 : stage.px(size) * 0.56) <= room;
  const all = model.text(model.sum());
  const text = fits(all, sizes.text.small) ? all : model.text(model.sum(), false); // The legend has the unit
  const size = tiny ? "small" : fits(text, sizes.text.title) ? "title" : fits(text, sizes.text.text) ? "text" : "small";
  return (
    <div {...rootProps(model)} className="arx-shares arx-donut" role="img" aria-label={model.reads()}>
      <FaceDrawing wide={wide}>
        {bit ? (
          <>
            <circle className="arx-face-edge" r={radius} strokeWidth={1} />
            <circle className="arx-face-edge" r={radius - thick} strokeWidth={1} />
          </>
        ) : (
          <circle className="arx-donut-empty" r={radius - thick / 2} strokeWidth={thick} />
        )}
        {model.places().map(({ id, from, to, color, empty }) => {
          const sweep = (to - from) * 360;
          const gap = sweep < 360 ? Math.min(tiny ? 6 : 2, sweep / 2) : 0;
          const path = arcPath(0, 0, radius - thick / 2, from * 360, from * 360 + sweep - gap);
          return (
            sweep > 0 && (
              <g key={id} style={vars(share(color))}>
                {!(bit && empty) && <path className="arx-donut-part" data-arx-empty={empty || undefined} d={path} strokeWidth={thick} />}
                {bit && <Ray angle={to * 360} from={radius - thick} to={radius} className="arx-face-edge" width={1} />}
              </g>
            )
          );
        })}
        <text className="arx-face-number" data-arx-size={size} y={named ? stage.px(-10) : 0}>
          {text}
        </text>
        {named && (
          <text className="arx-face-unit arx-label" y={stage.px(18)}>
            {label}
          </text>
        )}
      </FaceDrawing>
      <Legend model={model} />
    </div>
  );
}
export const Donut = /* @__PURE__ */ define<DonutOptions, DonutHandle, DonutModel>("donut", DonutModel, DonutView, defaults.donut);

// --- UsageBar -------------------------------------------------------------------------------------------------------------------------------

class UsageBarModel extends SharesModel<UsageBarOptions> implements UsageBarHandle {
  protected readonly what = "usage-bar";
  /** All that is used, and of how much. */
  used(): string {
    const { total } = this.options;
    const sum = this.sum();
    return total > sum ? this.onStage.word("amount_of", { amount: this.text(sum, false), all: this.text(total) }) : this.text(sum);
  }
}

const UsageBarView = ({ model }: ViewProps<UsageBarModel>): ReactNode => (
  <div {...rootProps(model)} className="arx-shares arx-usage" role="img" aria-label={model.reads()}>
    {model.labelShown() && <Head label={model.labelShown()} value={model.used()} />}
    <span className="arx-usage-bar">
      {model.places().map(
        ({ id, from, to, color, empty }) =>
          to > from && <span key={id} className="arx-usage-part" data-arx-empty={empty || undefined} data-arx-last={to >= 1 || undefined} style={vars({ ...share(color), "--from": from, "--to": to })} />,
      )}
    </span>
    <Legend model={model} />
  </div>
);
export const UsageBar = /* @__PURE__ */ define<UsageBarOptions, UsageBarHandle, UsageBarModel>("usage_bar", UsageBarModel, UsageBarView, defaults.usage_bar);

// --- StatusDot --------------------------------------------------------------------------------------------------------------------------------

class StatusDotModel extends Shown<StatusDotOptions> implements StatusDotHandle {
  override wants(): string {
    return "status";
  }
  set(text: string, tone: Tone, hollow = false): void {
    Object.assign(this.options, { text, tone, hollow });
    this.notify();
  }
  reads(): string {
    return this.options.text;
  }
}

const StatusDotView = ({ model }: ViewProps<StatusDotModel>): ReactNode => {
  const { text, tone, hollow } = model.options;
  return (
    <span {...rootProps(model)} className="arx-status">
      <span className="arx-status-mark" data-arx-tone={tone} data-arx-hollow={hollow || undefined} />
      {text && <span className="arx-line">{text}</span>}
    </span>
  );
};
export const StatusDot = /* @__PURE__ */ define<StatusDotOptions, StatusDotHandle, StatusDotModel>("status_dot", StatusDotModel, StatusDotView, defaults.status_dot);
