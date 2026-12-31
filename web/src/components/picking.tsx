// More to choose with: a tree, two lists, tags, a select that is searched, a number with units.
import { type ClipboardEvent, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { isElement } from "../core/dom.ts";
import { type Arrow, Control, idOr, same } from "../core/control.ts";
import type { Piece } from "../core/field.ts";
import type { Reason, ReasonId } from "../core/reasons.ts";
import { type Affordance, idsOf, type Operation, type Result } from "../core/semantics.ts";
import { movedTo, switched, turnedBy } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, numberText, tidy, within } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import {
  type ComboBoxHandle,
  type ComboBoxOptions,
  type ListHandle,
  type StepperHandle,
  type StepperOptions,
  type TagFieldHandle,
  type TagFieldOptions,
  type TransferItem,
  type TransferListHandle,
  type TransferListOptions,
  type TreeHandle,
  type TreeNode,
  type TreeOptions,
  type Unit,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import * as letters from "../letters.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { NativeRange, vars } from "../react/parts.tsx";
import { fromBase, stepped, toBase } from "../units.ts";
import { ChooserContext, ListModel, SelectModel, SelectView } from "./choose.tsx";
import { KeysOf, SearchField, TypingField } from "./entry.tsx";
import { FieldFrame, useFieldNames } from "./field.tsx";
import { saysWhereTo } from "./ranged.tsx";

// --- Tree ---------------------------------------------------------------------------------------------------------------------------

interface TreeRow {
  node: Required<TreeNode>;
  level: number;
  /** There are others in it. */
  branch: boolean;
}

class TreeModel extends Control<TreeOptions> implements TreeHandle {
  /** What the rows were made of, and what came of that. */
  #from: readonly [nodes: readonly TreeNode[], open: readonly string[]] | null = null;
  #rows: TreeRow[] = [];

  override wants(): string {
    return idOr(this.options.id, this.options.label, "tree");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  #nodes(): Required<TreeNode>[] {
    const { nodes } = this.options;
    const ids = idsOf(nodes.length, (i) => nodes[i] ?? {});
    return nodes.map((one, i) => ({ label: "", parent: "", icon: null, detail: "", ...one, id: ids[i] ?? "" }));
  }
  /** Those in view, from top to bottom. One that is in itself, by whatever way, is never reached. */
  rows(): TreeRow[] {
    const { nodes, open } = this.options;
    if (this.#from?.[0] !== nodes || this.#from[1] !== open) {
      this.#from = [nodes, open];
      const below = new Map<string, Required<TreeNode>[]>();
      for (const node of this.#nodes()) {
        below.set(node.parent, [...(below.get(node.parent) ?? []), node]);
      }
      const rowsIn = (parent: string, level: number): TreeRow[] =>
        (below.get(parent) ?? []).flatMap((node) => {
          const branch = below.has(node.id);
          return [{ node, level, branch }, ...(branch && open.includes(node.id) ? rowsIn(node.id, level + 1) : [])];
        });
      this.#rows = rowsIn("", 0);
    }
    return this.#rows;
  }
  override stops(): number {
    return this.rows().length;
  }
  override stopName(stop: number): string {
    return this.rows()[stop]?.node.id ?? "";
  }
  chosen(): string {
    return this.options.chosen;
  }
  isOpen(id: string): boolean {
    return this.options.open.includes(id);
  }
  #set(more: Partial<TreeOptions>): void {
    this.rearranged(() => Object.assign(this.options, more));
    this.changed();
  }
  setNodes(nodes: TreeNode[]): void {
    this.#set({ nodes });
    this.#keepWhatIsThere();
  }
  #keepWhatIsThere(): void {
    if (this.options.chosen && !this.#nodes().some((one) => one.id === this.options.chosen)) {
      this.options.chosen = "";
    }
  }
  setOpen(id: string, open: boolean): void {
    if (this.isOpen(id) !== open && this.#nodes().some((one) => one.id === id)) {
      this.#set({ open: open ? [...this.options.open, id] : this.options.open.filter((one) => one !== id) });
    }
  }
  /** And opens what it is in. */
  choose(id: string): void {
    const nodes = new Map(this.#nodes().map((one) => [one.id, one]));
    if (id && !nodes.has(id)) {
      return;
    }
    this.options.chosen = id;
    this.changed();
    const seen = new Set<string>(); // One can be in itself, by some way
    for (let up = nodes.get(id)?.parent; up && !seen.has(up); up = nodes.get(up)?.parent) {
      seen.add(up);
      this.setOpen(up, true);
    }
  }
  protected override takes(key: keyof TreeOptions, value: Complete<TreeOptions>[keyof TreeOptions]): boolean {
    if (key === "nodes") {
      this.options.nodes = value as TreeNode[];
      this.#keepWhatIsThere();
      return true;
    }
    if (key === "open") {
      if (!same(this.options.open, value)) {
        this.options.open = value as string[];
        this.changed();
      }
      return true;
    }
    return false;
  }
  flip(id: string, open: boolean): void {
    if (this.isOpen(id) !== open) {
      this.setOpen(id, open);
      this.tell(this.options.onOpen, id, open);
    }
  }
  #pick(id: string): void {
    if (id !== this.options.chosen) {
      this.options.chosen = id;
      this.changed();
      this.tell(this.options.onChange, id);
    }
  }
  override activate(stop: number): void {
    const row = this.rows()[stop];
    if (row?.branch) {
      this.flip(row.node.id, !this.isOpen(row.node.id));
    } else if (row) {
      this.#pick(row.node.id);
    }
  }
  called(): string {
    return this.label() || this.onStage.word("tree");
  }
  #switchId(node: string): string {
    return `${this.id()}-open-${node}`; // Whoever offers it makes it short enough
  }
  /** Those that can be picked, with their places. */
  #leaves(): { id: string; stop: number; row: TreeRow }[] {
    return this.rows().flatMap((row, stop) => (row.branch ? [] : [{ id: row.node.id, stop, row }]));
  }
  /** What can be picked, and a switch for each that opens. */
  override describe(): Affordance[] {
    const { onStage: stage } = this;
    const leaves = this.#leaves();
    const items = leaves.map(({ id, row }) => ({ id, label: row.node.label, chosen: id === this.options.chosen }));
    return [
      this.list({ items, itemsStart: 0, total: items.length, focused: leaves.findIndex((one) => one.stop === this.focusedStop()) }, { label: this.called() }),
      ...this.rows()
        .filter((row) => row.branch)
        .map(({ node }) => this.quiet(this.toggle(this.isOpen(node.id), { id: this.#switchId(node.id), label: stage.word("label_and_part", { label: node.label, part: stage.word("part_open") }) }))),
    ];
  }
  override perform(which: string, operation: Operation): Result {
    if (which !== this.id()) {
      const row = this.rows().find((one) => one.branch && this.#switchId(one.node.id) === which);
      return row ? switched(operation, this.isOpen(row.node.id), () => this.flip(row.node.id, !this.isOpen(row.node.id))) : "unknown";
    }
    const leaves = this.#leaves();
    const now = leaves.findIndex((one) => one.stop === this.focusedStop());
    if (operation.op === "move" || operation.op === "focus") {
      const to = movedTo(operation, now, leaves.length);
      return typeof to === "number" ? this.lead(leaves[to]?.stop ?? 0) : to;
    }
    if (operation.op !== "select") {
      return "unsupported";
    }
    if (!leaves.length) {
      return "no_effect";
    }
    const one = operation.option === undefined ? leaves[now] : leaves.find(({ id }) => id === operation.option);
    if (!one) {
      return "unknown_option";
    }
    this.#pick(one.id);
    return "done";
  }
}

function TreeView({ model }: ViewProps<TreeModel>): ReactNode {
  const { tiny } = model.onStage.metrics;
  const rows = model.rows();
  const chosen = rows.findIndex((row) => row.node.id === model.chosen());
  // As a keyboard has it for a tree: right opens and left closes. Where there is nothing of that to do they are the dial
  const keyed = (event: KeyboardEvent) => {
    const at = Number((event.target as HTMLElement).dataset.row ?? -1);
    const row = rows[at];
    if (row?.branch && model.usable() && ((event.key === "ArrowRight" && !model.isOpen(row.node.id)) || (event.key === "ArrowLeft" && model.isOpen(row.node.id)))) {
      model.flip(row.node.id, event.key === "ArrowRight");
      event.preventDefault();
      event.stopPropagation();
    }
  };
  return (
    <div {...rootProps(model)} className="arx-picking">
      {model.labelShown() && (
        <span className="arx-block-head arx-line" aria-hidden="true">
          {model.labelShown()}
        </span>
      )}
      <div role="tree" aria-label={model.called()} onKeyDown={keyed}>
        {rows.map(({ node, level, branch }, i) => {
          const picked = !branch && node.id === model.chosen();
          return (
            <button
              key={node.id}
              type="button"
              role="treeitem"
              className="arx-picking-row"
              data-row={i}
              aria-level={level + 1}
              aria-expanded={branch ? model.isOpen(node.id) : undefined}
              aria-selected={branch ? undefined : picked}
              ref={model.stopRef(i)}
              disabled={!model.enabled()}
              tabIndex={model.tabIndex(i, chosen)}
              data-arx-mark={model.dialMark(i)}
              data-arx-on={picked || undefined}
              style={vars({ "--level": Math.min(level, 6) })}
              {...pressProps(model, () => model.tapped(i))}
            >
              <span className="arx-tree-arrow">{branch && <Icon icon={model.isOpen(node.id) ? "chevron_down" : "chevron_right"} size={sizes.icon.small} />}</span>
              {node.icon && !tiny && <Icon icon={node.icon} size={sizes.icon.small} />}
              <span className="arx-line arx-picking-label">{node.label}</span>
              {node.detail && !tiny && <span className="arx-line arx-picking-detail">{node.detail}</span>}
              {picked && <Icon icon="check" size={sizes.icon.small} weight={1.4} />}
            </button>
          );
        })}
      </div>
      <Changed model={model} />
    </div>
  );
}
export const Tree = /* @__PURE__ */ define<TreeOptions, TreeHandle, TreeModel>("tree", TreeModel, TreeView, defaults.tree, begins.tree);

// --- TransferList ------------------------------------------------------------------------------------------------------------------------

class TransferListModel extends Control<TransferListOptions> implements TransferListHandle {
  #refused: Reason | null = null;

  constructor(stage: StageCore, options: Complete<TransferListOptions>, common: CommonProps) {
    super(stage, options, common);
    this.options.chosen = this.#kept(options.chosen);
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "transfer");
  }
  override suffixes(): readonly string[] {
    return ["-available", "-chosen"];
  }
  protected override ownName(): string {
    return this.options.label;
  }
  items(): Required<TransferItem>[] {
    const { items } = this.options;
    const ids = idsOf(items.length, (i) => items[i] ?? {});
    return items.map(({ label = "" }, i) => ({ label, id: ids[i] ?? "" }));
  }
  /** Each once, and nothing that isn't an item. */
  #kept(chosen: readonly string[]): string[] {
    const there = new Set(this.items().map((one) => one.id));
    return [...new Set(chosen)].filter((id) => there.has(id));
  }
  chosen(): string[] {
    return [...this.options.chosen];
  }
  /** Those of the first list and those of the second. */
  lists(): readonly [Required<TransferItem>[], Required<TransferItem>[]] {
    const { chosen } = this.options;
    const items = this.items();
    return [items.filter((one) => !chosen.includes(one.id)), chosen.flatMap((id) => items.find((one) => one.id === id) ?? [])];
  }
  isFull(): boolean {
    return this.options.most > 0 && this.options.chosen.length >= this.options.most;
  }
  override stops(): number {
    return this.options.items.length;
  }
  override stopName(stop: number): string {
    return this.lists().flat()[stop]?.id ?? "";
  }
  refused(): Reason | null {
    return this.#refused;
  }
  #forgive(): void {
    if (this.#refused) {
      this.#refused = null;
      this.notify();
    }
  }
  override left(): void {
    this.#forgive();
  }
  override stopReached(): void {
    this.#forgive();
  }
  #put(chosen: readonly string[]): void {
    const kept = this.#kept(chosen);
    if (!same(kept, this.options.chosen)) {
      this.#forgive();
      this.rearranged(() => {
        this.options.chosen = kept;
      });
      this.changed();
    }
  }
  setChosen(ids: string[]): void {
    this.#put(ids);
  }
  setItems(items: TransferItem[]): void {
    this.rearranged(() => this.#replace(items));
    this.changed();
  }
  #replace(items: TransferItem[]): void {
    this.options.items = items;
    this.options.chosen = this.#kept(this.options.chosen);
  }
  protected override takes(key: keyof TransferListOptions, value: Complete<TransferListOptions>[keyof TransferListOptions]): boolean {
    if (key === "items") {
      this.#replace(value as TransferItem[]);
      return true;
    }
    if (key === "chosen") {
      this.#put(value as string[]);
      return true;
    }
    return false;
  }
  /** To the other list, and the dial goes along if it is on it: another press takes it back. */
  #move(id: string): void {
    const { chosen } = this.options;
    if (!chosen.includes(id) && this.isFull()) {
      this.#refused = this.onStage.because("too_many");
      this.notify();
      return;
    }
    this.#put(chosen.includes(id) ? chosen.filter((one) => one !== id) : [...chosen, id]);
    this.tell(this.options.onChange, this.chosen());
  }
  override activate(stop: number): void {
    const id = this.stopName(stop);
    if (id) {
      this.#move(id);
    }
  }
  nameOf(second: boolean): string {
    const { availableLabel, chosenLabel } = this.options;
    return (second ? chosenLabel : availableLabel) || this.onStage.word(second ? "chosen" : "available");
  }
  /** Which of a list the dial is on, or -1. */
  #on(second: boolean): number {
    const [first, last] = this.lists();
    const at = this.focusedStop() - (second ? first.length : 0);
    return at >= 0 && at < (second ? last : first).length ? at : -1;
  }
  override describe(): Affordance[] {
    const label = this.label();
    return this.lists().map((items, i) => {
      const part = this.nameOf(i === 1);
      const one = this.list(
        { items: items.map((item) => ({ id: item.id, label: item.label })), itemsStart: 0, total: items.length, focused: this.#on(i === 1) },
        { id: this.id() + (i ? "-chosen" : "-available"), label: label ? this.onStage.word("label_and_part", { label, part }) : part },
      );
      return i ? one : this.quiet(one); // What is chosen is the value
    });
  }
  override perform(which: string, operation: Operation): Result {
    const second = which === `${this.id()}-chosen`;
    const items = this.lists()[second ? 1 : 0];
    const now = this.#on(second);
    if (operation.op === "move" || operation.op === "focus") {
      const to = movedTo(operation, now, items.length);
      return typeof to === "number" ? this.lead(to + (second ? this.stops() - items.length : 0)) : to;
    }
    if (operation.op !== "select") {
      return "unsupported";
    }
    if (!items.length) {
      return "no_effect";
    }
    const one = operation.option === undefined ? items[now] : items.find((item) => item.id === operation.option);
    if (!one) {
      return "unknown_option"; // It may have gone to the other list by now
    }
    if (!second && this.isFull()) {
      return "no_effect";
    }
    this.#move(one.id);
    return "done";
  }
}

