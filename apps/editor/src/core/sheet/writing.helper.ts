import type { TNullable } from "@eoussama/core";
import type { ISheetChange, ISheetOutline, ISheetRange, ISheetRule, ISheetSlot, TSheetProperty, TSheetSetFields } from "@satd/dsl";
import type { IDocument, ITextDraw } from "@satd/model";

import type { ISheetDetachment, ISheetFragment, ISheetPart, ISheetPatch, ISheetReading, ISheetWritten } from "../types/sheet.type.ts";

import {
  applySheetChanges,
  composeSheetChanges,
  editSheet,
  ESheetEditKind,
  ESheetEffectKind,
  ESheetProblemCode,
  ESheetProperty,
  ESheetTokenKind,
  findSheetSlot,
  formatSheetName,
  formatSheetText,
  getIndent,
  getIndentUnit,
  getSlotIndent,
  insertSheetDeclarations,
  insertSheetRule,
  isBlank,
  parseSheet,
  printSheet,
  removeSheetRule,
  toDerivedId,
  tokenizeSheet,
} from "@satd/dsl";
import { isSaid } from "./document.helper.ts";
import { createFragment } from "./fragment.helper.ts";
import { patchSheet, readSheet, rereadSheet, toPart } from "./reading.helper.ts";
import { isAlike, isSameTextDraw } from "./same.helper.ts";



/*
 * Writing what changed in a document into the text it is written as, and leaving the rest of the text as it was typed.
 *
 * What a change becomes in the text is the package's to say (docs/dsl.md, "Writing a change back"): each TextDraw that changed
 * has its rule handed to editSheet by itself (fragment.helper.ts says why), and a rule that comes, goes or moves is put in and taken out
 * by the functions editSheet does it with. Many TextDraws are written at once here, where the package takes one edit after the other.
 * It is checked as the package checks it: the new text has to say the document, or all of it is printed anew.
 *
 * It is written step by step, a rule in each, so that whoever has thousands to write can let the browser breathe in between.
 */

/**
 * @description
 * How long a text can be to be read whole after a change of its order, in characters. Up to there that takes a few milliseconds.
 */
const SHORT = 60_000;

/**
 * @description
 * How many changes of a long text are read one after the other. Beyond them reading all of the text is sooner done.
 */
const FEW = 24;

/**
 * @description
 * What a rule has to say after it is written
 */
interface IWanted {

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * The TextDraw as the rule said it before, or null for a rule that is to be brought to it whatever it says
   */
  readonly before: TNullable<ITextDraw>;

  /**
   * @description
   * Whether the rule has to write the id, because its name gives it another there
   */
  readonly writesId: boolean;

  /**
   * @description
   * What the user typed last between the braces of the rule, or null when the rule is not the user's
   */
  readonly typed: TNullable<string>;

  /**
   * @description
   * Whether the closing brace of the rule is missing. The rule is given one while it is written, which does not go into the text:
   * where the brace belongs is for the user to say.
   */
  readonly isOpen: boolean;
}

/**
 * @description
 * A rule after it was written
 */
interface IRuleWritten {

  /**
   * @description
   * The rule as it is now
   */
  readonly source: string;

  /**
   * @description
   * What was replaced in it
   */
  readonly changes: ReadonlyArray<ISheetChange>;

  /**
   * @description
   * What it says now, or null when the text around it has a say in that
   */
  readonly part: TNullable<ISheetPart>;

  /**
   * @description
   * The properties that followed a named value or arithmetic, and have the value itself now
   */
  readonly detached: ReadonlyArray<TSheetProperty>;
}

/**
 * @description
 * Find the fields of a TextDraw that are other than another has them
 *
 * @param before - The other TextDraw
 * @param after - The TextDraw
 * @returns The fields, or null when there are none
 */
