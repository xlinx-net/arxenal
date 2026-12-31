import type { MouseEvent, ReactNode } from "react";
import { Control, type Touch } from "../core/control.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import { clamp, clockText } from "../core/text.ts";
import { freeWidth } from "../core/theme.ts";
import type { Complete } from "../core/types.ts";
import {
  type NowPlayingHandle,
  type NowPlayingOptions,
  type TransportHandle,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { ArcTrack, NativeRange, polar, Track, useDrag, vars } from "../react/parts.tsx";
import { Transport } from "./transport.tsx";

// --- NowPlaying ----------------------------------------------------------------------------------------------------------------------

const EDGE = 14; // From the ring to the edge of a round screen

class NowPlayingModel extends Control<NowPlayingOptions> implements NowPlayingHandle {
  buttons: TransportHandle | null = null;
  still = false;

  override wants(): string {
    return `${this.options.transport.id ?? defaults.transport.id}-position`;
  }
  protected override ownName(): string {
    return this.onStage.word("position");
  }
  override stops(): number {
    return this.options.onSeek && this.seconds() > 0 ? 1 : 0;
  }
  /** How long it is. What has no end, such as radio, has no position either. */
  seconds(): number {
    const { seconds } = this.options;
    return Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  }
  /** Where it is, never beyond its end. What the app said is kept, as it may say only later how long it is. */
  position(): number {
    const { at } = this.options;
    return Number.isNaN(at) ? 0 : clamp(0, at, this.seconds());
  }
  protected override takes(key: keyof NowPlayingOptions, value: Complete<NowPlayingOptions>[keyof NowPlayingOptions]): boolean {
    if (key !== "at") {
      return false;
    }
    if (!Object.is(value, this.options.at) || this.hasFinger()) {
      this.setAt(value as number);
    }
    return true;
  }
  override holds(): boolean {
    return true;
  }
  override arrow(arrow: "left" | "right" | "up" | "down"): number {
    return arrow === "right" || arrow === "up" ? 1 : -1;
  }
  setTrack(title: string, artist: string, seconds: number, picture: string | null = null): void {
    Object.assign(this.options, { title, artist, seconds, picture, at: 0 });
    this.outdated();
    this.still = false;
    this.changed();
  }
  setAt(at: number): void {
    if (this.waitsFor("", () => this.setAt(at))) {
      return; // Who seeks isn't pulled back by what plays meanwhile
    }
    this.options.at = at;
    this.still = false; // It goes on by itself, and not under a finger
    this.changed();
  }
  setPlaying(playing: boolean): void {
    this.buttons?.setPlaying(playing);
  }
  put(at: number, glide = true): void {
    const next = clamp(0, at, this.seconds());
    if (this.stops() > 0 && next !== this.position()) {
      this.options.at = next;
      this.still = !glide;
      this.outdated();
      this.changed();
      this.tell(this.options.onSeek, next);
    }
  }
  override turned(steps: number): void {
    this.put(this.position() + steps * 5);
  }
  /** Where the ring starts: at the top, or beside what the system has there. */
  start(): number {
    const { width, height, insetTop } = this.onStage.metrics;
    const radius = width / 2 - this.onStage.px(EDGE);
    const up = height / 2 - insetTop;
    return up >= radius || up <= 0 ? 0 : (Math.atan2(Math.sqrt(radius * radius - up * up), up) * 180) / Math.PI + 2;
  }
  at(x: number, y: number): number | null {
    const { element } = this;
    const seconds = this.seconds();
    if (!element || this.stops() === 0) {
      return null;
    }
    if (!this.onStage.metrics.round) {
      const line = element.querySelector(".arx-track")?.getBoundingClientRect();
      const near = this.onStage.px(25);
      return line?.width && y >= line.top - near && y < line.bottom + near ? (seconds * (x - line.left)) / line.width : null;
    }
    const box = element.getBoundingClientRect();
    const { angle, away, middle } = polar(box, x, y);
    if (!box.width || away < middle - this.onStage.px(56)) {
      return null;
    }
    const start = this.start();
    return seconds * clamp(0, ((angle < 0 ? angle + 360 : angle) - start) / (360 - 2 * start), 1);
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag" || this.at(touch.x - touch.dx, touch.y - touch.dy) === null) {
      return false;
    }
    const at = this.takeDial(0, true) ? this.at(touch.x, touch.y) : null;
    if (at !== null && Math.abs(at - this.position()) < this.seconds() / 2) {
      this.fingerHas();
      this.put(at, false); // Not over the top from the end to the start
    }
    return true;
  }
  pressedAt(event: MouseEvent): void {
    const at = event.detail === 0 ? null : this.at(event.clientX, event.clientY);
    if (at === null || !this.usable()) {
      this.onStage.tappedBeside();
      return;
    }
    if (this.takeDial(0, true)) {
      this.put(at);
    }
  }
  override describe(): Affordance[] {
    return this.stops() ? [this.range(this.position(), 0, this.seconds(), 5, { unit: "s", passing: true })] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    if (operation.op === "nudge") {
      return this.hasTold(() => this.turned(operation.delta)) ? "done" : "no_effect";
    }
    if (operation.op !== "set") {
      return "unsupported";
    }
    if (operation.option || typeof operation.value !== "number" || !Number.isFinite(operation.value)) {
      return "bad_arguments";
    }
    this.put(operation.value);
    return "done";
  }
}