function TransferListView({ model }: ViewProps<TransferListModel>): ReactNode {
  const stage = model.onStage;
  const { most } = model.options;
  const lists = model.lists();
  const refused = model.refused();
  let stop = 0;
  return (
    <div {...rootProps(model)} className="arx-picking arx-transfer" role="group" aria-label={model.label() || undefined}>
      {lists.map((items, i) => {
        const second = i === 1;
        const wrong = second && refused !== null;
        return (
          <div key={second ? "chosen" : "available"} role="group" aria-label={model.nameOf(second)}>
            <span className="arx-block-head arx-transfer-head">
              <span className="arx-line">{model.nameOf(second)}</span>
              <span className="arx-picking-detail" role={second ? "status" : undefined} data-arx-wrong={wrong || undefined}>
                {wrong ? refused.words : second && most > 0 ? stage.word("digits_of", { n: items.length, all: most }) : items.length}
              </span>
            </span>
            {items.length === 0 && <span className="arx-picking-row arx-picking-none">{stage.word("none")}</span>}
            {items.map(({ id, label }) => {
              const at = stop++;
              return (
                <button
                  key={id}
                  type="button"
                  className="arx-picking-row"
                  aria-label={stage.word("label_and_part", { label, part: stage.word(second ? "part_remove" : "part_add") })}
                  ref={model.stopRef(at)}
                  disabled={!model.enabled()}
                  tabIndex={model.tabIndex(at)}
                  data-arx-mark={model.dialMark(at)}
                  data-arx-no-more={(!second && model.isFull()) || undefined}
                  {...pressProps(model, () => model.tapped(at))}
                >
                  <span className="arx-line arx-picking-label">{label}</span>
                  <Icon icon={second ? "minus" : "plus"} size={sizes.icon.small} weight={1.3} />
                </button>
              );
            })}
          </div>
        );
      })}
      <Changed model={model} />
    </div>
  );
}
export const TransferList = /* @__PURE__ */ define<TransferListOptions, TransferListHandle, TransferListModel>("transfer_list", TransferListModel, TransferListView, defaults.transfer_list, begins.transfer_list);