function findFields(before: ITextDraw, after: ITextDraw): TNullable<TSheetSetFields> {
  if (isAlike(before, after)) {
    return null;
  }

  const isSame = <T extends object>(first: T, second: T): boolean => (Object.keys(first) as Array<keyof T>).every(key => first[key] === second[key]);
  const pick = <T extends object>(first: T, second: T): Partial<T> => Object.fromEntries(Object.entries(second).filter(([key, value]) => {
    const old = first[key as keyof T] as unknown;

    return typeof value === "object" && value !== null && typeof old === "object" && old !== null ? !isSame(old, value as object) : old !== value;
  })) as Partial<T>;

  const { id: _id, name: _name, preview, ...fields } = after;
  const { id: _old, name: _was, preview: known, ...values } = before;
  const changed = pick(known, preview);

  return { ...pick(values, fields), ...Object.keys(changed).length > 0 && { preview: changed } };
}

/**
 * @description
 * Take the changes the package made to a fragment as changes of the part it was made for
 *
 * @param changes - The changes
 * @param fragment - The fragment before them
 * @returns The changes, told from the start of the part, or null when one of them is outside of it
 */
function toOwnChanges(changes: ReadonlyArray<ISheetChange>, fragment: ISheetFragment): TNullable<Array<ISheetChange>> {
  const { start, end } = fragment.range;

  // A line that goes right before a brace the rule was lent goes at the end of the rule: under its last line, and not before the next one.
  const own = changes.map(change => change.start === end + 1 && change.end === change.start ? { start: end, end, text: `\n${change.text.replace(/\n$/, "")}` } : change);

  return own.every(change => change.start >= start && change.end <= end) ? own.map(change => ({ ...change, start: change.start - start, end: change.end - start })) : null;
}

/**
 * @description
 * Work out what to replace in a rule for it to have a name, and to write its id when its name gives it another
 *
 * @param fragment - The rule, as a text of its own
 * @param rule - The rule as the package read it there
 * @param wanted - What it has to say
 * @param unit - What the text indents by
 * @returns What to replace in the fragment
 */
function identify(fragment: ISheetFragment, rule: ISheetRule, wanted: IWanted, unit: string): Array<ISheetChange> {
  const changes: Array<ISheetChange> = [];
  const { id, name } = wanted.textdraw;
  const line = `${ESheetProperty.ID}: ${formatSheetText(id)};`;
  const last = rule.declarations.findLast(declaration => declaration.property === ESheetProperty.ID);

  if (rule.name !== name) {
    changes.push({ ...rule.head, text: `${formatSheetName(name)}${rule.head.end === rule.head.start ? " " : ""}` });
  }

  if (wanted.writesId) {
    changes.push(last === undefined ? insertSheetDeclarations(fragment.source, rule, [line], "\n", unit) : { start: last.start, end: last.end, text: line });
  }

  return changes;
}

/**
 * @description
 * Write what a rule has to say into it
 *
 * @param reading - What the text says, for what the rule depends on
 * @param group - The group the rule stands in, or is put in, as its place among the groups, or null
 * @param source - The rule as it is written, which may have comments before it
 * @param wanted - What it has to say
 * @param unit - What the text indents by
 * @param indent - What the line it starts on is indented by, when that is not written in it
 * @returns The rule after that, or null when it cannot be written in place
 */