function NowPlayingView({ model }: ViewProps<NowPlayingModel>): ReactNode {
  const { title, artist, picture, transport } = model.options;
  const [seconds, at] = [model.seconds(), model.position()];
  const { metrics, skin } = model.onStage;
  const { round, scale, width, height, tiny } = metrics;
  const call = (role: "onPrevious" | "onNext") => transport[role] && (() => model.options.transport[role]?.()); // As the app drew it last
  const done = seconds > 0 ? at / seconds : 0;
  const wide = Math.min(skin.track_width, 12);
  const start = model.start();
  const [w, h] = [width / scale, height / scale];
  const radius = w / 2 - EDGE;
  const text = `${clockText(at)} / ${clockText(seconds)}`;
  const middle = height / 2;
  const room = round ? freeWidth(metrics, middle - 40 * scale, middle + 40 * scale) - 110 * scale : width - 44 * scale;
  return (
    <div {...rootProps(model)} className="arx-playing" role="group" aria-label={title || undefined} style={vars({ "--room": `${room}px` })} {...pressProps(model, (event) => model.pressedAt(event))} {...useDrag(model)}>
      {model.stops() > 0 && (
        <>
          <span className="arx-playing-mark" data-arx-mark={model.dialMark(0)} />
          <NativeRange
            model={model}
            label={model.label()}
            value={at}
            min={0}
            max={seconds}
            step={1}
            text={text}
            onSet={(value) => model.put(value)}
          />
        </>
      )}
      {seconds > 0 && round && (
        <svg className="arx-playing-ring" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
          <ArcTrack cx={w / 2} cy={h / 2} radius={radius} width={wide} start={start} sweep={360 - 2 * start} to={done} kind={skin.track} still={model.still} />
          <circle className="arx-arc-reach" cx={w / 2} cy={h / 2} r={w / 2 - 28} strokeWidth={56} />
          {model.stops() > 0 && (
            <g className="arx-arc-thumb" data-arx-gliding={model.still ? undefined : ""} style={{ transform: `rotate(${start + (360 - 2 * start) * done}deg)` }}>
              <circle className="arx-playing-dot" cx={w / 2} cy={h / 2 - radius + wide / 2} r={wide / 2 + 5} />
            </g>
          )}
        </svg>
      )}
      {seconds > 0 && !round && (
        <span className="arx-playing-line">
          <Track to={done} still={model.still} />
        </span>
      )}
      {!tiny && <span className="arx-playing-cover">{picture ? <img src={picture} alt="" draggable={false} /> : <Icon icon="music" size={53} />}</span>}
      <span className="arx-playing-title arx-line">{title}</span>
      <span className="arx-playing-artist arx-line">{artist}</span>
      <span className="arx-playing-buttons">
        {/* What a sequencer has besides has no room here */}
        <Transport
          aria-label={title || undefined}
          id={transport.id}
          playing={transport.playing}
          defaultPlaying={transport.defaultPlaying}
          onPrevious={call("onPrevious")}
          onNext={call("onNext")}
          onPlay={(playing, by) => model.options.transport.onPlay?.(playing, by)}
          disabled={!model.enabled()}
          ref={(handle) => {
            model.buttons = handle;
          }}
        />
      </span>
      {seconds > 0 && !tiny && (
        <span className="arx-playing-time" aria-hidden="true">
          {text}
        </span>
      )}
      {/* What is offered to others comes after the buttons */}
      <span
        hidden
        ref={(element) => {
          model.anchor = element;
        }}
      />
    </div>
  );
}
export const NowPlaying = /* @__PURE__ */ define<NowPlayingOptions, NowPlayingHandle, NowPlayingModel>("now_playing", NowPlayingModel, NowPlayingView, defaults.now_playing, begins.now_playing);