// --- TagField ------------------------------------------------------------------------------------------------------------------------------

const LONGEST = 40;
/** What the last place is called among the others. No tag has an id with that in it. */
const ANOTHER = "+";

/**
 * Short texts that can be added and taken away, each once. A press on one takes it away. The last place is the platform's own input: a comma or
 * Enter adds what was typed, and Backspace takes away the last one when nothing is.
 */
class TagFieldModel extends TypingField<TagFieldOptions> implements TagFieldHandle {
  readonly what = "tags";
  #draft = "";

  tags(): string[] {
    return [...this.options.tags];
  }
  text(): string {
    return this.options.tags.join(", ");
  }
  override said(): string {
    return this.text();
  }
  draft(): string {
    return this.#draft;
  }
  override suffixes(): readonly string[] {
    return ["-add", "-remove", "-tags"];
  }
  ids(): string[] {
    const { tags } = this.options;
    return idsOf(tags.length, (i) => ({ label: tags[i] ?? "" }));
  }
  #longest(): number {
    return this.options.maxLength > 0 ? this.options.maxLength : LONGEST;
  }
  override parts(): number {
    return this.options.tags.length + 1;
  }
  override stopName(stop: number): string {
    return this.ids()[stop] ?? ANOTHER;
  }
  /** By its name, and not by its number as in a field with parts. */
  protected override stopAfter(name: string): number {
    return Array.from({ length: this.stops() }, (_, i) => this.stopName(i)).indexOf(name);
  }
  override holds(): boolean {
    return false;
  }
  override boxed(): boolean {
    return true;
  }
  override pieces(): Piece[] {
    return [];
  }
  override partName(): string {
    return "";
  }
  override partText(part: number): string {
    return this.options.tags[part] ?? this.#draft;
  }
  protected override change(): void {}
  override hasNote(): boolean {
    return true;
  }
  override note(): string {
    const { most, tags } = this.options;
    return most > 0 ? this.onStage.word("digits_of", { n: tags.length, all: most }) : "";
  }

  // --- What will do ---------------------------------------------------------------------------------------------------------------

  #split(text: string): string[] {
    const all = text.split(",").map((one) => one.trim());
    return all.length === 1 && !all[0] ? [] : all;
  }
  #wrongWith(tags: readonly string[]): ReasonId | null {
    const seen = new Set<string>();
    for (const tag of tags) {
      if (!tag || !letters.isText(tag) || tag.includes(",")) {
        return "not_text";
      }
      if (letters.count(tag) > this.#longest()) {
        return "too_long";
      }
      if (seen.has(letters.upper(tag))) {
        return "already_there";
      }
      seen.add(letters.upper(tag));
    }
    return this.options.most > 0 && tags.length > this.options.most ? "too_many" : null;
  }
  #reason(tags: readonly string[]): Reason | null {
    return this.because(this.#wrongWith(tags) ?? (!tags.length && this.required() ? "required" : null));
  }
  protected override problem(): Reason | null {
    return this.#reason(this.options.tags);
  }
  protected override problemOfNone(): Reason | null {
    return this.problemOf("");
  }
  protected override problemOf(text: string): Reason | null {
    return this.#reason(this.#split(text));
  }

  // --- Setting them ------------------------------------------------------------------------------------------------------------------

  #replace(tags: readonly string[]): void {
    this.rearranged(() => {
      this.options.tags = [...tags];
    });
    this.changed();
  }
  setTags(tags: string[]): boolean {
    if (this.#reason(tags)) {
      return false;
    }
    this.#replace(tags);
    return true;
  }
  protected override hold(text: string): void {
    this.#are(this.#split(text));
  }
  /** Without any. That it has none is what is in it, and nobody has to say that for it: there is no place for none. */
  override clear(): void {
    this.#are([]);
  }
  override isEmpty(): boolean {
    return !this.options.tags.length;
  }
  /** What it has is always known. */
  override setUnknown(): void {}
  #are(tags: string[]): void {
    if (!same(this.options.tags, tags)) {
      this.#replace(tags);
    }
  }
  /** Those that the app says are there, also if they won't do. */
  protected override takes(key: keyof TagFieldOptions, value: Complete<TagFieldOptions>[keyof TagFieldOptions]): boolean {
    if (key !== "tags") {
      return false;
    }
    if (!same(this.options.tags, value)) {
      this.options.tags = [...(value as string[])];
      this.changed();
    }
    return true;
  }
  /** By a person. Not if they won't do, but for the last one of a field that has to have one: that goes, and it says so. */
  #put(tags: readonly string[]): boolean {
    const why = this.#wrongWith(tags);
    if (why) {
      this.refuse(this.onStage.because(why));
      return false;
    }
    if (!same(tags, this.options.tags)) {
      this.#replace(tags);
      this.tell(this.options.onChange, this.tags());
    }
    return true;
  }
  override take(text: string): boolean {
    return !this.problemOf(text) && this.#put(this.#split(text));
  }
  #toLast(): void {
    this.takeDial(this.stops() - 1);
  }
  /** What was typed becomes one. False if it won't do, and then it stays there. */
  addDraft(): boolean {
    const tag = this.#draft.trim();
    if (!tag || !this.#put([...this.options.tags, tag])) {
      return false;
    }
    this.#draft = "";
    this.#toLast();
    this.notify();
    return true;
  }
  #takeAway(index: number): void {
    this.#put(this.options.tags.filter((_, i) => i !== index));
  }
  override activate(stop: number): void {
    if (stop < this.options.tags.length) {
      this.#takeAway(stop);
    } else if (this.#draft) {
      this.addDraft();
    } else if (this.options.most > 0 && this.options.tags.length >= this.options.most) {
      this.refuse(this.onStage.because("too_many"));
    } else if (this.onStage.keyboard === "arx") {
      this.openKeys({ layout: "text", page: "letters", caret: 0 });
      this.#toLast();
    } else {
      this.input()?.focus();
    }
  }

  // --- What is typed ---------------------------------------------------------------------------------------------------------------------

  input(): HTMLElement | null {
    return this.stopElement(this.stops() - 1);
  }
  override typesInto(stop: number): boolean {
    return stop === this.options.tags.length;
  }
  /** What is in the input now. A comma adds what is before it. */
  wrote(text: string): void {
    this.forgive();
    const parts = text.replace(/[\u0000-\u001f\u007f-\u009f]/g, "").split(",");
    this.#draft = parts.shift() ?? "";
    for (const part of parts) {
      if (this.#draft.trim() && !this.addDraft()) {
        break; // It says why, and stays
      }
      this.#draft = part;
    }
    this.#toLast();
    this.notify();
  }
  /** Backspace where nothing was typed. */
  override erase(): void {
    this.forgive();
    if (this.options.tags.length) {
      this.#takeAway(this.options.tags.length - 1);
      this.#toLast();
    }
  }
  /** All of them are added, or none. */
  override paste(text: string): void {
    const all = this.#split(text.trim());
    if (all.length && this.usable()) {
      this.#put([...this.options.tags, ...all]);
    }
  }
  override typedText(): string {
    return this.#draft;
  }
  #withDraft(): ReasonId | null {
    return this.#draft ? this.#wrongWith([...this.options.tags, this.#draft.trim()]) : null;
  }
  override typedNote(): string {
    return this.because(this.#withDraft())?.words ?? "";
  }
  override typedFine(): boolean {
    return this.#withDraft() === null;
  }
  override takeKey(key: string, caret: number): number {
    const count = letters.count(this.#draft);
    const at = clamp(0, caret, count);
    let to = at;
    if (key === "delete") {
      to = Math.max(0, at - 1);
      this.#draft = at > 0 ? letters.remove(this.#draft, to) : this.#draft;
    } else if (letters.isText(key) && key !== "," && count < this.#longest()) {
      this.#draft = letters.insert(this.#draft, at, key);
      to = at + 1;
    }
    this.notify();
    return to;
  }
  override takeTyped(text: string): boolean {
    const before = this.#draft;
    this.#draft = text;
    if (!this.typedFine()) {
      this.#draft = before;
      return false;
    }
    this.notify();
    return true;
  }
  override takeDone(): void {
    this.addDraft();
  }

  // --- For others -------------------------------------------------------------------------------------------------------------------------

  override describe(): Affordance[] {
    const { onStage: stage } = this;
    const id = this.id();
    const named = (part: "part_add" | "part_remove" | "part_tags") => stage.word("label_and_part", { label: this.called(), part: stage.word(part) });
    const { tags } = this.options;
    const items = this.ids().map((one, i) => ({ id: one, label: tags[i] ?? "" }));
    return [
      ...super.describe(),
      this.action({ id: `${id}-add`, label: named("part_add") }),
      ...(tags.length
        ? [this.action({ id: `${id}-remove`, label: named("part_remove"), chooseFrom: `${id}-tags` }), this.list({ items, itemsStart: 0, total: items.length, focused: -1 }, { id: `${id}-tags`, label: named("part_tags") })]
        : []),
    ];
  }
  override perform(which: string, operation: Operation): Result {
    const id = this.id();
    if (which === id) {
      return operation.op === "invoke" && operation.option === undefined ? this.lead(this.stops() - 1) : super.perform(which, operation);
    }
    if (operation.op !== "invoke" || which === `${id}-tags`) {
      return "unsupported";
    }
    if (operation.option === undefined) {
      return "bad_arguments";
    }
    if (which === `${id}-add`) {
      const tags = [...this.options.tags, operation.option.trim()];
      return !this.#wrongWith(tags) && this.#put(tags) ? "done" : "bad_arguments";
    }
    const at = this.ids().indexOf(operation.option);
    if (at < 0) {
      return "unknown_option";
    }
    this.#takeAway(at);
    return "done";
  }
}

function TagFieldView({ model }: ViewProps<TagFieldModel>): ReactNode {
  const names = useFieldNames();
  const stage = model.onStage;
  const tags = model.tags();
  const ids = model.ids();
  const last = tags.length;
  const draft = model.draft();
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  useLayoutEffect(() => {
    if (input.current && !composing.current && input.current.value !== draft) {
      input.current.value = draft;
    }
  });
  const wrote = (event: FormEvent<HTMLInputElement>) => {
    if (model.usable() && !composing.current) {
      model.wrote(event.currentTarget.value);
    }
  };
  const pasted = (event: ClipboardEvent) => {
    event.preventDefault();
    model.paste(event.clipboardData.getData("text"));
  };
  const keyed = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      event.stopPropagation(); // Every key is for the input method now
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.key === "Escape" || !model.usable()) {
      return;
    }
    const empty = event.currentTarget.value === "";
    const back = event.key === "ArrowLeft" && event.currentTarget.selectionEnd === 0;
    if (event.key === "Enter" && !empty) {
      model.addDraft();
    } else if (event.key === "Backspace" && empty) {
      model.erase();
    } else if (stage.keys && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      stage.pass(model, event.key === "ArrowDown" ? 1 : -1);
    } else if (stage.keys && back) {
      stage.turn(-1);
    } else {
      if (event.key !== "Enter") {
        event.stopPropagation(); // It goes through the text, or is typed
      }
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };
  const press = (event: MouseEvent<HTMLElement>) => {
    if (!isElement(event.target) || event.target.closest(".arx-tags > button")) {
      return;
    }
    if (draft && stage.keyboard === "platform" && model.usable()) {
      stage.focus(model, last); // Only the caret goes there
      input.current?.focus();
    } else {
      model.tapped(last);
    }
  };
  const { wrong } = model.aside();
  const full = model.options.most > 0 && tags.length >= model.options.most;
  const add = stage.word("label_and_part", { label: model.label() || stage.word("tags"), part: stage.word("part_add") });
  const look = { "data-arx-flat": "", "data-arx-variant": stage.skin.one_bit ? "outline" : "soft", "data-arx-tone": "neutral" };
  return (
    <>
      <FieldFrame model={model} names={names} grouped press={press}>
        <span className="arx-tags" onPaste={pasted}>
          {tags.map((tag, i) => (
            <button
              key={ids[i]}
              type="button"
              className="arx-tag arx-look"
              {...look}
              aria-label={stage.word("label_and_part", { label: tag, part: stage.word("part_remove") })}
              ref={model.stopRef(i)}
              disabled={!model.enabled()}
              tabIndex={model.tabIndex(i, last)}
              data-arx-mark={model.dialMark(i)}
              {...pressProps(model, () => model.tapped(i))}
            >
              <span className="arx-line">{tag}</span>
              <Icon icon="cross" size={sizes.icon.small * 0.8} />
            </button>
          ))}
          <span className="arx-tag arx-tag-new arx-look" {...look} data-arx-mark={model.dialMark(last)} data-arx-draft={draft ? "" : undefined} data-arx-some={last > 0 || undefined}>
            {/* As wide as what is in it */}
            <span className="arx-tag-room" aria-hidden="true">
              {draft || (last ? "" : stage.word("add"))}
            </span>
            <input
              ref={(element) => {
                const leave = model.stopRef(last)(element);
                input.current = element;
                return () => {
                  input.current = null;
                  leave();
                };
              }}
              className="arx-tag-input"
              type="text"
              inputMode={stage.keyboard === "arx" ? "none" : "text"}
              enterKeyHint="done"
              autoComplete="off"
              tabIndex={model.tabIndex(last, last)}
              aria-label={add}
              aria-describedby={names.aside}
              aria-invalid={(wrong && !model.refused()) || undefined}
              aria-required={model.required() || undefined}
              aria-disabled={full || undefined}
              disabled={!model.enabled()}
              placeholder={last ? undefined : stage.word("add")}
              onChange={wrote}
              onKeyDown={keyed}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={(event) => {
                composing.current = false;
                wrote(event);
              }}
            />
            {!draft && <Icon icon="plus" size={sizes.icon.small * 0.8} />}
          </span>
        </span>
      </FieldFrame>
      <KeysOf model={model} />
    </>
  );
}
export const TagField = /* @__PURE__ */ define<TagFieldOptions, TagFieldHandle, TagFieldModel>("tag_field", TagFieldModel, TagFieldView, defaults.tag_field, begins.tag_field);