function writeRule(reading: ISheetReading, group: TNullable<number>, source: string, wanted: IWanted, unit: string, indent: string = ""): TNullable<IRuleWritten> {
  const frame = { unit, indent, lent: wanted.isOpen ? "\n}" : "" };
  let fragment = createFragment(reading, group, source, frame);
  let sheet = parseSheet(fragment.source);
  let written = source;
  let changes: ReadonlyArray<ISheetChange> = [];
  let detached: ReadonlyArray<TSheetProperty> = [];
  const [rule] = sheet.outline.rules;

  if (rule === undefined) {
    return null;
  }

  const identity = toOwnChanges(identify(fragment, rule, wanted, unit), fragment);

  if (identity === null) {
    return null;
  }

  if (identity.length > 0) {
    changes = identity;
    written = applySheetChanges(source, identity);
    fragment = createFragment(reading, group, written, frame);
    sheet = parseSheet(fragment.source);
  }

  const [said] = sheet.document.textdraws;
  const fields = said === undefined ? null : findFields(wanted.before ?? said, wanted.textdraw);

  if (said !== undefined && fields !== null) {
    // What the user typed stands under the id the rule has here, for the package to find it by.
    const typed = wanted.typed === null ? "" : `typed {\n${ESheetProperty.ID}: ${formatSheetText(said.id)};\n${wanted.typed}\n}`;
    const [error, edited] = editSheet(fragment.source, [{ kind: ESheetEditKind.SET, id: said.id, fields }], typed);
    const own = error === null && !edited.reprinted ? toOwnChanges(edited.changes, fragment) : null;

    if (error !== null || own === null) {
      return null;
    }

    const range = { start: fragment.range.start, end: fragment.range.end + edited.source.length - fragment.source.length };

    detached = edited.effects.filter(effect => effect.kind === ESheetEffectKind.DETACHED).map(effect => effect.property);
    sheet = edited.sheet;
    fragment = { ...fragment, source: edited.source, range };
    changes = changes.length === 0 ? own : composeSheetChanges(source, changes, own);
    written = edited.source.slice(range.start, range.end);
  }

  return { source: written, changes, detached, part: wanted.isOpen ? null : toPart(sheet, fragment) };
}

/**
 * @description
 * Find the TextDraw each TextDraw of a document was before the document changed: the one with the same id,
 * or the one that stood there with the same values where it was given another name and the id that name gives
 *
 * @param before - The TextDraws before
 * @param after - The TextDraws after
 * @returns For each TextDraw after, its place before, or -1 for one that is new
 */
function pairTextDraws(before: ReadonlyArray<ITextDraw>, after: ReadonlyArray<ITextDraw>): Array<number> {
  const places = new Map(before.map((textdraw, index) => [textdraw.id, index]));
  const pairs = after.map(textdraw => places.get(textdraw.id) ?? -1);
  const taken = new Set(pairs);

  for (const [index, textdraw] of after.entries()) {
    const place = (index === 0 ? -1 : pairs[index - 1] ?? -1) + 1;
    const stood = before[place];

    if (pairs[index] === -1 && stood !== undefined && !taken.has(place) && isAlike(stood, textdraw)) {
      pairs[index] = place;
      taken.add(place);
    }
  }

  return pairs;
}

/**
 * @description
 * Find the most of some places that go up, so that as few rules as can be are moved for all of them to be in order
 *
 * @param places - The places, of which -1 is none
 * @returns The indexes of those that stay
 */
function findRising(places: ReadonlyArray<number>): Set<number> {
  const ends: Array<number> = [];
  const links: Array<number> = [];

  for (const [index, place] of places.entries()) {
    let [low, high] = [0, ends.length];

    while (low < high) {
      const middle = (low + high) >> 1;

      if ((places[ends[middle] ?? 0] ?? 0) < place) {
        low = middle + 1;
      }
      else {
        high = middle;
      }
    }

    links.push(low === 0 ? -1 : ends[low - 1] ?? -1);

    if (place !== -1) {
      ends[low] = index;
    }
  }

  const staying = new Set<number>();
  let last = ends.at(-1) ?? -1;

  while (last !== -1) {
    staying.add(last);
    last = links[last] ?? -1;
  }

  return staying;
}

/**
 * @description
 * Find the rules that stay where they are, so that the others are moved around them. Where it is known which TextDraws were moved,
 * the rest stay, though it may take fewer moves the other way around: a rule that was not touched is not to leave its group.
 *
 * @param places - The place each TextDraw had before, or -1
 * @param moved - The indexes of those that were moved, as far as that is known
 * @returns The indexes of those that stay
 */
