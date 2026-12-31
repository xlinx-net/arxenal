import type { ReactNode } from "react";
import { Control, idOr, Shown } from "../core/control.ts";
import { Field, type PartNumber, type Piece, type Typed } from "../core/field.ts";
import type { Reason } from "../core/reasons.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import { invoked, turnedBy } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, numberText } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import { sizes } from "../generated/metrics.ts";
import {
  type CidrFieldHandle,
  type CidrFieldOptions,
  type Ipv4FieldHandle,
  type Ipv4FieldOptions,
  type Ipv6FieldHandle,
  type Ipv6FieldOptions,
  type MacFieldHandle,
  type MacFieldOptions,
  type MaskFieldHandle,
  type MaskFieldOptions,
  type NetworkRowHandle,
  type NetworkRowOptions,
  type PortFieldHandle,
  type PortFieldOptions,
  type PrefixFieldHandle,
  type PrefixFieldOptions,
  type SignalHandle,
  type SignalOptions,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { parts } from "../generated/parts.ts";
import * as net from "../net.ts";
import { define, type NumberField, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { vars } from "../react/parts.tsx";
import { FieldView } from "./field.tsx";

// --- What addresses share --------------------------------------------------------------------------------------------------

/** One of the four numbers of an address, turned. */
function v4By(address: number, part: number, steps: number): number {
  return withByte(address, part, turnedBy(net.byteOf(address, part), steps, 256));
}
function withByte(address: number, part: number, byte: number): number {
  const shift = 24 - 8 * part;
  return ((address & ~(0xff << shift)) | (byte << shift)) >>> 0;
}
/** One of the eight groups, or only one of its digits. */
function v6By(address: net.V6, part: number, steps: number, place: number): net.V6 {
  return address.map((group, i) => {
    if (i !== part) {
      return group;
    }
    if (place < 0) {
      return turnedBy(group, steps, 0x10000);
    }
    const shift = 4 * (3 - place);
    return (group & ~(15 << shift)) | (turnedBy((group >> shift) & 15, steps, 16) << shift);
  });
}
const v4Pieces = (address: number, empty = false): Piece[] =>
  [0, 1, 2, 3].flatMap((i) => [...(i ? [{ text: ".", first: i, count: 0 }] : []), { text: empty ? "-" : String(net.byteOf(address, i)), first: i, count: 1, digits: 3 }]);
const v6Pieces = (address: net.V6, open: boolean, empty = false): Piece[] =>
  empty && !open ? [{ text: "-", first: 0, count: 8 }] : open ? address.flatMap((group, i) => [...(i ? [{ text: ":", first: i, count: 0 }] : []), { text: empty ? "-" : net.hexText(group, 4), first: i, count: 1, digits: 4 }]) : net.v6Pieces(address);
const V4_ENDINGS = ["-part-1", "-part-2", "-part-3", "-part-4"];
const byteNumber = (address: number, part: number): PartNumber => ({ value: net.byteOf(address, part), min: 0, max: 255, suffix: `-part-${part + 1}` });

/** What typing has made of a part: a number up to `most`, which is full once no digit fits after it. */
function typedNumber(run: string, most: number): { value: number; came: Typed } {
  const value = net.parseNumber(run, most);
  return value === null ? { value: 0, came: "refused" } : { value, came: value === 0 || value * 10 > most ? "full" : "more" };
}
/** The same for so many hex digits. */
function typedHex(run: string, digits: number): { value: number; came: Typed } {
  return /^[0-9a-f]+$/i.test(run) && run.length <= digits ? { value: Number.parseInt(run, 16), came: run.length === digits ? "full" : "more" } : { value: 0, came: "refused" };
}

// --- Ipv4Field ------------------------------------------------------------------------------------------------------------------

class Ipv4FieldModel extends Field<Ipv4FieldOptions> implements Ipv4FieldHandle {
  readonly what = "address";
  #address: number;

  constructor(stage: StageCore, options: Complete<Ipv4FieldOptions>, common: CommonProps) {
    super(stage, options, common);
    const address = net.parseV4(options.value ?? ""); // Also one of the wrong kind: then it says so
    this.#address = address ?? 0;
    this.begins(options.value, address === null);
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value());
  }
  override suffixes(): readonly string[] {
    return V4_ENDINGS;
  }
  override parts(): number {
    return 4;
  }
  override pieces(): Piece[] {
    return v4Pieces(this.#address, !this.hasValue());
  }
  override partName(part: number): string {
    return this.partIn(parts.ipv4_field[0].words, part);
  }
  override partText(part: number): string {
    return this.hasValue() ? String(net.byteOf(this.#address, part)) : "";
  }
  override numberOf(part: number): PartNumber {
    return byteNumber(this.#address, part);
  }
  override hasNote(): boolean {
    return this.options.kind !== "any";
  }
  value(): string {
    return this.hasValue() ? net.v4Text(this.#address) : "";
  }
  override said(): string {
    return this.value();
  }
  #kind(address: number): Reason | null {
    return this.because(net.whyNotV4(address, this.options.kind, this.options.prefix));
  }
  protected override problem(): Reason | null {
    return this.#kind(this.#address);
  }
  protected override problemOf(text: string): Reason | null {
    const address = net.parseV4(text);
    return address === null ? this.because("not_ipv4") : this.#kind(address);
  }
  protected override beginAgain(): void {
    this.#address = 0;
  }
  #set(address: number): boolean {
    const differs = address !== this.#address;
    this.#address = address;
    return this.nowHas(differs);
  }
  /** What the app says it is, also if that is of the wrong kind: then it says so. */
  protected override hold(text: string): void {
    this.#set(net.parseV4(text) ?? this.#address);
  }
  override holdValue(text: string): void {
    if (text === "" && !this.canHaveNone()) {
      this.#set(0); // As one that is made without
    } else if (text === "" || net.parseV4(text) !== null) {
      super.holdValue(text);
    }
  }
  setValue(text: string): boolean {
    return this.setText(text);
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value(), this.isValid());
  }
  #put(address: number): void {
    if (this.#set(address)) {
      this.tellIt();
    }
  }
  protected override change(part: number, steps: number): void {
    this.#put(v4By(this.#address, part, steps));
  }
  protected override enter(part: number, run: string): Typed {
    const { value, came } = typedNumber(run, 255);
    if (came !== "refused") {
      this.#put(withByte(this.#address, part, value));
    }
    return came;
  }
  protected override goesTo(letter: string, part: number): number {
    return ". ,".includes(letter) ? part + 1 : -1;
  }
}
export const Ipv4Field = /* @__PURE__ */ define<Ipv4FieldOptions, Ipv4FieldHandle, Ipv4FieldModel>("ipv4_field", Ipv4FieldModel, FieldView, defaults.ipv4_field, begins.ipv4_field);

// --- Ipv6Field ------------------------------------------------------------------------------------------------------------------------

const NOWHERE: net.V6 = [0, 0, 0, 0, 0, 0, 0, 0];
const sameV6 = (a: net.V6, b: net.V6) => a.every((group, i) => group === b[i]);

class Ipv6FieldModel extends Field<Ipv6FieldOptions> implements Ipv6FieldHandle {
  readonly what = "address";
  #address: net.V6;

  constructor(stage: StageCore, options: Complete<Ipv6FieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#address = net.parseV6(options.value ?? "") ?? NOWHERE;
    this.begins(options.value);
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value());
  }
  override parts(): number {
    return 8;
  }
  override places(): number {
    return this.options.byDigit ? 4 : 0;
  }
  override pieces(open: boolean): Piece[] {
    return v6Pieces(this.#address, open, !this.hasValue());
  }
  override partName(part: number): string {
    return this.partIn(parts.ipv6_field[0].words, part);
  }
  override breaks(): boolean {
    return true;
  }
  override spins(part: number): { value: number; min: number; max: number } {
    return { value: this.#address[part] ?? 0, min: 0, max: 0xffff };
  }
  /** The dial may be on a group that "::" stands for. */
  override note(): string {
    return this.focusedStop() >= 0 ? this.onStage.word("group_of", { n: this.dialed() + 1, all: 8 }) : "";
  }
  override hasNote(): boolean {
    return true;
  }
  value(): string {
    return this.hasValue() ? net.v6Text(this.#address) : "";
  }
  override said(): string {
    return this.value();
  }
  protected override problemOf(text: string): Reason | null {
    return net.parseV6(text) ? null : this.because("not_ipv6");
  }
  protected override beginAgain(): void {
    this.#address = NOWHERE;
  }
  #set(address: net.V6): boolean {
    const differs = !sameV6(address, this.#address);
    this.#address = address;
    return this.nowHas(differs);
  }
  #put(address: net.V6): void {
    if (this.#set(address)) {
      this.tellIt();
    }
  }
  protected override hold(text: string): void {
    const address = net.parseV6(text);
    if (address) {
      this.#set(address);
    }
  }
  setValue(text: string): boolean {
    return this.setText(text);
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value());
  }
  protected override change(part: number, steps: number, place: number): void {
    this.#put(v6By(this.#address, part, steps, place));
  }
  protected override enter(part: number, run: string): Typed {
    const { value, came } = typedHex(run, 4);
    if (came !== "refused") {
      this.#put(this.#address.map((group, i) => (i === part ? value : group)));
    }
    return came;
  }
  protected override whole(text: string): boolean {
    return text.includes("::") && this.take(text);
  }
  protected override goesTo(letter: string, part: number): number {
    return ": ".includes(letter) ? part + 1 : -1;
  }
}
export const Ipv6Field = /* @__PURE__ */ define<Ipv6FieldOptions, Ipv6FieldHandle, Ipv6FieldModel>("ipv6_field", Ipv6FieldModel, FieldView, defaults.ipv6_field, begins.ipv6_field);

// --- PrefixField ------------------------------------------------------------------------------------------------------------------------

class PrefixFieldModel extends Field<PrefixFieldOptions> implements PrefixFieldHandle {
  readonly what = "prefix";
  #prefix: number;

  constructor(stage: StageCore, options: Complete<PrefixFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    const { value } = options;
    this.#prefix = typeof value === "number" && this.#fits(value) ? value : this.#usual();
    this.begins(value);
  }
  most(): number {
    return net.longest(this.options.family);
  }
  #usual(): number {
    return this.options.family === "v4" ? 24 : 64;
  }
  #fits(prefix: number): boolean {
    return Number.isInteger(prefix) && prefix >= 0 && prefix <= this.most();
  }
  override parts(): number {
    return 1;
  }
  override pieces(): Piece[] {
    return [{ text: this.hasValue() ? `/${this.#prefix}` : "/-", first: 0, count: 1, digits: this.most() === 32 ? 3 : 4 }];
  }
  override partName(): string {
    return "";
  }
  override numberOf(): PartNumber {
    return { value: this.#prefix, min: 0, max: this.most(), suffix: "" };
  }
  override note(): string {
    return this.options.family === "v4" && this.hasValue() ? net.v4Text(net.maskOf(this.#prefix)) : "";
  }
  override hasNote(): boolean {
    return this.options.family === "v4";
  }
  value(): number | "" | null {
    return !this.known() ? null : this.isEmpty() ? "" : this.#prefix;
  }
  protected override inIt(): string {
    return String(this.value());
  }
  protected override problemOf(text: string): Reason | null {
    return net.parsePrefix(text, this.options.family) === null ? this.because("not_a_prefix") : null;
  }
  protected override beginAgain(): void {
    this.#prefix = this.#usual();
  }
  #set(prefix: number): boolean {
    const differs = prefix !== this.#prefix;
    this.#prefix = prefix;
    return this.nowHas(differs);
  }
  protected override hold(text: string): void {
    const prefix = net.parsePrefix(text, this.options.family);
    if (prefix !== null) {
      this.#set(prefix);
    }
  }
  setValue(prefix: number | "" | null): boolean {
    return this.setNumber(prefix);
  }
  protected override takes(key: keyof PrefixFieldOptions, value: Complete<PrefixFieldOptions>[keyof PrefixFieldOptions]): boolean {
    if (key === "family") {
      this.options.family = value as Complete<PrefixFieldOptions>["family"];
      this.#prefix = this.#fits(this.#prefix) && this.hasValue() ? this.#prefix : this.#usual();
      this.changed();
      return true;
    }
    return super.takes(key, key === "value" && value === -1 ? this.#usual() : value);
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value() ?? "");
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value() ?? "");
  }
  #put(prefix: number): void {
    if (this.#set(prefix)) {
      this.tellIt();
    }
  }
  protected override change(_part: number, steps: number): void {
    this.#put(turnedBy(this.#prefix, steps, this.most() + 1));
  }
  protected override enter(_part: number, run: string): Typed {
    const { value, came } = typedNumber(run, this.most());
    if (came !== "refused") {
      this.#put(value);
    }
    return came;
  }
  protected override goesTo(letter: string): number {
    return letter === "/" ? 0 : -1;
  }
  override describe(): Affordance[] {
    return this.describeNumber(this.#prefix, 0, this.most());
  }
  override perform(_id: string, operation: Operation): Result {
    return this.performNumber(operation, this.#prefix, 0, this.most());
  }
}
export const PrefixField = /* @__PURE__ */ define<PrefixFieldOptions, PrefixFieldHandle, PrefixFieldModel>("prefix_field", PrefixFieldModel, FieldView, defaults.prefix_field, begins.prefix_field) as NumberField<PrefixFieldOptions, PrefixFieldHandle>;

// --- MaskField ----------------------------------------------------------------------------------------------------------------------------

/** The length of the prefix that a mask stands for, or -1 for anything else. */
function maskIn(text: string): number {
  const mask = net.parseV4(text);
  return mask === null ? -1 : net.prefixOf(mask);
}

class MaskFieldModel extends Field<MaskFieldOptions> implements MaskFieldHandle {
  readonly what = "mask";
  #prefix: number;

  constructor(stage: StageCore, options: Complete<MaskFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    const prefix = maskIn(options.value ?? "");
    this.#prefix = prefix < 0 ? 24 : prefix;
    this.begins(options.value);
  }
  override parts(): number {
    return 1;
  }
  /** While somebody types a mask it isn't one yet. */
  override pieces(open: boolean): Piece[] {
    const run = this.run();
    return [{ text: open && run ? run : this.value() || "-.-.-.-", first: 0, count: 1, digits: open ? 12 : 0 }];
  }
  override partName(): string {
    return "";
  }
  override partText(): string {
    return this.value();
  }
  override note(): string {
    return this.hasValue() ? `/${this.#prefix}` : "";
  }
  override hasNote(): boolean {
    return true;
  }
  override numberOf(): PartNumber {
    return { value: this.#prefix, min: 0, max: 32, suffix: "" };
  }
  value(): string {
    return this.hasValue() ? net.v4Text(net.maskOf(this.#prefix)) : "";
  }
  protected override inIt(): string {
    return this.value();
  }
  prefix(): number {
    return this.#prefix;
  }
  protected override problemOf(text: string): Reason | null {
    return maskIn(text) < 0 ? this.because("not_a_mask") : null;
  }
  protected override beginAgain(): void {
    this.#prefix = 24;
  }
  protected override hold(text: string): void {
    const prefix = maskIn(text);
    if (prefix >= 0) {
      const differs = prefix !== this.#prefix;
      this.#prefix = prefix;
      this.nowHas(differs);
    }
  }
  setValue(text: string): boolean {
    return this.setText(text);
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value());
  }
  protected override halfTyped(): boolean {
    return this.run() !== "" && maskIn(this.run()) < 0;
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value());
  }
  protected override change(_part: number, steps: number): void {
    this.take(net.v4Text(net.maskOf(turnedBy(this.#prefix, steps, 33))));
  }
  protected override enter(_part: number, run: string): Typed {
    if (!/^[0-9.]{1,15}$/.test(run)) {
      return "refused";
    }
    this.take(run);
    this.notify();
    return "more";
  }
  protected override empty(): void {
    this.notify();
  }
  override describe(): Affordance[] {
    return this.describeNumber(this.#prefix, 0, 32, this.value());
  }
  override perform(_id: string, operation: Operation): Result {
    return this.performNumber(operation, this.#prefix, 0, 32, (prefix) => net.v4Text(net.maskOf(prefix)));
  }
}
export const MaskField = /* @__PURE__ */ define<MaskFieldOptions, MaskFieldHandle, MaskFieldModel>("mask_field", MaskFieldModel, FieldView, defaults.mask_field, begins.mask_field);

// --- CidrField ------------------------------------------------------------------------------------------------------------------------------

/** 192.168.1.0/24 */
const USUAL: net.Cidr = { family: "v4", v4: 0xc0a80100, prefix: 24 };

class CidrFieldModel extends Field<CidrFieldOptions> implements CidrFieldHandle {
  readonly what = "network";
  #cidr: net.Cidr;

  constructor(stage: StageCore, options: Complete<CidrFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#cidr = net.parseCidr(options.value ?? "") ?? USUAL;
    this.begins(options.value);
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value());
  }
  override suffixes(): readonly string[] {
    return [...V4_ENDINGS, "-prefix"];
  }
  /** How many parts the address has. The prefix comes after them. */
  #addresses(): number {
    return this.#cidr.family === "v6" ? 8 : 4;
  }
  override parts(): number {
    return this.#addresses() + 1;
  }
  override places(part: number): number {
    return this.#cidr.family === "v6" && part < 8 && this.options.byDigit ? 4 : 0;
  }
  override pieces(open: boolean): Piece[] {
    const cidr = this.#cidr;
    const v6 = cidr.family === "v6";
    const none = !this.hasValue();
    return [...(v6 ? v6Pieces(cidr.v6, open) : v4Pieces(cidr.v4, none)), { text: none ? "/-" : `/${cidr.prefix}`, first: this.#addresses(), count: 1, digits: v6 ? 4 : 3 }];
  }
  override partName(part: number): string {
    return this.partIn(parts.cidr_field[this.#cidr.family === "v6" ? 1 : 0].words, part);
  }
  override breaks(): boolean {
    return true;
  }
  override rowOf(part: number, rows: number): number {
    if (this.#cidr.family === "v4") {
      return Math.trunc((part * rows) / 5);
    }
    return rows === 3 ? Math.trunc(part / 4) : Math.trunc((Math.min(part, 7) * rows) / 8); // Of three, the last one is for the prefix
  }
  override spins(part: number): { value: number; min: number; max: number } | null {
    const cidr = this.#cidr;
    return cidr.family === "v6" && part < 8 ? { value: cidr.v6[part] ?? 0, min: 0, max: 0xffff } : this.numberOf(part);
  }
  override numberOf(part: number): PartNumber | null {
    const cidr = this.#cidr;
    if (part === this.#addresses()) {
      return { value: cidr.prefix, min: 0, max: net.longest(cidr.family), suffix: "-prefix" };
    }
    return cidr.family === "v4" ? byteNumber(cidr.v4, part) : null;
  }
  override note(): string {
    if (!this.hasValue()) {
      return "";
    }
    const { family, prefix } = this.#cidr;
    const n = family === "v6" && prefix === 128 ? "1" : this.hosts();
    return this.onStage.word(family === "v6" ? "addresses" : "hosts", { n });
  }
  override hasNote(): boolean {
    return true;
  }
  value(): string {
    return this.hasValue() ? net.cidrText(this.#cidr) : "";
  }
  override said(): string {
    return this.value();
  }
  prefix(): number {
    return this.#cidr.prefix;
  }
  network(): string {
    return net.networkText(this.#cidr);
  }
  firstHost(): string {
    return net.firstHostText(this.#cidr);
  }
  lastHost(): string {
    return net.lastHostText(this.#cidr);
  }
  broadcast(): string {
    return net.broadcastText(this.#cidr);
  }
  hosts(): string {
    return net.hostCountText(this.#cidr);
  }
  protected override problemOf(text: string): Reason | null {
    return net.parseCidr(text) ? null : this.because("not_a_network");
  }
  protected override beginAgain(): void {
    this.#cidr = USUAL;
  }
  #set(cidr: net.Cidr): boolean {
    const differs = net.cidrText(cidr) !== net.cidrText(this.#cidr);
    this.#cidr = cidr;
    return this.nowHas(differs);
  }
  #put(cidr: net.Cidr): void {
    if (this.#set(cidr)) {
      this.tellIt();
    }
  }
  protected override hold(text: string): void {
    const cidr = net.parseCidr(text);
    if (cidr) {
      this.#set(cidr);
    }
  }
  setValue(text: string): boolean {
    return this.setText(text);
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value());
  }
  protected override change(part: number, steps: number, place: number): void {
    const cidr = this.#cidr;
    if (part === this.#addresses()) {
      this.#put({ ...cidr, prefix: turnedBy(cidr.prefix, steps, net.longest(cidr.family) + 1) });
    } else {
      this.#put(cidr.family === "v6" ? { ...cidr, v6: v6By(cidr.v6, part, steps, place) } : { ...cidr, v4: v4By(cidr.v4, part, steps) });
    }
  }
  protected override enter(part: number, run: string): Typed {
    const cidr = this.#cidr;
    const last = part === this.#addresses();
    const { value, came } = last ? typedNumber(run, net.longest(cidr.family)) : cidr.family === "v6" ? typedHex(run, 4) : typedNumber(run, 255);
    if (came !== "refused") {
      this.#put(
        last ? { ...cidr, prefix: value } : cidr.family === "v6" ? { ...cidr, v6: cidr.v6.map((group, i) => (i === part ? value : group)) } : { ...cidr, v4: withByte(cidr.v4, part, value) },
      );
    }
    return came;
  }
  /** Also one of the other family. */
  protected override whole(text: string): boolean {
    return text.includes("/") && this.take(text);
  }
  protected override goesTo(letter: string, part: number): number {
    return letter === "/" ? this.#addresses() : (this.#cidr.family === "v6" ? ": " : ". ,").includes(letter) ? part + 1 : -1;
  }
}
export const CidrField = /* @__PURE__ */ define<CidrFieldOptions, CidrFieldHandle, CidrFieldModel>("cidr_field", CidrFieldModel, FieldView, defaults.cidr_field, begins.cidr_field);

// --- PortField ----------------------------------------------------------------------------------------------------------------------------------

const UNITS = [10000, 1000, 100, 10, 1];

class PortFieldModel extends Field<PortFieldOptions> implements PortFieldHandle {
  readonly what = "port";
  #port = 80;

  constructor(stage: StageCore, options: Complete<PortFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    const { value } = options;
    this.#port = typeof value === "number" && this.#fits(value) ? value : 80;
    this.begins(value);
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value() ?? "");
  }
  lowest(): number {
    return this.options.allowZero ? 0 : 1;
  }
  #fits(port: number): boolean {
    return Number.isInteger(port) && port >= this.lowest() && port <= 65535;
  }
  override parts(): number {
    return 5;
  }
  /** Zeros in front only show where the dial could go to them. */
  override pieces(open: boolean): Piece[] {
    if (!this.hasValue()) {
      return Array.from({ length: 5 }, (_, i) => ({ text: "-", first: i, count: 1, digits: 1, pad: 9 }));
    }
    const digits = String(this.#port);
    const zeros = 5 - digits.length;
    return Array.from({ length: 5 }, (_, i) => {
      const zero = i < zeros;
      return { text: !zero ? (digits[i - zeros] ?? "") : open || this.focusedStop() >= 0 ? "0" : "", first: i, count: 1, digits: 1, faint: zero, pad: 9 };
    });
  }
  override partName(part: number): string {
    return this.partIn(parts.port_field[0].words, part);
  }
  #digit(part: number): number {
    return Math.trunc(this.#port / (UNITS[part] ?? 1)) % 10;
  }
  override partText(part: number): string {
    return this.hasValue() ? String(this.#digit(part)) : "";
  }
  override spins(part: number): { value: number; min: number; max: number } {
    return { value: this.#digit(part), min: 0, max: 9 };
  }
  override note(): string {
    return (this.options.names && this.hasValue() && net.portName(this.#port)) || "";
  }
  override hasNote(): boolean {
    return this.options.names;
  }
  value(): number | "" | null {
    return !this.known() ? null : this.isEmpty() ? "" : this.#port;
  }
  protected override inIt(): string {
    return String(this.value());
  }
  protected override problemOf(text: string): Reason | null {
    return net.parsePort(text, this.options.allowZero) === null ? this.because("not_a_port") : null;
  }
  protected override beginAgain(): void {
    this.#port = 80;
  }
  #set(port: number): boolean {
    const differs = port !== this.#port;
    this.#port = port;
    return this.nowHas(differs);
  }
  protected override hold(text: string): void {
    const port = net.parsePort(text, this.options.allowZero);
    if (port !== null) {
      this.#set(port);
    }
  }
  setValue(port: number | "" | null): boolean {
    return this.setNumber(port);
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value() ?? "");
  }
  #put(port: number): void {
    if (this.#set(port)) {
      this.tellIt();
    }
  }
  /** Through the digits that give a port. The others stay as they are. */
  protected override change(part: number, steps: number): void {
    const unit = UNITS[part] ?? 1;
    const digit = this.#digit(part);
    const rest = this.#port - digit * unit;
    const fine = Array.from({ length: 10 }, (_, i) => rest + i * unit).filter((port) => this.#fits(port));
    this.#put(fine[turnedBy(Math.max(0, fine.indexOf(this.#port)), steps, fine.length)] ?? this.#port);
  }
  override keysFor(): "numeric" {
    return "numeric";
  }
  /** A number is typed from its first digit on, wherever the dial is, and gets longer from there. */
  protected override enter(_part: number, run: string): Typed {
    const port = net.parsePort(run, this.options.allowZero);
    if (port === null) {
      return "refused";
    }
    this.#put(port);
    return "more";
  }
  protected override typedInto(letter: string): void {
    if (!this.known() && !this.problemOf(letter)) {
      this.cameToHave(); // It begins with this one, and has all its places
    }
    if (this.dialed() !== 4 && !this.problemOf(letter)) {
      this.goTo(4);
    }
    super.typedInto(letter);
  }
  protected override empty(): void {
    this.#put(this.lowest());
  }
  override describe(): Affordance[] {
    return this.describeNumber(this.#port, this.lowest(), 65535);
  }
  override perform(_id: string, operation: Operation): Result {
    return this.performNumber(operation, this.#port, this.lowest(), 65535);
  }
}
export const PortField = /* @__PURE__ */ define<PortFieldOptions, PortFieldHandle, PortFieldModel>("port_field", PortFieldModel, FieldView, defaults.port_field, begins.port_field) as NumberField<PortFieldOptions, PortFieldHandle>;

// --- MacField --------------------------------------------------------------------------------------------------------------------------------------

const NO_MAC: net.Mac = [0, 0, 0, 0, 0, 0];

class MacFieldModel extends Field<MacFieldOptions> implements MacFieldHandle {
  readonly what = "mac_address";
  #mac: net.Mac;

  constructor(stage: StageCore, options: Complete<MacFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#mac = net.parseMac(options.value ?? "") ?? NO_MAC;
    this.begins(options.value);
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value());
  }
  override parts(): number {
    return 6;
  }
  override pieces(): Piece[] {
    const { separator } = this.options;
    return this.#mac.flatMap((byte, i) => [
      ...(i && separator ? [{ text: separator, first: i, count: 0 }] : []),
      { text: this.hasValue() ? net.hexText(byte, 2) : "--", first: i, count: 1, digits: 2, ...(separator ? {} : { pad: 9 }) },
    ]);
  }
  override partName(part: number): string {
    return this.partIn(parts.mac_field[0].words, part);
  }
  override breaks(): boolean {
    return this.onStage.metrics.tiny;
  }
  override spins(part: number): { value: number; min: number; max: number } {
    return { value: this.#mac[part] ?? 0, min: 0, max: 255 };
  }
  override note(): string {
    if (!this.hasValue()) {
      return "";
    }
    const word = this.isLocal() ? (this.isMulticast() ? "local_multicast" : "local") : this.isMulticast() ? "multicast" : null;
    return word ? this.onStage.word(word) : "";
  }
  override hasNote(): boolean {
    return true;
  }
  value(): string {
    return this.hasValue() ? net.macText(this.#mac, this.options.separator) : "";
  }
  override said(): string {
    return this.value();
  }
  isLocal(): boolean {
    return net.isLocal(this.#mac);
  }
  isMulticast(): boolean {
    return net.isMulticast(this.#mac);
  }
  protected override problemOf(text: string): Reason | null {
    return net.parseMac(text) ? null : this.because("not_a_mac");
  }
  protected override beginAgain(): void {
    this.#mac = NO_MAC;
  }
  #set(mac: net.Mac): boolean {
    const differs = mac.some((byte, i) => byte !== this.#mac[i]);
    this.#mac = mac;
    return this.nowHas(differs);
  }
  #put(mac: net.Mac): void {
    if (this.#set(mac)) {
      this.tellIt();
    }
  }
  protected override hold(text: string): void {
    const mac = net.parseMac(text);
    if (mac) {
      this.#set(mac);
    }
  }
  setValue(text: string): boolean {
    return this.setText(text);
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value());
  }
  #with(part: number, byte: number): net.Mac {
    return this.#mac.map((one, i) => (i === part ? byte : one));
  }
  protected override change(part: number, steps: number): void {
    this.#put(this.#with(part, turnedBy(this.#mac[part] ?? 0, steps, 256)));
  }
  protected override enter(part: number, run: string): Typed {
    const { value, came } = typedHex(run, 2);
    if (came !== "refused") {
      this.#put(this.#with(part, value));
    }
    return came;
  }
  protected override goesTo(letter: string, part: number): number {
    return ":- ".includes(letter) ? part + 1 : -1;
  }
}
export const MacField = /* @__PURE__ */ define<MacFieldOptions, MacFieldHandle, MacFieldModel>("mac_field", MacFieldModel, FieldView, defaults.mac_field, begins.mac_field);

// --- Signal and NetworkRow ----------------------------------------------------------------------------------------------------------------------------

const shareOf = ({ dbm, share, noneAt, bestAt }: { dbm: number; share: number; noneAt?: number; bestAt?: number }) => (dbm ? net.signalShare(dbm, noneAt, bestAt) : clamp(0, share || 0, 1));

/** What isn't reached is only a line at the bottom, so that it takes no colour to tell. */
const SignalDrawing = ({ bars, size, quiet = false }: { bars: number; size: number; quiet?: boolean }): ReactNode => (
  <span className="arx-signal" data-arx-quiet={quiet || undefined} style={vars({ "--size": size })} aria-hidden="true">
    {[0, 1, 2, 3].map((i) => (
      <span key={i} data-arx-on={i < bars || undefined} style={vars({ "--high": `${40 + 20 * i}%` })} />
    ))}
  </span>
);

class SignalModel extends Shown<SignalOptions> implements SignalHandle {
  override wants(): string {
    return "signal";
  }
  protected override ownName(): string {
    return this.options.label;
  }
  share(): number {
    return shareOf(this.options);
  }
  bars(): number {
    return net.signalBars(this.share());
  }
  setDbm(dbm: number): void {
    this.options.dbm = dbm;
    this.notify();
  }
  setShare(share: number): void {
    Object.assign(this.options, { dbm: 0, share });
    this.notify();
  }
  setKnown(known: boolean): void {
    this.options.known = known;
    this.notify();
  }
  /** Empty if it wasn't given in dBm. */
  number(): string {
    const { known, dbm } = this.options;
    return known ? (dbm ? numberText(dbm, 1, "dBm") : "") : "--";
  }
  reads(): string {
    const { onStage: stage } = this;
    const { known, showsDbm } = this.options;
    const value = known ? stage.joined(stage.word("bars_of", { n: this.bars(), all: 4 }), showsDbm ? this.number() : "") : stage.word("not_known");
    return stage.word("label_and_value", { label: this.label() || stage.word("signal"), value });
  }
}
function SignalView({ model }: ViewProps<SignalModel>): ReactNode {
  const { known, showsDbm, size } = model.options;
  return (
    <span {...rootProps(model)} className="arx-signal-root" role="img" aria-label={model.reads()}>
      <SignalDrawing bars={known ? model.bars() : 0} size={sizes.icon[size]} />
      {showsDbm && (
        <span className="arx-signal-number" data-arx-unknown={!known || undefined}>
          {model.number()}
        </span>
      )}
    </span>
  );
}
export const Signal = /* @__PURE__ */ define<SignalOptions, SignalHandle, SignalModel>("signal", SignalModel, SignalView, defaults.signal);

class NetworkRowModel extends Control<NetworkRowOptions> implements NetworkRowHandle {
  override wants(): string {
    return idOr(this.options.id, this.options.name);
  }
  protected override ownName(): string {
    return this.options.name;
  }
  override stops(): number {
    return this.options.onPress ? 1 : 0;
  }
  share(): number {
    return shareOf(this.options);
  }
  bars(): number {
    return net.signalBars(this.share());
  }
  setDbm(dbm: number): void {
    this.options.dbm = dbm;
    this.notify();
  }
  setShare(share: number): void {
    Object.assign(this.options, { dbm: 0, share });
    this.notify();
  }
  inUse(): boolean {
    return this.options.inUse;
  }
  setInUse(inUse: boolean): void {
    if (inUse !== this.options.inUse) {
      this.options.inUse = inUse;
      this.changed();
    }
  }
  override activate(): void {
    this.tell(this.options.onPress);
  }
  with(label: string, part: "in_use" | "secured"): string {
    return this.onStage.word("label_and_part", { label, part: this.onStage.word(part) });
  }
  named(): string {
    return this.options.inUse ? this.with(this.label(), "in_use") : this.label();
  }
  override describe(): Affordance[] {
    return this.stops() ? [this.action({ label: this.named() })] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    return invoked(operation, () => this.activate());
  }
}

function NetworkRowView({ model }: ViewProps<NetworkRowModel>): ReactNode {
  const { secured, inUse } = model.options;
  const small = sizes.icon.small;
  const inside = (
    <>
      {/* Also without the mark, so that names are below each other */}
      <span className="arx-network-mark">{inUse && <Icon icon="check" size={small} weight={1.4} />}</span>
      <span className="arx-line arx-row-words">{model.labelShown()}</span>
      {secured && (
        <span className="arx-network-lock">
          <Icon icon="lock" size={small} />
        </span>
      )}
      <SignalDrawing bars={model.bars()} size={small} quiet />
    </>
  );
  const stage = model.onStage;
  const said = stage.joined(secured ? model.with(model.named(), "secured") : model.named(), stage.word("bars_of", { n: model.bars(), all: 4 }));
  return model.stops() ? (
    <button type="button" {...rootProps(model, 0, true)} className="arx-row arx-network" aria-label={said} disabled={!model.enabled()} {...pressProps(model, () => model.tapped(0))}>
      {inside}
    </button>
  ) : (
    <div {...rootProps(model)} className="arx-row arx-network" role="group" aria-label={said}>
      {inside}
    </div>
  );
}
export const NetworkRow = /* @__PURE__ */ define<NetworkRowOptions, NetworkRowHandle, NetworkRowModel>("network_row", NetworkRowModel, NetworkRowView, defaults.network_row);
