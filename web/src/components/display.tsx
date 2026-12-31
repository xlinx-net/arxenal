import { Fragment, type ReactNode, useLayoutEffect, useRef } from "react";
import { Control, idOr, Shown } from "../core/control.ts";
import { type Affordance, makeId, type Operation, type Result } from "../core/semantics.ts";
import { Choosing, switched, invoked } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, initials } from "../core/text.ts";
import type { CommonProps, Complete, IconName, Icon as IconSource } from "../core/types.ts";
import {
  type AlertHandle,
  type AlertOptions,
  type AvatarHandle,
  type AvatarOptions,
  type BadgeHandle,
  type BadgeOptions,
  type BreadcrumbHandle,
  type BreadcrumbOptions,
  type CardHandle,
  type CardOptions,
  type Choice,
  type DividerHandle,
  type DividerOptions,
  type EmptyHandle,
  type EmptyOptions,
  type Moment,
  type RowHandle,
  type RowOptions,
  type SectionHandle,
  type SectionOptions,
  type Size,
  type StepsHandle,
  type StepsOptions,
  type TableHandle,
  type TableOptions,
  type TextHandle,
  type TextOptions,
  type TimelineHandle,
  type TimelineOptions,
  type Tone,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { useBelow } from "../react/fits.ts";
import { GroundContext } from "../react/ground.ts";
import { Icon } from "../react/Icon.tsx";
import { SwitchDrawing } from "./controls.tsx";

// --- Badge ------------------------------------------------------------------------------------------------------------------

class BadgeModel extends Shown<BadgeOptions> implements BadgeHandle {
  override wants(): string {
    return "badge";
  }
  setText(text: string): void {
    this.options.text = text;
    this.notify();
  }
}
/** Also for a row of them. */
export const BadgeDrawing = ({ text = "", tone = "primary", variant = "solid" }: BadgeOptions): ReactNode => (
  <span className="arx-badge arx-look" data-arx-flat="" data-arx-variant={variant} data-arx-tone={tone}>
    <span className="arx-line">{text}</span>
  </span>
);
/** One that nobody named says nothing, and only decorates. */
const picture = (name: string) => (name ? { role: "img", "aria-label": name } : { "aria-hidden": true });

function BadgeView({ model }: ViewProps<BadgeModel>): ReactNode {
  const { text, tone, variant } = model.options;
  return text ? (
    <span {...rootProps(model)} className="arx-badge arx-look" data-arx-flat="" data-arx-variant={variant} data-arx-tone={tone}>
      <span className="arx-line">{text}</span>
    </span>
  ) : (
    <span {...rootProps(model)} className="arx-badge-dot" data-arx-tone={tone} {...picture(model.label())} />
  );
}
export const Badge = /* @__PURE__ */ define<BadgeOptions, BadgeHandle, BadgeModel>("badge", BadgeModel, BadgeView, defaults.badge);

// --- Avatar --------------------------------------------------------------------------------------------------------------------

class AvatarModel extends Shown<AvatarOptions> implements AvatarHandle {
  override wants(): string {
    return "avatar";
  }
  protected override ownName(): string {
    return this.options.name;
  }
  setPicture(picture: string | null): void {
    this.options.picture = picture;
    this.notify();
  }
  setDot(dot: boolean): void {
    this.options.dot = dot;
    this.notify();
  }
}

/** Also for rows and for where there is nothing. */
export function AvatarDrawing({ name = "", icon = null, picture = null, size = "medium", tone = "primary", dot = false }: AvatarOptions & { size?: Size }): ReactNode {
  return (
    <span className="arx-avatar-face" data-arx-size={size} data-arx-tone={tone}>
      {picture ? <img src={picture} alt="" draggable={false} /> : icon ? <Icon icon={icon} size={{ small: sizes.icon.small, medium: 35, large: sizes.icon.large }[size]} /> : initials(name)}
      {dot && <span className="arx-avatar-dot" />}
    </span>
  );
}
const AvatarView = ({ model }: ViewProps<AvatarModel>): ReactNode => (
  <span {...rootProps(model)} className="arx-avatar" {...picture(model.label())}>
    <AvatarDrawing {...model.options} />
  </span>
);
export const Avatar = /* @__PURE__ */ define<AvatarOptions, AvatarHandle, AvatarModel>("avatar", AvatarModel, AvatarView, defaults.avatar);

// --- Card ------------------------------------------------------------------------------------------------------------------------

class CardModel extends Control<CardOptions> implements CardHandle {
  readonly #content: { element: HTMLElement | null } = { element: null };

  override wants(): string {
    return idOr(this.options.id, this.options.title, "card");
  }
  protected override ownName(): string {
    return this.options.title || this.onStage.word("card");
  }
  override stops(): number {
    return this.options.onPress ? 1 : 0;
  }
  override activate(): void {
    this.tell(this.options.onPress);
  }
  content(): HTMLElement | null {
    return this.#content.element;
  }
  inside = (element: HTMLElement | null): void => {
    this.#content.element = element;
  };
  setText(text: string): void {
    this.options.text = text;
    this.notify();
  }
  override describe(): Affordance[] {
    return this.options.onPress ? [this.action()] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    return invoked(operation, () => this.activate());
  }
}

function CardView({ model, children }: ViewProps<CardModel>): ReactNode {
  const { title, text, icon, gap, flush, onPress } = model.options;
  const head = Boolean(title || text || icon);
  return (
    <div
      {...rootProps(model, 0)}
      className="arx-card"
      data-arx-ground="surface"
      data-arx-flush={flush || undefined}
      data-arx-width={model.width() === null ? "fill" : rootProps(model)["data-arx-width"]}
    >
      {onPress && (
        <button
          type="button"
          className="arx-card-press"
          aria-label={model.label()}
          ref={model.stopRef(0)}
          disabled={!model.enabled()}
          {...pressProps(model, () => model.tapped(0))}
        />
      )}
      {head && (
        <div className="arx-card-head">
          {icon && <Icon icon={icon} />}
          <span className="arx-card-words">
            {title && <span className="arx-line arx-card-title">{title}</span>}
            {text && <span className="arx-card-text">{text}</span>}
          </span>
        </div>
      )}
      <div className="arx-column arx-card-content" ref={model.inside} style={gap >= 0 ? { gap } : undefined}>
        <GroundContext value="surface">{children}</GroundContext>
      </div>
    </div>
  );
}
export const Card = /* @__PURE__ */ define<CardOptions, CardHandle, CardModel>("card", CardModel, CardView, defaults.card);

// --- Row and Section -----------------------------------------------------------------------------------------------------------------

class RowModel extends Control<RowOptions> implements RowHandle {
  override wants(): string {
    return idOr(this.options.id, this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  switches(): boolean {
    return this.options.trailing === "switch" || this.options.trailing === "check";
  }
  override stops(): number {
    return this.switches() || this.options.onPress ? 1 : 0;
  }
  setValue(value: string): void {
    this.options.value = value;
    this.notify();
  }
  setDetail(detail: string): void {
    this.options.detail = detail;
    this.notify();
  }
  on(): boolean {
    return this.options.on;
  }
  setOn(on: boolean): void {
    if (on !== this.options.on) {
      this.options.on = on;
      this.changed();
    }
  }
  override activate(): void {
    if (this.switches()) {
      this.setOn(!this.options.on);
      this.tell(this.options.onChange, this.options.on);
    } else {
      this.tell(this.options.onPress);
    }
  }
  override describe(): Affordance[] {
    return this.switches() ? [this.toggle(this.options.on)] : this.options.onPress ? [this.action()] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    if (!this.switches()) {
      return invoked(operation, () => this.activate());
    }
    return switched(operation, this.options.on, () => this.activate());
  }
}

/** So that a value without spaces is broken after one of its signs. */
const signs = sizes.signs.replace(/[^\w]/g, "\\$&");
const pieces = new RegExp(`[^${signs}]*[${signs}]|[^${signs}]+$`, "g");
export const afterSigns = (value: string): ReactNode =>
  (value.match(pieces) ?? [value]).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ));

function RowView({ model }: ViewProps<RowModel>): ReactNode {
  const { detail, value, icon, avatar, tone, trailing, on } = model.options;
  const room = useRef<HTMLSpanElement>(null);
  const below = useBelow(model.onStage, room, model.labelShown(), value);
  const inside = (
    <>
      {avatar ? <AvatarDrawing name={avatar} tone={tone} size="small" /> : icon && <Icon icon={icon} />}
      <span ref={room} className="arx-row-room">
        <span className="arx-row-words">
          <Changed model={model} />
          <span className="arx-row-label">{model.labelShown()}</span>
          {below && (
            <span className="arx-row-value" data-arx-below="">
              {afterSigns(value)}
            </span>
          )}
          {detail && <span className="arx-row-detail">{detail}</span>}
        </span>
        {value && !below && <span className="arx-row-value">{value}</span>}
      </span>
      {trailing === "switch" && <SwitchDrawing on={on} />}
      {(trailing === "check" || trailing === "chevron") && (
        <span className="arx-row-end" data-arx-check={trailing === "check" || undefined}>
          {(trailing === "chevron" || on) && <Icon icon={trailing === "check" ? "check" : "chevron_right"} size={sizes.icon.small} weight={trailing === "check" ? 1.4 : 1} />}
        </span>
      )}
    </>
  );
  if (model.stops() === 0) {
    return (
      <div {...rootProps(model)} className="arx-row" data-arx-tone={tone}>
        {inside}
      </div>
    );
  }
  return (
    <button
      type="button"
      {...rootProps(model, 0, true)}
      className="arx-row"
      data-arx-tone={tone}
      role={trailing === "switch" ? "switch" : trailing === "check" ? "checkbox" : undefined}
      aria-checked={model.switches() ? on : undefined}
      aria-label={model.heardName()}
      disabled={!model.enabled()}
      {...pressProps(model, () => model.tapped(0))}
    >
      {inside}
    </button>
  );
}
export const Row = /* @__PURE__ */ define<RowOptions, RowHandle, RowModel>("row", RowModel, RowView, defaults.row, begins.row);

class SectionModel extends Shown<SectionOptions> implements SectionHandle {
  override wants(): string {
    return "section";
  }
  protected override ownName(): string {
    return this.options.label;
  }
  setValue(value: string): void {
    this.options.value = value;
    this.notify();
  }
}
const SectionView = ({ model }: ViewProps<SectionModel>): ReactNode => (
  <div {...rootProps(model)} className="arx-section">
    <h3 className="arx-line arx-label">{model.labelShown()}</h3>
    {model.options.value && <span>{model.options.value}</span>}
  </div>
);
export const Section = /* @__PURE__ */ define<SectionOptions, SectionHandle, SectionModel>("section", SectionModel, SectionView, defaults.section);

// --- Divider and Text -------------------------------------------------------------------------------------------------------------------

class DividerModel extends Shown<DividerOptions> implements DividerHandle {
  override wants(): string {
    return "divider";
  }
  protected override ownName(): string {
    return this.options.label;
  }
}
const DividerView = ({ model }: ViewProps<DividerModel>): ReactNode => (
  <div {...rootProps(model)} className="arx-divider" role="separator" aria-label={model.label() || undefined}>
    {model.labelShown() && <span className="arx-label">{model.labelShown()}</span>}
  </div>
);
export const Divider = /* @__PURE__ */ define<DividerOptions, DividerHandle, DividerModel>("divider", DividerModel, DividerView, defaults.divider);

class TextModel extends Shown<TextOptions> implements TextHandle {
  override wants(): string {
    return "text";
  }
  setText(text: string): void {
    this.options.text = text;
    this.notify();
  }
  setMaxLines(lines: number): void {
    this.options.maxLines = lines;
    this.notify();
  }
  lines(): number {
    const { element } = this;
    const high = element ? Number.parseFloat(getComputedStyle(element).lineHeight) : Number.NaN;
    return element && high > 0 ? Math.round(element.clientHeight / high) : 0;
  }
}
function TextView({ model }: ViewProps<TextModel>): ReactNode {
  const { text, muted, title, align, maxLines } = model.options;
  const Tag = title ? "h2" : "p";
  const root = rootProps(model);
  return (
    <Tag
      {...root}
      className="arx-text"
      data-arx-title={title || undefined}
      data-arx-muted={muted || undefined}
      data-arx-cut={maxLines > 0 || undefined}
      style={{ ...root.style, textAlign: align, ...(maxLines > 0 ? { WebkitLineClamp: maxLines } : {}) }}
    >
      {text}
    </Tag>
  );
}
export const Text = /* @__PURE__ */ define<TextOptions, TextHandle, TextModel>("text", TextModel, TextView, defaults.text);

// --- Alert --------------------------------------------------------------------------------------------------------------------------------

/** The icon that fits a tone. */
export const iconOf = (tone: Tone): IconName => (tone === "success" ? "check" : tone === "warning" || tone === "danger" ? "warning" : "info");

class AlertModel extends Control<AlertOptions> implements AlertHandle {
  override wants(): string {
    return this.options.id || ["close", makeId(this.options.title)].filter(Boolean).join("-");
  }
  protected override ownName(): string {
    const { title } = this.options;
    return title ? this.onStage.word("close_it", { title }) : this.onStage.word("close");
  }
  override stops(): number {
    return this.options.canClose ? 1 : 0;
  }
  override activate(): void {
    if (this.hidden()) {
      return; // It was closed already
    }
    this.over = true;
    this.setHidden(true); // First, as the app may say something else because of it
    this.tell(this.options.onClose);
  }
  protected override says({ title, text }: Complete<AlertOptions>): readonly string[] {
    return [title, text];
  }
  protected override comeBack(): void {
    this.setHidden(this.appHides());
  }
  /** Says something else. If a person closed it, it is there again. */
  set(title: string, text: string): void {
    Object.assign(this.options, { title, text });
    if (this.over) {
      this.over = false;
      this.comeBack();
    }
    this.changed();
  }
  override describe(): Affordance[] {
    return this.options.canClose ? [this.action()] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    return invoked(operation, () => this.activate());
  }
}

function AlertView({ model }: ViewProps<AlertModel>): ReactNode {
  const { title, text, tone, icon, canClose } = model.options;
  return (
    <div {...rootProps(model)} className="arx-alert" data-arx-tone={tone} role={tone === "danger" || tone === "warning" ? "alert" : "status"}>
      <Icon icon={icon ?? iconOf(tone)} weight={1.2} />
      <span className="arx-alert-words">
        {title && <span className="arx-line arx-alert-title">{title}</span>}
        {text && <span className="arx-alert-text">{text}</span>}
      </span>
      {canClose && (
        <button
          type="button"
          className="arx-alert-close"
          aria-label={model.label()}
          ref={model.stopRef(0)}
          disabled={!model.enabled()}
          data-arx-mark={model.dialMark(0)}
          {...pressProps(model, () => model.tapped(0))}
        >
          <Icon icon="cross" size={21} />
        </button>
      )}
    </div>
  );
}
export const Alert = /* @__PURE__ */ define<AlertOptions, AlertHandle, AlertModel>("alert", AlertModel, AlertView, defaults.alert);

// --- Empty ----------------------------------------------------------------------------------------------------------------------------------

class EmptyModel extends Control<EmptyOptions> implements EmptyHandle {
  override wants(): string {
    return idOr("", this.options.action, "empty");
  }
  protected override ownName(): string {
    return this.options.action;
  }
  override stops(): number {
    return this.options.action ? 1 : 0;
  }
  protected override takes(key: keyof EmptyOptions, value: Complete<EmptyOptions>[keyof EmptyOptions]): boolean {
    if (key === "action" && !this.options.action) {
      this.options.action = value as string;
      this.onStage.rename(this); // There was nothing to have an id before
      return true;
    }
    return false;
  }
  override activate(): void {
    this.tell(this.options.onAction);
  }
  override describe(): Affordance[] {
    return this.options.action ? [this.action()] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    return invoked(operation, () => this.activate());
  }
  reads(): string {
    return this.onStage.sentences(this.options.title, this.options.text);
  }
}
function EmptyView({ model }: ViewProps<EmptyModel>): ReactNode {
  const { icon, title, text, action } = model.options;
  return (
    <div {...rootProps(model)} className="arx-empty">
      {icon && <AvatarDrawing icon={icon} tone="neutral" size="large" />}
      <span className="arx-empty-title arx-line">{title}</span>
      {text && <span className="arx-empty-text">{text}</span>}
      {action && (
        <button
          type="button"
          className="arx-button arx-look"
          data-arx-variant="solid"
          data-arx-tone="primary"
          data-arx-size="medium"
          data-arx-mark={model.dialMark(0)}
          ref={model.stopRef(0)}
          disabled={!model.enabled()}
          aria-label={model.heardName()}
          {...pressProps(model, () => model.tapped(0))}
        >
          <span className="arx-face">
            <span className="arx-line">{model.labelShown()}</span>
          </span>
        </button>
      )}
    </div>
  );
}
export const Empty = /* @__PURE__ */ define<EmptyOptions, EmptyHandle, EmptyModel>("empty", EmptyModel, EmptyView, defaults.empty);

// --- Timeline and Steps ------------------------------------------------------------------------------------------------------------------------

class TimelineModel extends Shown<TimelineOptions> implements TimelineHandle {
  override wants(): string {
    return "timeline";
  }
  set(moments: Moment[]): void {
    this.options.moments = moments;
    this.notify();
  }
}
const TimelineView = ({ model }: ViewProps<TimelineModel>): ReactNode => (
  <ol {...rootProps(model)} className="arx-timeline">
    {model.options.moments.map(({ title = "", detail = "", time = "", tone = "primary", done = true }, i) => (
      <li key={i} data-arx-tone={tone} data-arx-done={done || undefined}>
        <span className="arx-timeline-dot" />
        <span className="arx-line arx-timeline-title">{title}</span>
        {time && <time>{time}</time>}
        {detail && <span className="arx-line arx-timeline-detail">{detail}</span>}
      </li>
    ))}
  </ol>
);
export const Timeline = /* @__PURE__ */ define<TimelineOptions, TimelineHandle, TimelineModel>("timeline", TimelineModel, TimelineView, defaults.timeline);

class StepsModel extends Shown<StepsOptions> implements StepsHandle {
  override wants(): string {
    return "steps";
  }
  set(now: number): void {
    this.options.now = clamp(0, now, this.options.steps.length);
    this.notify();
  }
  now(): number {
    return clamp(0, this.options.now || 0, this.options.steps.length);
  }
}
function StepsView({ model }: ViewProps<StepsModel>): ReactNode {
  const { steps } = model.options;
  const now = model.now();
  return (
    <ol {...rootProps(model)} className="arx-steps">
      {steps.map((name, i) => (
        <li key={i} data-arx-step={i < now ? "done" : i === now ? "here" : "next"} aria-current={i === now ? "step" : undefined}>
          <span className="arx-step-mark">{i < now ? <Icon icon="check" size={24} weight={1.4} /> : i + 1}</span>
          <span className="arx-line arx-step-name">{name}</span>
        </li>
      ))}
    </ol>
  );
}
export const Steps = /* @__PURE__ */ define<StepsOptions, StepsHandle, StepsModel>("steps", StepsModel, StepsView, defaults.steps);

// --- Breadcrumb -----------------------------------------------------------------------------------------------------------------------------------

class BreadcrumbModel extends Choosing<BreadcrumbOptions> implements BreadcrumbHandle {
  constructor(stage: StageCore, options: Complete<BreadcrumbOptions>, common: CommonProps) {
    super(stage, options, common, -1);
  }
  /** It says where somebody is, and sets nothing. */
  protected override setsOne(): boolean {
    return false;
  }
  protected override given(): readonly Choice[] {
    return this.options.path;
  }
  protected override give(choices: Choice[]): void {
    this.options.path = choices;
  }
  override wants(): string {
    return idOr("", this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override stops(): number {
    return Math.max(0, this.choices().length - 1); // The last part is here
  }
  protected override told(index: number): void {
    this.tell(this.options.onChange, index);
  }
  override stopReached(stop: number): void {
    this.stopElement(stop)?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }
  onChange(told: ((index: number) => void) | null): void {
    this.options.onChange = told;
  }
}

function BreadcrumbView({ model }: ViewProps<BreadcrumbModel>): ReactNode {
  const parts = model.choices();
  const list = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    if (list.current) {
      list.current.scrollLeft = list.current.scrollWidth; // What doesn't fit is the start
    }
  }, [parts]);
  const words = (choice: Required<Choice>) => (choice.icon ? <Icon icon={choice.icon as IconSource} size={sizes.icon.small} /> : choice.label);
  return (
    <nav {...rootProps(model)} className="arx-breadcrumb" aria-label={model.label() || undefined}>
      <ol ref={list} tabIndex={-1}>
        {parts.map((choice, i) => (
          <li key={choice.id}>
            {i < parts.length - 1 ? (
              <>
                <button
                  type="button"
                  ref={model.stopRef(i)}
                  aria-label={choice.icon ? choice.label || choice.id : undefined}
                  disabled={!model.enabled()}
                  data-arx-mark={model.dialMark(i)}
                  {...pressProps(model, () => model.tapped(i))}
                >
                  {words(choice)}
                </button>
                <Icon icon="chevron_right" size={18} />
              </>
            ) : (
              <span aria-current="page">{words(choice)}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
export const Breadcrumb = /* @__PURE__ */ define<BreadcrumbOptions, BreadcrumbHandle, BreadcrumbModel>("breadcrumb", BreadcrumbModel, BreadcrumbView, defaults.breadcrumb);

// --- Table ------------------------------------------------------------------------------------------------------------------------------------------

class TableModel extends Shown<TableOptions> implements TableHandle {
  override wants(): string {
    return "table";
  }
  setRows(rows: string[][]): void {
    this.options.rows = rows;
    this.notify();
  }
}
function TableView({ model }: ViewProps<TableModel>): ReactNode {
  const { head, rows, align } = model.options;
  const count = Math.max(head.length, ...rows.map((row) => row.length));
  const columns = Array.from({ length: count }, (_, i) => i);
  const side = (i: number) => ({ textAlign: align[i] ?? "left" });
  return (
    <div {...rootProps(model)} className="arx-table">
      <table>
        {head.length > 0 && (
          <thead>
            <tr>
              {columns.map((i) => (
                <th key={i} scope="col" className="arx-label" style={side(i)}>
                  {head[i]}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, y) => (
            <tr key={y}>
              {columns.map((i) => (
                <td key={i} style={side(i)}>
                  {row[i]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export const Table = /* @__PURE__ */ define<TableOptions, TableHandle, TableModel>("table", TableModel, TableView, defaults.table);