function findStaying(places: ReadonlyArray<number>, moved: ReadonlySet<number>): Set<number> {
  const staying = findRising(places.map((place, index) => moved.has(index) ? -1 : place));
  const next = places.map(() => Number.POSITIVE_INFINITY);
  let last = -1;

  for (let index = places.length - 2; index >= 0; index--) {
    next[index] = staying.has(index + 1) ? places[index + 1] ?? 0 : next[index + 1] ?? 0;
  }

  // One that was moved and still stands between the same two stays as well.
  for (const [index, place] of places.entries()) {
    if (place > last && place < (next[index] ?? 0)) {
      staying.add(index);
    }

    last = staying.has(index) ? place : last;
  }

  return staying;
}

/**
 * @description
 * Tell which rules have to write their id: those whose name, or the id they write, gives them another among the ones above them
 *
 * @param after - The TextDraws, in their new order
 * @param claims - The id each writes already, or null
 * @returns The indexes of those that have to
 */
function findUnnamed(after: ReadonlyArray<ITextDraw>, claims: ReadonlyArray<TNullable<string>>): Set<number> {
  const taken = new Set<string>();
  const cursors = new Map<string, number>();
  const unnamed = new Set<number>();

  for (const [index, { id, name }] of after.entries()) {
    const claim = claims[index] ?? null;

    if ((claim !== null && !taken.has(claim) ? claim : toDerivedId(name, taken, cursors)) !== id) {
      unnamed.add(index);
    }

    taken.add(id);
  }

  return unnamed;
}

/**
 * @description
 * Take what was read of a text as the outline the package finds places by
 *
 * @param reading - What the text says
 * @returns The outline, as far as places go
 */
function toOutline(reading: ISheetReading): ISheetOutline {
  const origin = { x: 0, y: 0 };

  return {
    rules: reading.rules.map(rule => ({ ...rule, offset: origin, declarations: [] })),
    groups: reading.groups.map(group => ({ ...group, origin, declarations: [], rules: [] })),
    definitions: [],
    name: null,
  };
}

/**
 * @description
 * List the comments right before a rule or a group, as far up as the block before it
 *
 * @param reading - What the text says
 * @param start - Where the rule or the group starts
 * @returns Where each comment stands
 */
function listComments(reading: ISheetReading, start: number): Array<ISheetRange> {
  let from = 0;

  for (const { open, end } of [...reading.rules, ...reading.groups]) {
    from = Math.max(from, end <= start ? end : 0, open < start ? open + 1 : 0);
  }

  return tokenizeSheet(reading.source.slice(from, start)).tokens.filter(token => token.kind === ESheetTokenKind.COMMENT).map(token => ({ start: token.start + from, end: token.end + from }));
}

/**
 * @description
 * Tell which group what is written into a slot stands in
 *
 * @param outline - The outline the slot was found in
 * @param slot - The block it goes after or before
 * @returns The group, as its place among the groups, or null
 */
function findSlotGroup(outline: ISheetOutline, slot: ISheetSlot): TNullable<number> {
  const block = slot.after ?? slot.before;

  return outline.groups.find(group => group === block)?.parent ?? outline.rules.find(rule => rule === block)?.group ?? null;
}

/**
 * @description
 * Indent a rule for the place it is put in, with its comments
 *
 * @param text - The rule, from the start of the first line that goes with it
 * @param own - What it is indented by
 * @param indent - What its new place is indented by
 * @returns The rule
 */
function indentRule(text: string, own: string, indent: string): string {
  return text.split("\n").map(line => line.startsWith(own) && !isBlank(line) ? `${indent}${line.slice(own.length)}` : line).join("\n");
}

/**
 * @description
 * Read a text after changes of it, one after the other where they are few, or all of it
 *
 * @param reading - What the text said before
 * @param source - The text now
 * @param changes - What was replaced in it, none over another
 * @returns What it says now
 */