// --- ComboBox --------------------------------------------------------------------------------------------------------------------------------

/** A select with more to choose from than anybody wants to turn through: a field over its list narrows it. */
class ComboBoxModel extends SelectModel implements ComboBoxHandle {
  protected override finder(): ReactNode {
    return <Finder id={`${this.id()}-find`} label={this.label()} />;
  }
}

function Finder({ id, label }: { id: string; label: string }): ReactNode {
  const chooser = useContext(ChooserContext);
  const list = useMemo<{ readonly current: ListHandle | null }>(
    () => ({
      get current() {
        return chooser?.inner ?? null;
      },
    }),
    [chooser],
  );
  const place = useRef<HTMLDivElement>(null);
  // Whoever types while the list has the page's focus means the field
  useEffect(() => {
    const around = chooser?.scope.element;
    const typed = (event: globalThis.KeyboardEvent) => {
      const input = place.current?.querySelector("input");
      const own = isElement(event.target) && event.target.matches("input");
      if (input && !own && !event.altKey && !event.ctrlKey && !event.metaKey && event.key !== " " && letters.count(event.key) === 1) {
        input.focus(); // Before the letter gets there
      }
    };
    around?.addEventListener("keydown", typed);
    return () => around?.removeEventListener("keydown", typed);
  }, [chooser]);
  const done = () => {
    const rows = chooser?.inner;
    if (rows instanceof ListModel && rows.count() === 1) {
      rows.nextPart(); // Picks the one that is left
    }
  };
  return (
    <div className="arx-chooser-find" ref={place}>
      <SearchField id={id} list={list} placeholder={label || undefined} onDone={done} />
    </div>
  );
}
const ComboBoxView = ({ model }: ViewProps<ComboBoxModel>): ReactNode => <SelectView model={model} icon="search" />;
export const ComboBox = /* @__PURE__ */ define<ComboBoxOptions, ComboBoxHandle, ComboBoxModel>("combo_box", ComboBoxModel, ComboBoxView, defaults.combo_box, begins.combo_box);

