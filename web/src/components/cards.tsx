// Playing cards, drawn from shapes: one, those that somebody holds, and a pile. A suit is told by its shape, and never by a colour alone. Which card lies face down is told
// to nobody: it isn't drawn, it is in no attribute, no name, no id and no key, and the registry doesn't have it. No card moves by itself, and the rules are the app's.
import type { CSSProperties, ReactNode } from "react";
import { Control, idOr } from "../core/control.ts";
import type { Reason } from "../core/reasons.ts";
import { type Affordance, idsOf, type Operation, type Result } from "../core/semantics.ts";
import { invoked, movedTo } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import type { WordId } from "../core/words.ts";
import { type CardFace, parseCard, signPlaces, signsOf, type Suit } from "../decks.ts";
import {
  type CardHandHandle,
  type CardHandOptions,
  type CardPileHandle,
  type CardPileOptions,
  type HandCard,
  type PlayingCardHandle,
  type PlayingCardOptions,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { useUnits } from "../react/ground.ts";
import { Icon } from "../react/Icon.tsx";
import { vars } from "../react/parts.tsx";
import { Head } from "./values.tsx";

/** What a card is called: "Queen of hearts". For what is no card that it is none. */
export function cardName(stage: StageCore, code: string): string {
  const face = parseCard(code);
  if (!face) {
    return stage.word("card_none");
  }
  return face.suit ? stage.word("card_name", { rank: stage.word(`rank_${face.rank}` as WordId), suit: stage.word(`suit_${face.suit}`) }) : stage.word(face.red ? "card_joker_red" : "card_joker");
}
/**
 * Whether it is a card that shows its back. That needs no code: whoever passes a hand on takes the code of one that lies face down away (180), and it is a card all the same.
 * Only a code that nothing has is a place for one, and so is none at all that lies face up.
 */
const isBack = (code: string, faceUp: boolean): boolean => !faceUp && (code === "" || parseCard(code) !== null);
/** The same, with whether it can be seen. One that lies face down is called that, and nothing more. */
const cardWords = (stage: StageCore, code: string, faceUp: boolean): string =>
  isBack(code, faceUp) ? stage.word("card_down") : !parseCard(code) ? stage.word("card_none") : stage.word("card_up", { card: cardName(stage, code) });

/** How wide one is, in pixels, as a length for the stylesheet. */
const wideOf = (size: number): string | undefined => (size > 0 ? `${size}px` : undefined);
/** 7 to 5. */
const HIGH = 7 / 5;

// --- Drawing -------------------------------------------------------------------------------------------------------------------------------------

/** Within a square of 1 around the middle. */
const suitPaths: Readonly<Record<Suit, string>> = {
  hearts: "M0 .5C-.16 .3-.48 .1-.48-.2A.25 .25 0 0 1 0-.3A.25 .25 0 0 1 .48-.2C.48 .1 .16 .3 0 .5Z",
  diamonds: "M0-.52L.4 0L0 .52L-.4 0Z",
  spades: "M0-.5C-.16-.3-.46-.1-.46 .17A.235 .235 0 0 0-.06 .3L-.2 .5H.2L.06 .3A.235 .235 0 0 0 .46 .17C.46-.1 .16-.3 0-.5Z",
  clubs: "M0-.5A.24 .24 0 0 1 .19-.115A.24 .24 0 1 1 .06 .24L.2 .5H-.2L-.06 .24A.24 .24 0 1 1-.19-.115A.24 .24 0 0 1 0-.5Z",
};
/** In seven rows of seven, for the few pixels of a tiny screen: the red ones are hollow. */
const tinySuits: Readonly<Record<Suit, readonly number[]>> = {
  spades: [0x08, 0x1c, 0x3e, 0x7f, 0x6b, 0x08, 0x1c],
  hearts: [0x36, 0x49, 0x41, 0x41, 0x22, 0x14, 0x08],
  diamonds: [0x08, 0x14, 0x22, 0x41, 0x22, 0x14, 0x08],
  clubs: [0x1c, 0x1c, 0x6b, 0x7f, 0x6b, 0x08, 0x1c],
};
const STAR = Array.from({ length: 10 }, (_, i) => {
  const [far, angle] = [i % 2 ? 0.42 : 1, (i * Math.PI) / 5];
  return `${(Math.sin(angle) * far).toFixed(3)} ${(-Math.cos(angle) * far).toFixed(3)}`;
}).join("L");

/** A card is 100 wide and 140 high here. */
const [W, H] = [100, 100 * HIGH];
const at = (x: number, y: number, size: number, turned = false) => `translate(${+(x * W).toFixed(2)} ${+(y * H).toFixed(2)})${turned ? " rotate(180)" : ""} scale(${size})`;
const Sign = ({ suit, x, y, size, turned = false }: { suit: Suit; x: number; y: number; size: number; turned?: boolean }): ReactNode => <path className="arx-card-sign" d={suitPaths[suit]} transform={at(x, y, size, turned)} />;

/** Half of a figure, from the middle of the card up: a head with what it wears. The other half is the same, turned around. */
function HalfFigure({ rank }: { rank: "jack" | "queen" | "king" }): ReactNode {
  return (
    <>
      <path d="M-21 0L0 -23.8L21 0V.1H-21ZM-21 -3.5H21V0H-21Z" />
      <circle cy={-20.3} r={9} />
      <circle className="arx-card-pale" cy={-20.3} r={6.8} />
      {rank === "king" && <path d="M-11.5 -27.3H11.5V-31.5H-11.5ZM-12.2 -31L-10.4 -38.5L-3.8 -31ZM-4.2 -31L0 -41.3L4.2 -31ZM3.8 -31L10.4 -38.5L12.2 -31ZM-6 -17.5H6L0 -10.5Z" />}
      {rank === "queen" && (
        <>
          <path d="M-10 -27.3H10V-30.1H-10Z" />
          {[-9, -4.5, 0, 4.5, 9].map((x) => (
            <circle key={x} cx={x} cy={-33.6 + Math.abs(x) * 0.17} r={2.4} />
          ))}
          {[-10, 10].map((x) => (
            <g key={x}>
              <circle cx={x} cy={-16.8} r={3.4} />
              <circle cx={x * 1.05} cy={-11.9} r={3} />
            </g>
          ))}
        </>
      )}
      {rank === "jack" && (
        <>
          <path d="M-11.5 -26.6H11.5V-31.5H-11.5ZM3 -30.1L17 -40.6L9 -30.1Z" />
          <circle cx={-9} cy={-29} r={3} />
        </>
      )}
    </>
  );
}

function Face({ stage, face }: { stage: StageCore; face: CardFace }): ReactNode {
  const { rank, suit } = face;
  const { indexX, indexY, indexSuit, left, right, top, low } = signPlaces;
  if (!suit) {
    return (
      <>
        <path className="arx-card-sign" d={`M${STAR}Z`} transform={at(indexX, indexY, 10)} />
        <path className="arx-card-sign" d={`M${STAR}Z`} transform={at(1 - indexX, 1 - indexY, 10, true)} />
        <g transform="translate(50 70)">
          <path className="arx-card-half" d="M-14.9 11.2L0 -27.3L14.9 11.2Z" />
          <path d="M-26 11.2L-32.2 -13.6L0 11.2L32.2 -13.6L26 11.2V19.8H-26Z" />
          <circle cx={-32.2} cy={-14.9} r={4.65} />
          <circle cx={32.2} cy={-14.9} r={4.65} />
          <circle cy={-28.5} r={4.65} />
        </g>
      </>
    );
  }
  const letter = /^\d/.test(rank) ? rank : stage.word(`rank_short_${rank}` as WordId);
  const figure = rank === "jack" || rank === "queen" || rank === "king" ? rank : null;
  return (
    <>
      {/* The corners, each the right way up for who sits there */}
      {[false, true].map((turned) => (
        <g key={String(turned)} transform={turned ? `rotate(180 ${W / 2} ${H / 2})` : undefined}>
          <text className="arx-card-letter" x={indexX * W} y={indexY * H} textAnchor="middle" dominantBaseline="central">
            {letter}
          </text>
          <Sign suit={suit} x={indexX} y={indexSuit} size={14.5} />
        </g>
      ))}
      {figure ? (
        <>
          <rect className="arx-card-frame" x={24} y={12.6} width={52} height={114.8} />
          {[false, true].map((turned) => (
            <g key={String(turned)} transform={turned ? `rotate(180 ${W / 2} ${H / 2})` : undefined}>
              <Sign suit={suit} x={0.34} y={0.165} size={14} />
              <g transform="translate(50 70)">
                <HalfFigure rank={figure} />
              </g>
            </g>
          ))}
          <path className="arx-card-seam" d="M24 70H76" />
        </>
      ) : (
        signsOf(rank).map((one, i) => <Sign key={i} suit={suit} x={left + one.x * (right - left)} y={top + one.y * (low - top)} size={rank === "ace" ? 42 : 18.5} turned={one.turned} />)
      )}
    </>
  );
}

/** The back: a field in the skin's colour, with a lattice, the same whichever way it lies. It knows nothing of what is on the other side. */
function Back({ tiny }: { tiny: boolean }): ReactNode {
  const [across, down, inset] = tiny ? [2, 3, 10] : [4, 6, 7];
  const [wide, high] = [(W - 2 * inset) / across, (H - 2 * inset) / down];
  const [dx, dy] = [wide * (tiny ? 0.25 : 0.34), high * (tiny ? 0.22 : 0.34)];
  return (
    <>
      <rect className="arx-card-back" x={inset} y={inset} width={W - 2 * inset} height={H - 2 * inset} />
      <path
        className="arx-card-lattice"
        d={Array.from({ length: across * down }, (_, i) => {
          const [x, y] = [inset + ((i % across) + 0.5) * wide, inset + (Math.floor(i / across) + 0.5) * high];
          return tiny ? `M${x - dx} ${y - dy}h${2 * dx}v${2 * dy}h${-2 * dx}Z` : `M${x} ${(y - dy).toFixed(2)}l${dx.toFixed(2)} ${dy.toFixed(2)}l${(-dx).toFixed(2)} ${dy.toFixed(2)}l${(-dx).toFixed(2)} ${(-dy).toFixed(2)}Z`;
        }).join("")}
      />
    </>
  );
}

/** A letter and a sign are all that fits on a tiny screen, in whole pixels. */
function TinyFace({ stage, face }: { stage: StageCore; face: CardFace }): ReactNode {
  const { suit, rank } = face;
  return (
    <span className="arx-card-tiny">
      {suit ? (
        <>
          <span>{/^\d/.test(rank) ? rank : stage.word(`rank_short_${rank}` as WordId)}</span>
          <svg className="arx-drawing" viewBox="0 0 7 7" shapeRendering="crispEdges">
            {tinySuits[suit].flatMap((row, y) => Array.from({ length: 7 }, (_, x) => (row >> (6 - x)) & 1 && <rect key={`${x} ${y}`} x={x} y={y} width={1} height={1} />))}
          </svg>
        </>
      ) : (
        <Icon icon="star" size={11 / stage.metrics.scale} />
      )}
    </span>
  );
}

/**
 * One card as it is drawn. `code`: null for one that nobody may know. Whoever draws one that lies face down hands in null, so that what it is never gets any nearer to the
 * page than that. An empty one is a place for a card.
 */
export function CardDrawing({ stage, code }: { stage: StageCore; code: string | null }): ReactNode {
  const { tiny } = stage.metrics;
  const face = code === null ? null : parseCard(code);
  const is = code === null ? "down" : face ? "up" : "none";
  return (
    <span className="arx-card-face" aria-hidden="true" data-arx-is={is} data-arx-red={face?.red || undefined}>
      {is === "none" ? null : tiny && face ? (
        <TinyFace stage={stage} face={face} />
      ) : (
        <svg className="arx-drawing" viewBox={`0 0 ${W} ${H}`}>{face ? <Face stage={stage} face={face} /> : <Back tiny={tiny} />}</svg>
      )}
    </span>
  );
}
/** What may be drawn of it: its code if it can be seen, and null if not. A code that nothing has is a place for one, whichever way it lies. */
const seen = (code: string, faceUp: boolean): string | null => (isBack(code, faceUp) ? null : code);

// --- PlayingCard ---------------------------------------------------------------------------------------------------------------------------------

class PlayingCardModel extends Control<PlayingCardOptions> implements PlayingCardHandle {
  override wants(): string {
    return idOr(this.options.id, this.options.label, "card");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override stops(): number {
    return this.options.onPress ? 1 : 0;
  }
  setCard(card: string, faceUp: boolean): void {
    if (card !== this.options.card || faceUp !== this.options.faceUp) {
      Object.assign(this.options, { card, faceUp });
      this.changed();
    }
  }
  card(): string {
    return this.options.card;
  }
  faceUp(): boolean {
    return this.options.faceUp;
  }
  override activate(): void {
    this.tell(this.options.onPress);
  }
  reads(): string {
    const value = cardWords(this.onStage, this.options.card, this.options.faceUp);
    return this.label() ? this.onStage.word("label_and_value", { label: this.label(), value }) : value;
  }
  override describe(): Affordance[] {
    return this.options.onPress ? [this.action({ label: this.reads() })] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    return invoked(operation, () => this.activate());
  }
}

function PlayingCardView({ model }: ViewProps<PlayingCardModel>): ReactNode {
  const { card, faceUp, size, onPress } = model.options;
  const drawing = <CardDrawing stage={model.onStage} code={seen(card, faceUp)} />;
  const style = vars({ "--wide": wideOf(size) });
  return onPress ? (
    <button type="button" {...rootProps(model, 0, true)} className="arx-playing-card" style={style} disabled={!model.enabled()} aria-label={model.reads()} {...pressProps(model, () => model.tapped(0))}>
      {drawing}
    </button>
  ) : (
    <span {...rootProps(model)} className="arx-playing-card" style={style} role="img" aria-label={model.reads()}>
      {drawing}
    </span>
  );
}
export const PlayingCard = /* @__PURE__ */ define<PlayingCardOptions, PlayingCardHandle, PlayingCardModel>("playing_card", PlayingCardModel, PlayingCardView, defaults.playing_card);

// --- CardHand ------------------------------------------------------------------------------------------------------------------------------------

type Held = Required<HandCard>;
/** Degrees, of all of a fan at most, and from one card to the next. */
const FAN = 44;
const FAN_EACH = 9;
/** From the middle of a card to the point around which they are turned, in heights of a card. */
const FAR = 2.1;
const degrees = 180 / Math.PI;

class CardHandModel extends Control<CardHandOptions> implements CardHandHandle {
  #cards: Held[] = [];
  /** How many got a number of ours until now, and which of them are here. */
  #count = 0;
  #named: ReadonlySet<string> = new Set();
  #refused: Reason | null = null;

  constructor(stage: StageCore, options: Complete<CardHandOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#cards = this.#from(options.cards);
    this.options.picked = this.#there(options.picked);
  }
  /**
   * One without an id is the same as before if that card was there without one, so that the others keep theirs when it is played. It never goes by its place, and an id says
   * nothing about the card. Those that lie face down, or did, keep theirs only as long as they lie in the order that they had: after a shuffle an id that went along would
   * say where each of them is.
   */
  #from(given: readonly HandCard[]): Held[] {
    const taken = new Set(given.map((one) => one.id ?? "").filter(Boolean));
    const named = new Set<string>();
    const were = given.map(({ id = "", card = "", faceUp = true }): { id: string; at: number; down: boolean } | null => {
      const at = id ? -1 : this.#cards.findIndex((before) => before.card === card && this.#named.has(before.id) && !taken.has(before.id));
      const before = this.#cards[at];
      if (!before) {
        return null;
      }
      taken.add(before.id);
      return { id: before.id, at, down: !(faceUp && before.faceUp) };
    });
    const down = were.filter((one) => one?.down);
    const shuffled = down.some((one, i) => i > 0 && (one?.at ?? 0) < (down[i - 1]?.at ?? 0));
    const cards = given.map(({ id = "", card = "", faceUp = true }, i): Held => {
      const was = were[i];
      let mine = id || (was && !(shuffled && was.down) ? was.id : "");
      while (!mine) {
        const next = `card-${++this.#count}`;
        mine = taken.has(next) ? "" : next;
      }
      taken.add(mine);
      if (!id) {
        named.add(mine);
      }
      return { id: mine, card, faceUp };
    });
    this.#named = named;
    const ids = idsOf(cards.length, (i) => ({ id: cards[i]?.id })); // Two that the app called the same are two
    return cards.map((one, i) => ({ ...one, id: ids[i] ?? "" }));
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "hand");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override isGroup(): boolean {
    return this.options.picks;
  }
  override suffixes(): readonly string[] {
    return this.options.picks ? ["-put-back"] : [];
  }
  cards(): Held[] {
    return this.#cards.map((one) => ({ ...one }));
  }
  setCards(cards: HandCard[]): void {
    this.rearranged(() => {
      this.#cards = this.#from(cards);
    });
    this.options.picked = this.#there(this.options.picked);
    this.changed();
  }
  protected override takes(key: keyof CardHandOptions, value: Complete<CardHandOptions>[keyof CardHandOptions]): boolean {
    if (key === "cards") {
      this.setCards(value as HandCard[]);
      return true;
    }
    if (key === "picked") {
      this.pick(value as string[]);
      return true;
    }
    return false;
  }
  protected override onlyShown(key: keyof CardHandOptions): boolean {
    return key === "letsThrough";
  }
  #find(id: string): number {
    return this.#cards.findIndex((one) => one.id === id);
  }

  // --- Which are picked ----------------------------------------------------------------------------------------------------------------------------

  /** From left to right, and no more than there can be. */
  #there(ids: readonly string[]): string[] {
    const all = this.#cards.map((one) => one.id).filter((id) => ids.includes(id));
    return this.options.most > 0 ? all.slice(0, this.options.most) : all;
  }
  picked(): string[] {
    return [...this.options.picked];
  }
  isPicked(id: string): boolean {
    return this.options.picked.includes(id);
  }
  pick(ids: string[]): void {
    const there = this.#there(ids);
    if (there.join("\n") !== this.options.picked.join("\n")) {
      this.options.picked = there;
      this.changed();
    }
  }
  refused(): Reason | null {
    return this.#refused;
  }
  #refuse(why: Reason | null): void {
    if (why !== this.#refused) {
      this.#refused = why;
      this.notify();
    }
  }
  /** As a person does it. False if it is so already, or can't be. */
  #put(id: string, picked: boolean): boolean {
    if (this.isPicked(id) === picked) {
      return false;
    }
    const { most } = this.options;
    const before = picked && most === 1 ? [] : this.picked(); // One goes for the other
    if (picked && most > 0 && before.length >= most) {
      this.#refuse(this.onStage.because("too_many"));
      return false;
    }
    this.#refuse(null);
    this.pick(picked ? [...before, id] : before.filter((one) => one !== id));
    this.tell(this.options.onPick, this.picked());
    return true;
  }

  // --- The dial -------------------------------------------------------------------------------------------------------------------------------------

  override stops(): number {
    return this.#cards.length;
  }
  override stopName(stop: number): string {
    return this.#cards[stop]?.id ?? "";
  }
  override stopReached(): void {
    this.#refuse(null);
  }
  override left(): void {
    this.#refuse(null);
  }
  override activate(stop: number): void {
    const one = this.#cards[stop];
    if (!one) {
      return;
    }
    if (this.options.picks) {
      this.#put(one.id, !this.isPicked(one.id));
    } else {
      this.tell(this.options.onPlay, one.id);
    }
  }

  // --- For others -----------------------------------------------------------------------------------------------------------------------------------

  named(): string {
    return this.label() || this.onStage.word("hand");
  }
  /** What one is called to who doesn't see it. */
  heard(index: number): string {
    const one = this.#cards[index];
    return one ? cardWords(this.onStage, one.card, one.faceUp) : "";
  }
  override describe(): Affordance[] {
    const { onStage: stage } = this;
    const items = this.#cards.map((one, i) => ({ id: one.id, label: this.heard(i), chosen: this.isPicked(one.id) }));
    return [
      this.list({ items, itemsStart: 0, total: items.length, focused: this.onStage.stopOf(this) }, { label: this.named() }),
      ...(this.options.picks ? [this.action({ id: `${this.id()}-put-back`, label: stage.word("label_and_part", { label: this.named(), part: stage.word("part_put_back") }), enabled: this.enabled() && this.options.picked.length > 0 })] : []),
    ];
  }
  override perform(which: string, operation: Operation): Result {
    if (which !== this.id()) {
      if (operation.op !== "invoke") {
        return "unsupported";
      }
      return !operation.option ? "bad_arguments" : this.#find(operation.option) < 0 ? "unknown_option" : this.#put(operation.option, false) ? "done" : "no_effect";
    }
    const now = this.onStage.stopOf(this);
    if (operation.op === "move" || operation.op === "focus") {
      const to = movedTo(operation, now, this.stops());
      return typeof to !== "number" ? to : operation.op === "move" && to === now ? "no_effect" : this.lead(to);
    }
    if (operation.op !== "select") {
      return "unsupported";
    }
    if (!this.#cards.length) {
      return "no_effect";
    }
    const to = operation.option === undefined ? now : this.#find(operation.option);
    const one = this.#cards[to];
    if (!one) {
      return "unknown_option";
    }
    if (!this.options.picks) {
      this.activate(to);
      return "done";
    }
    return this.isPicked(one.id) || this.#put(one.id, true) ? "done" : "no_effect"; // Picking it twice is picking it
  }
  reads(): string {
    const { onStage: stage } = this;
    const up = this.#cards.filter((one) => one.faceUp).map((one) => stage.joined(cardName(stage, one.card), this.isPicked(one.id) ? stage.word("card_picked") : ""));
    const down = this.#cards.length - up.length;
    const all = [...up, ...(down ? [stage.word("cards_down", { n: down })] : [])];
    return stage.word("label_and_value", { label: this.named(), value: all.length ? stage.sentences(...all) : stage.word("cards", { n: 0 }) });
  }
  aside(): string {
    const one = this.#cards[this.markedStop()];
    if (this.#refused) {
      return this.#refused.words;
    }
    return !one ? this.onStage.word("cards", { n: this.#cards.length }) : one.faceUp ? cardName(this.onStage, one.card) : this.onStage.word("card_down");
  }

  // --- Where they lie --------------------------------------------------------------------------------------------------------------------------------

  isFan(): boolean {
    return this.options.fan && !this.onStage.metrics.tiny;
  }
  /** Where the middle of one is, from the middle of the hand and from where one that is upright and not raised lies, all in units, and by how much it is turned. */
  lies(index: number, width: number, card: number): { x: number; y: number; turned: number } {
    const { tiny, scale } = this.onStage.metrics;
    const count = Math.max(1, this.#cards.length);
    const from = index - (count - 1) / 2;
    const room = tiny ? 6 / scale : 26;
    const up = (this.isPicked(this.#cards[index]?.id ?? "") ? 0.5 * room : 0) + (this.markedStop() === index ? 0.5 * room : 0);
    if (!this.isFan()) {
      // Beside each other, or over each other as far as that takes
      const each = count < 2 ? 0 : Math.min(card + (tiny ? 2 / scale : 8), (width - card) / (count - 1));
      return { x: from * each, y: -up, turned: 0 };
    }
    const far = FAR * card * HIGH;
    const most = 2 * degrees * Math.asin(clamp(0, (width - card * 1.25) / 2 / far, 1)); // So that the outer ones are whole
    const turned = count < 2 ? 0 : from * Math.min(FAN_EACH, Math.min(FAN, most) / (count - 1));
    const angle = turned / degrees;
    return { x: Math.sin(angle) * (far + up), y: far - Math.cos(angle) * (far + up), turned };
  }
  /** How much lower the outer ones hang, and their corners lower still. */
  hangs(card: number): number {
    const turned = this.isFan() ? FAN / 2 / degrees : 0;
    return FAR * card * HIGH * (1 - Math.cos(turned)) + (card / 2) * Math.sin(turned);
  }
}

function CardHandView({ model }: ViewProps<CardHandModel>): ReactNode {
  const { size, label, picks } = model.options;
  const { onStage: stage } = model;
  const { tiny, scale } = stage.metrics;
  const width = useUnits(model);
  const card = size > 0 ? size / scale : tiny ? sizes.tiny.parts.card.width / scale : sizes.parts.card.width;
  const cards = model.cards();
  const root = rootProps(model);
  const units = (value: number) => `${+(value * scale).toFixed(2)}px`;
  return (
    <div {...root} className="arx-hand" data-arx-through={model.options.letsThrough || undefined} role="group" aria-label={model.reads()} style={{ ...root.style, ...vars({ "--wide": wideOf(size), "--hangs": units(model.hangs(card)) }) }}>
      {label && <Head label={model.labelShown()} value={model.aside()} />}
      <span className="arx-hand-in">
        {cards.map((one, i) => {
          const { x, y, turned } = model.lies(i, width, card);
          const style: CSSProperties = { transform: `translate(calc(-50% + ${units(x)}), ${units(y)}) rotate(${+turned.toFixed(3)}deg)` };
          return (
            <button
              key={one.id}
              type="button"
              className="arx-playing-card arx-hand-card"
              ref={model.stopRef(i)}
              tabIndex={model.tabIndex(i)}
              disabled={!model.enabled()}
              aria-label={model.heard(i)}
              aria-pressed={picks ? model.isPicked(one.id) : undefined}
              data-arx-picked={model.isPicked(one.id) || undefined}
              data-arx-mark={model.dialMark(i)}
              style={style}
              {...pressProps(model, () => model.tapped(i))}
            >
              <CardDrawing stage={stage} code={seen(one.card, one.faceUp)} />
            </button>
          );
        })}
        {!cards.length && (
          <span className="arx-playing-card arx-hand-card" style={{ transform: "translate(-50%, 0)" }}>
            <CardDrawing stage={stage} code="" />
          </span>
        )}
      </span>
      <span className="arx-heard" role="status">
        {model.refused()?.words}
      </span>
    </div>
  );
}
export const CardHand = /* @__PURE__ */ define<CardHandOptions, CardHandHandle, CardHandModel>("card_hand", CardHandModel, CardHandView, defaults.card_hand, begins.card_hand);

// --- CardPile ------------------------------------------------------------------------------------------------------------------------------------

class CardPileModel extends Control<CardPileOptions> implements CardPileHandle {
  override wants(): string {
    return idOr(this.options.id, this.options.label, "pile");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override stops(): number {
    return this.options.onPress ? 1 : 0;
  }
  count(): number {
    return Math.max(0, Math.trunc(this.options.count) || 0);
  }
  set(count: number, top: string, faceUp: boolean): void {
    Object.assign(this.options, { count, top, faceUp });
    this.changed();
  }
  /** The one on top if it can be seen, null if it can't, and nothing if there is none. */
  top(): string | null {
    const { top, faceUp } = this.options;
    return !this.count() ? "" : faceUp && parseCard(top) ? top : null;
  }
  /** More of them stand higher, up to a few edges. */
  deep(): number {
    const count = this.count();
    return count > 20 ? 3 : count > 5 ? 2 : count > 1 ? 1 : 0;
  }
  override activate(): void {
    this.tell(this.options.onPress);
  }
  reads(): string {
    const { onStage: stage } = this;
    const count = this.count();
    const top = this.top();
    const value = count ? stage.joined(stage.word("cards", { n: count }), top ? stage.word("card_on_top", { card: cardName(stage, top) }) : stage.word("pile_down")) : stage.word("pile_empty");
    return stage.word("label_and_value", { label: this.label() || stage.word("pile"), value });
  }
  override describe(): Affordance[] {
    return this.options.onPress ? [this.action({ label: this.reads() })] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    return invoked(operation, () => this.activate());
  }
}

function CardPileView({ model }: ViewProps<CardPileModel>): ReactNode {
  const { size, showsCount, onPress } = model.options;
  const { onStage: stage } = model;
  const { tiny } = stage.metrics;
  const deep = model.deep();
  const label = model.labelShown();
  const count = showsCount ? String(model.count()) : "";
  const words = !label || (tiny && count) ? count || label : count ? stage.word("name_and_value", { name: label, value: count }) : label;
  const top = model.top();
  // Those below look out at the top right, and show nothing but an edge
  const cards = (
    <span className="arx-pile-cards" style={vars({ "--deep": deep })}>
      {Array.from({ length: deep }, (_, i) => (
        <span key={i} className="arx-pile-below" style={vars({ "--by": deep - i })} />
      ))}
      <CardDrawing stage={stage} code={top} />
    </span>
  );
  const root = rootProps(model);
  return (
    <span {...root} className="arx-pile" style={vars({ "--wide": wideOf(size) })} {...(onPress ? {} : { role: "img", "aria-label": model.reads() })}>
      {onPress ? (
        <button type="button" className="arx-pile-press" ref={model.stopRef(0)} disabled={!model.enabled()} aria-label={model.reads()} data-arx-mark={model.dialMark(0)} {...pressProps(model, () => model.tapped(0))}>
          {cards}
        </button>
      ) : (
        cards
      )}
      {words && (
        <span className="arx-pile-words arx-line" aria-hidden="true">
          {words}
        </span>
      )}
    </span>
  );
}
export const CardPile = /* @__PURE__ */ define<CardPileOptions, CardPileHandle, CardPileModel>("card_pile", CardPileModel, CardPileView, defaults.card_pile);