function follow(reading: ISheetReading, source: string, changes: ReadonlyArray<ISheetChange>): ISheetReading {
  if (source.length <= SHORT || changes.length > FEW) {
    return readSheet(source);
  }

  let current: TNullable<ISheetReading> = reading;

  // From the last to the first, so that each stands where it is told to.
  for (const change of changes.toReversed()) {
    current = current === null ? null : rereadSheet(current, applySheetChanges(current.source, [change]), change);
  }

  return current ?? readSheet(source);
}

/**
 * @description
 * Have what the user typed last go by the ids its TextDraws have now, so that what the user wrote for one is still told from what was not
 *
 * @param typed - What the text the user typed last says
 * @param before - The TextDraws before
 * @param after - The TextDraws after
 * @param pairs - The place each TextDraw had before
 * @returns What it says, under the ids there are now
 */
function followIds(typed: TNullable<ISheetReading>, before: ReadonlyArray<ITextDraw>, after: ReadonlyArray<ITextDraw>, pairs: ReadonlyArray<number>): TNullable<ISheetReading> {
  const renamed = new Map(after.flatMap(({ id }, index) => {
    const old = before[pairs[index] ?? -1]?.id ?? id;

    return old === id ? [] : [[old, id] as const];
  }));

  return typed === null || renamed.size === 0 ? typed : { ...typed, rules: typed.rules.map(rule => ({ ...rule, id: renamed.get(rule.id) ?? rule.id })) };
}

/**
 * @description
 * Everything the steps of one writing share
 */
interface IWork {

  /**
   * @description
   * What the text says
   */
  readonly reading: ISheetReading;

  /**
   * @description
   * The TextDraws it is to say
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The place each of them had before, or -1 for one that is new
   */
  readonly pairs: ReadonlyArray<number>;

  /**
   * @description
   * The indexes of those whose rules stay where they are
   */
  readonly staying: ReadonlySet<number>;

  /**
   * @description
   * Whether the rule of one says it already, and need not write its id
   */
  readonly isSettled: (index: number, textdraw: ITextDraw) => boolean;

  /**
   * @description
   * What each has its rule say
   */
  readonly wanted: (index: number, textdraw: ITextDraw) => IWanted;

  /**
   * @description
   * What the text indents by
   */
  readonly unit: string;

  /**
   * @description
   * What is to be replaced in the text, which the steps add to
   */
  readonly changes: Array<ISheetChange>;

  /**
   * @description
   * What no longer follows a named value or arithmetic, which the steps add to
   */
  readonly detached: Array<ISheetDetachment>;
}

/**
 * @description
 * Bring the rules that stay where they are to their TextDraws, one in each step
 *
 * @param work - What is written
 * @returns The rules that were changed, none when only all of the text tells what they say now, or null when one cannot be written in place
 */
function* rewriteRules(work: IWork): Generator<void, TNullable<ReadonlyArray<ISheetPatch>>> {
  const { changes, isSettled, pairs, reading, staying, textdraws, unit, wanted } = work;
  const patches: Array<ISheetPatch> = [];
  let isWhole = !reading.faults.some(fault => fault.code === ESheetProblemCode.UNCLOSED_BLOCK);

  for (const [index, textdraw] of textdraws.entries()) {
    const place = pairs[index] ?? -1;
    const rule = staying.has(index) ? reading.rules[place] : undefined;

    if (rule === undefined || isSettled(index, textdraw)) {
      continue;
    }

    const target = wanted(index, textdraw);
    const written = writeRule(reading, rule.group, reading.source.slice(rule.start, rule.end), target, unit, getIndent(reading.source, rule.start));

    if (written === null) {
      return null;
    }

    const { detached, part } = written;
    const [read, said] = [part?.rules[0], part?.textdraws[0]];

    work.detached.push(...detached.map(property => ({ name: textdraw.name, property })));
    changes.push(...written.changes.map(change => ({ ...change, start: change.start + rule.start, end: change.end + rule.start })));

    if (part !== null && read !== undefined && said !== undefined) {
      patches.push({ index: place, rule: { ...read, id: textdraw.id }, textdraw: { ...said, id: textdraw.id }, faults: part.faults, by: written.source.length - (rule.end - rule.start) });
    }
    else {
      isWhole = false;
    }

    yield;
  }

  return isWhole ? patches : [];
}