// --- Stepper ----------------------------------------------------------------------------------------------------------------------------------

/** What it is without any units. */
const PLAIN: Required<Unit> = { label: "", id: "", factor: 1, offset: 0, step: 0 };

/** A number, always kept in the first unit. Another one is only another way to show it, so going there and back changes nothing. */
class StepperModel extends Control<StepperOptions> implements StepperHandle {
  /** As it was converted, with more digits than others get, or going back to the unit it was set in would give another number. */
  #value: number;
  /** While nobody knows it `#value` is the lowest one, only to have a number. */
  #known: boolean;
  #unit: string;
  #onUnit = false;

  constructor(stage: StageCore, options: Complete<StepperOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#known = Number.isFinite(options.value);
    this.#value = this.#kept(options.value ?? Number.NaN);
    this.#unit = options.unit;
  }
  #kept(value: number): number {
    const { min, max } = this.options;
    return within(min, value, Math.max(min, max), this.#value ?? min); // What isn't a number changes nothing
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label);
  }
  override suffixes(): readonly string[] {
    return ["-unit"];
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override stops(): number {
    return 1;
  }
  override holds(): boolean {
    return true;
  }
  override arrow(arrow: Arrow): number {
    return arrow === "right" || arrow === "up" ? 1 : -1;
  }
  units(): Required<Unit>[] {
    const { units } = this.options;
    const ids = idsOf(units.length, (i) => units[i] ?? {});
    return units.map((one, i) => ({ ...PLAIN, ...one, id: ids[i] ?? "" }));
  }
  /** The number of the one that is shown. If it is gone, or none was said, the first. */
  at(): number {
    return Math.max(0, this.units().findIndex((one) => one.id === this.#unit));
  }
  #now(): Required<Unit> {
    return this.units()[this.at()] ?? PLAIN;
  }
  unit(): string {
    return this.#now().id;
  }
  step(): number {
    return this.#now().step > 0 ? this.#now().step : this.options.step > 0 ? this.options.step : 1;
  }
  value(): number {
    return tidy(this.#value);
  }
  known(): boolean {
    return this.#known;
  }
  setUnknown(): void {
    if (this.#known) {
      this.#known = false;
      this.#value = this.#kept(this.options.min);
      this.changed();
    }
  }
  setMustReach(must: boolean): void {
    if (must !== this.options.mustReach) {
      this.options.mustReach = must;
      this.changed();
    }
  }
  /** That nobody knows it. Otherwise nothing, as the browser says the value. */
  reads(): string {
    const { onStage: stage } = this;
    const [label, value] = [this.label(), stage.word("not_known")];
    return this.#known ? "" : label ? stage.word("label_and_value", { label, value }) : value;
  }
  shown(): number {
    return fromBase(this.#value, this.#now());
  }
  text(value = this.#known ? this.shown() : Number.NaN): string {
    return numberText(value, this.step());
  }
  unitWords(): string {
    return this.#now().label;
  }
  /** In the unit that is shown. One may count the other way. */
  ends(): readonly [number, number] {
    const [a, b] = [fromBase(this.options.min, this.#now()), fromBase(this.options.max, this.#now())];
    return a <= b ? [a, b] : [b, a];
  }
  setValue(value: number): void {
    const next = this.#kept(value);
    if (next !== this.#value || (!this.#known && Number.isFinite(value))) {
      this.#value = next;
      this.#known = true;
      this.changed();
    }
  }
  setUnit(id: string): boolean {
    const there = this.units().some((one) => one.id === id);
    if (there && id !== this.unit()) {
      this.#unit = id;
      this.changed();
    }
    return there;
  }
  protected override takes(key: keyof StepperOptions, value: Complete<StepperOptions>[keyof StepperOptions]): boolean {
    if (key === "value") {
      if (value === null) {
        this.setUnknown();
      } else if (value !== this.value() || !this.#known) {
        this.setValue(value as number);
      }
      return true;
    }
    if (key === "unit") {
      if (!this.setUnit(value as string) && !value) {
        this.setUnit(this.units()[0]?.id ?? "");
      }
      return true;
    }
    if (key === "min" || key === "max") {
      this.options[key] = value as number;
      if (this.#known) {
        this.setValue(this.#value);
      } else {
        this.#value = this.#kept(this.options.min);
      }
      return true;
    }
    return false;
  }
  /** What a person sets, in the unit that is shown. False if it is that already. */
  put(shown: number): boolean {
    const [before, known] = [this.#value, this.#known];
    this.setValue(toBase(shown, this.#now()));
    if (this.#value === before && this.#known === known) {
      return false;
    }
    this.tell(this.options.onChange, this.value(), this.unit());
    return true;
  }
  /** While nobody knows the value nothing says what one step more would be. */
  nudge(steps: number): boolean {
    return this.#known && this.put(stepped(this.shown(), this.step(), steps));
  }
  showUnit(index: number): void {
    if (index !== this.at()) {
      this.setUnit(this.units()[index]?.id ?? "");
      this.tell(this.options.onChange, this.#known ? this.value() : null, this.unit());
    }
  }
  override turned(steps: number): void {
    if (this.#onUnit) {
      this.showUnit(turnedBy(this.at(), steps, this.units().length));
    } else {
      this.nudge(steps);
    }
  }
  /** The number, and then its unit if there are several. */
  override nextPart(): boolean {
    if (this.#onUnit || this.units().length < 2) {
      return false;
    }
    this.#onUnit = true;
    return true;
  }
  override part(): number {
    return this.#onUnit ? 1 : 0;
  }
  override setPart(part: number): void {
    if (part !== this.part()) {
      this.#onUnit = part === 1;
      this.notify();
    }
  }
  unitName(): string {
    const { onStage: stage } = this;
    const label = this.label();
    return label ? stage.word("label_and_part", { label, part: stage.word("part_unit") }) : stage.word("unit");
  }
  /** Brought to its step only by as much as converting it took it away from that. */
  #tidy(value: number): number {
    return stepped(value, this.step() / 1000, 0);
  }
  override describe(): Affordance[] {
    const [min, max] = this.ends();
    const units = this.units();
    const items = units.map(({ id, label }, i) => ({ id, label, chosen: i === this.at() }));
    return [
      this.range(this.#known ? this.#tidy(this.shown()) : null, min, max, this.step(), { unit: this.unitWords(), ...(this.options.mustReach ? { mustReach: true } : {}) }),
      ...(units.length > 1 ? [this.quiet(this.list({ items, itemsStart: 0, total: items.length, focused: this.at(), sets: true }, { id: `${this.id()}-unit`, label: this.unitName() }))] : []),
    ];
  }
  override perform(which: string, operation: Operation): Result {
    if (which === this.id()) {
      if (operation.op === "nudge") {
        return this.nudge(operation.delta) ? "done" : "no_effect";
      }
      if (operation.op !== "set") {
        return "unsupported";
      }
      if (operation.option || typeof operation.value !== "number") {
        return "bad_arguments";
      }
      this.put(this.#tidy(stepped(operation.value, this.step(), 0)));
      return "done";
    }
    const units = this.units();
    if (operation.op === "move" || operation.op === "focus") {
      const to = movedTo(operation, this.at(), units.length);
      if (typeof to !== "number") {
        return to;
      }
      this.showUnit(to);
      return "done";
    }
    if (operation.op !== "select") {
      return "unsupported";
    }
    const at = operation.option === undefined ? this.at() : units.findIndex((one) => one.id === operation.option);
    if (at < 0) {
      return "unknown_option";
    }
    this.showUnit(at);
    return "done";
  }
  /** A press on the minus, the plus or the unit, which takes hold of it too. */
  pressed(what: -1 | 1 | "unit"): void {
    this.tapped(0);
    if (what === "unit") {
      this.showUnit(turnedBy(this.at(), 1, this.units().length));
    } else {
      this.nudge(what);
    }
  }
}

function StepperView({ model }: ViewProps<StepperModel>): ReactNode {
  const units = model.units();
  const [low, high] = model.ends();
  const shown = model.shown();
  const label = model.label();
  const unit = model.unitWords();
  const text = model.text();
  const set = (value: number) => {
    if (model.known()) {
      model.nudge(Math.round((value - shown) / model.step()));
    } else if (saysWhereTo(value, { min: low, max: high, step: model.step() })) {
      model.put(value);
    }
  };
  const side = (by: -1 | 1) => (
    <button
      type="button"
      tabIndex={-1}
      className="arx-number-side"
      aria-label={`${label} ${by > 0 ? "+" : "-"}${model.text(model.step())}`.trim()}
      disabled={!model.enabled() || !model.known() || (by > 0 ? shown >= high : shown <= low)}
      {...pressProps(model, () => model.pressed(by))}
    >
      <Icon icon={by > 0 ? "plus" : "minus"} size={sizes.icon.small} weight={1.4} />
    </button>
  );
  return (
    <div {...rootProps(model)} className="arx-stepper" role="group" aria-label={label || undefined}>
      {model.labelShown() && (
        <span className="arx-block-head arx-line" aria-hidden="true">
          {model.labelShown()}
        </span>
      )}
      <div className="arx-stepper-box" data-arx-mark={model.dialMark(0)} {...pressProps(model, () => model.tapped(0))}>
        {side(-1)}
        <span className="arx-stepper-middle">
          <span className="arx-stepper-value" aria-hidden="true" data-arx-held={(model.looksHeld() && model.part() === 0) || undefined}>
            {text}
          </span>
          {units.length > 0 && (
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className="arx-stepper-unit"
              data-arx-held={(model.looksHeld() && model.part() === 1) || undefined}
              data-arx-several={units.length > 1 || undefined}
              disabled={!model.enabled() || units.length < 2}
              {...pressProps(model, () => model.pressed("unit"))}
            >
              {/* As wide as the widest */}
              {units.map((one) => (
                <span key={one.id} data-arx-on={one.id === model.unit() || undefined}>
                  {one.label}
                </span>
              ))}
            </button>
          )}
        </span>
        {side(1)}
      </div>
      <NativeRange model={model} label={label} value={shown} min={low} max={high} step={model.step()} text={!model.known() ? model.onStage.word("not_known") : unit ? `${text} ${unit}` : text} onSet={set} />
      {units.length > 1 && <NativeRange model={model} part={1} label={model.unitName()} value={model.at()} min={0} max={units.length - 1} step={1} text={unit} onSet={(index) => model.showUnit(index)} />}
      <Changed model={model} />
    </div>
  );
}
export const Stepper = /* @__PURE__ */ define<StepperOptions, StepperHandle, StepperModel>("stepper", StepperModel, StepperView, defaults.stepper, begins.stepper);