/**
 * @description
 * Take out the rules of TextDraws that are gone, and put in those of the ones that are new or stand elsewhere in the order.
 * A rule that moves goes with its comments, as it is written, and is brought to what it has to say where it lands.
 *
 * @param work - What is written
 * @returns Whether all of it could be written in place
 */
function* rearrangeRules(work: IWork): Generator<void, boolean> {
  const { changes, pairs, reading, staying, textdraws, unit, wanted } = work;
  const { source } = reading;
  const outline = toOutline(reading);
  const kept = new Set([...staying].map(index => pairs[index]));
  const rest = outline.rules.filter((_, place) => kept.has(place));
  const removals = new Map<number, string>();
  const gaps: Array<ISheetChange> = [];
  let current = source;
  let run: Array<string> = [];
  let passed = 0;
  let slot = findSheetSlot(outline, rest, 0);
  let group = findSlotGroup(outline, slot);

  // From the last to the first: each is taken out of the text as the ones after it leave it, so that of the blank lines
  // around several that go together one stays, and where it stands is told as in the text there was.
  for (const [place, rule] of [...reading.rules.entries()].reverse()) {
    if (kept.has(place)) {
      continue;
    }

    const { change, text } = removeSheetRule(current, listComments(reading, rule.start), rule);
    let { end } = change;

    // A rule that shares its line is given without what the line is indented by.
    removals.set(place, change.start === rule.start ? `${getIndent(source, rule.start)}${text}` : text);
    current = applySheetChanges(current, [change]);

    for (let gap = gaps.at(-1); gap !== undefined && end > gap.start; gap = gaps.at(-1)) {
      end = gap.end + end - gap.start;
      gaps.pop();
    }

    gaps.push({ start: change.start, end, text: "" });

    yield;
  }

  changes.push(...gaps);

  /**
   * @description
   * Put in the rules that go between two that stay, or at either end
   */
  const putIn = (): void => {
    const block = run.join("\n\n");

    if (run.length > 0 && rest.length > 0) {
      changes.push(insertSheetRule(source, slot.before === null ? [] : listComments(reading, slot.before.start), slot, block, "\n"));
    }
    else if (run.length > 0) {
      // With no rule left to stand by, they go where the text ends once the others are gone.
      changes.splice(0, changes.length, ...composeSheetChanges(source, changes, [insertSheetRule(applySheetChanges(source, changes), [], slot, block, "\n")]));
    }

    run = [];
  };

  for (const [index, textdraw] of textdraws.entries()) {
    if (staying.has(index)) {
      putIn();
      passed++;
      slot = findSheetSlot(outline, rest, passed);
      group = findSlotGroup(outline, slot);
      continue;
    }

    const indent = getSlotIndent(source, slot);
    const target = wanted(index, textdraw);
    const place = pairs[index] ?? -1;
    const moved = removals.get(place);
    const text = moved === undefined ? `${indent}${formatSheetName(textdraw.name)} {\n${indent}}` : indentRule(moved, getIndent(source, reading.rules[place]?.start ?? 0), indent);
    const written = writeRule(reading, group, text, { ...target, before: null }, unit);

    if (written === null) {
      return false;
    }

    run.push(written.source);

    yield;
  }

  putIn();

  return true;
}

/**
 * @description
 * Write a change of a document into the text it is written as, a rule in each step
 *
 * @param reading - What the text says
 * @param before - The document the text says
 * @param after - The document it is to say
 * @param typed - What the text the user typed last says, or null when the user typed none of it.
 * A line in no text the user typed was written here, and goes again once the TextDraw has the value without it.
 * @param touched - The ids of the TextDraws the change was made to, which are the ones to move where the order changed
 * @returns The text after that, once the last step is taken
 */
export function* writeSteps(reading: ISheetReading, before: IDocument, after: IDocument, typed: TNullable<ISheetReading>, touched: ReadonlySet<string> = new Set()): Generator<void, ISheetWritten> {
  const { source, rules } = reading;
  const { textdraws } = after;
  const pairs = pairTextDraws(before.textdraws, textdraws);
  const unnamed = findUnnamed(textdraws, pairs.map(place => rules[place]?.claim ?? null));
  const users = new Map(typed?.rules.map(rule => [rule.id, rule]));

  /**
   * @description
   * Tell what the rule of a TextDraw has to say, and what the user typed in it
   *
   * @param index - The place of the TextDraw
   * @param textdraw - The TextDraw
   * @returns What it has to say
   */
  const wanted = (index: number, textdraw: ITextDraw): IWanted => {
    const old = before.textdraws[pairs[index] ?? -1] ?? null;
    const own = old === null ? undefined : users.get(old.id);

    return {
      textdraw,
      before: old,
      writesId: unnamed.has(index),
      typed: own === undefined || typed === null ? null : typed.source.slice(own.open + 1, own.end - (own.closed ? 1 : 0)),
      isOpen: old !== null && rules[pairs[index] ?? -1]?.closed === false,
    };
  };

  /**
   * @description
   * Check if a rule says its TextDraw already, and leaves the id to the name where that gives it
   *
   * @param index - The place of the TextDraw
   * @param textdraw - The TextDraw
   * @returns True if there is nothing to write for it, false otherwise
   */
  const isSettled = (index: number, textdraw: ITextDraw): boolean => {
    const old = before.textdraws[pairs[index] ?? -1];

    return old !== undefined && !unnamed.has(index) && isSameTextDraw(old, textdraw);
  };

  const work: IWork = { isSettled, reading, textdraws, pairs, staying: findStaying(pairs, new Set(textdraws.flatMap(({ id }, index) => touched.has(id) ? [index] : []))), wanted, unit: getIndentUnit(source), changes: [], detached: [] };
  const isNamed = reading.title === null || after.name === before.name;
  const isInPlace = textdraws.length === rules.length && work.staying.size === textdraws.length;

  if (reading.title !== null && !isNamed) {
    work.changes.push({ ...reading.title, text: formatSheetText(after.name) });
  }

  const patches = yield* rewriteRules(work);
  const isWritten = patches !== null && (isInPlace || (yield* rearrangeRules(work)));
  const known = followIds(typed, before.textdraws, textdraws, pairs);

  if (isWritten) {
    const written = applySheetChanges(source, work.changes);
    const changes = composeSheetChanges(source, work.changes, []);
    const next = isInPlace && isNamed && patches.length > 0 ? patchSheet(reading, written, patches) : follow(reading, written, changes);

    if (isSaid(next, after)) {
      // What the text says of a TextDraw is that TextDraw, for whoever tells the two apart by which they are.
      return { reading: { ...next, textdraws: next.textdraws.map((said, index) => isSameTextDraw(said, textdraws[index] ?? said) ? textdraws[index] ?? said : said) }, changes, typed: known, detached: work.detached, reprinted: false };
    }
  }

  const printed = printSheet(after);

  return { reading: readSheet(printed), changes: [{ start: 0, end: source.length, text: printed }], typed: known, detached: [], reprinted: true };
}

/**
 * @description
 * Write a change of a document into the text it is written as, all of it at once
 *
 * @param reading - What the text says
 * @param before - The document the text says
 * @param after - The document it is to say
 * @param typed - What the text the user typed last says, or null when the user typed none of it
 * @param touched - The ids of the TextDraws the change was made to, none unless given
 * @returns The text after that
 */
export function writeSheet(reading: ISheetReading, before: IDocument, after: IDocument, typed: TNullable<ISheetReading>, touched?: ReadonlySet<string>): ISheetWritten {
  const steps = writeSteps(reading, before, after, typed, touched);
  let step = steps.next();

  while (step.done !== true) {
    step = steps.next();
  }

  return step.value;
}
