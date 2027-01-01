import type { TNullable } from "@eoussama/core";
import type { ISheetChange, ISheetDeclaration, ISheetOutline, ISheetRange, ISheetRule, ISheetSlot, TSheetPlanned, TSheetProperty, TSheetSetFields } from "@satd/dsl";
import type { IDocument, IGroup, IPalette, ITextDraw, TMember } from "@satd/model";

import type { ISheetDetachment, ISheetFragment, ISheetLine, ISheetPart, ISheetPatch, ISheetReading, ISheetWritten } from "../types/sheet.type.ts";
import type { IPairing, ISheetLink } from "./palettes.helper.ts";

import { isDefined, isNil } from "@eoussama/core";
import {
  applySheetChanges,
  arrangeSheet,
  composeSheetChanges,
  editSheet,
  ESheetAtWord,
  ESheetEditKind,
  ESheetEffectKind,
  ESheetProblemCode,
  ESheetProperty,
  ESheetTokenKind,
  findSheetSlot,
  findStayingPlaces,
  formatSheetName,
  formatSheetText,
  getIndent,
  getSlotIndent,
  insertSheetDeclarations,
  insertSheetRule,
  isBlank,
  isSameSheetCopy,
  isSameSheetNames,
  parseSheet,
  removeSheetDeclaration,
  removeSheetRule,
  toDerivedId,
  tokenizeSheet,
  writeSheetCopies,
  writeSheetPalettes,
  writeSheetSettingsBlock,
} from "@satd/dsl";
import { EMemberKind, toMembers } from "@satd/model";
import { isSaid, noteWritten, toDocument } from "./document.helper.ts";
import { createFragment, toNaming } from "./fragment.helper.ts";
import { isSameNesting, pairGroups } from "./groups.helper.ts";
import { readIndentUnit } from "./indent.helper.ts";
import { createLink, isSaidPalettes, linkSetting, matchPalettes } from "./palettes.helper.ts";
import { followSheet, patchSheet, readSheet, toPart } from "./reading.helper.ts";
import { isAlike, isFollowingAlike, isSamePart, isSameTextDraw, isTakingAlike } from "./same.helper.ts";
import { isSaidSettings, printText, tellColor } from "./settings.helper.ts";



/*
 * Writing what changed in a document into the text it is written as, and leaving the rest of the text as it was typed.
 *
 * What a change becomes in the text is the package's to say (docs/dsl.md, "Writing a change back"): each TextDraw that changed
 * has its rule handed to editSheet by itself (fragment.helper.ts says why), and a rule that comes, goes or moves is put in and taken out
 * by the functions editSheet does it with. Many TextDraws are written at once here, where the package takes one edit after the other.
 * The palettes are written before anything else, by writeSheetPalettes of the package, and with them every name that goes by one: most rules
 * say what they are to say then. So are the settings of a prefab, by writeSheetSettingsBlock. Where a document has groups, they and the order come next, by arrangeSheet of the package, all of them at once.
 * It is checked as the package checks it: the new text has to say the document, or all of it is printed anew.
 *
 * It is written step by step, a rule in each, so that whoever has thousands to write can let the browser breathe in between.
 */

/**
 * @description
 * What a rule has to say after it is written
 */
interface IWanted {

  /**
   * @description
   * The TextDraw, whose colors follow those of the palettes by the ids the text gives them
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
   * Whether nobody can read the x of its text size, as where it is a place in a group whose origin is half typed.
   * It can be read again once another alignment or font makes a width of it.
   */
  readonly isAstray: boolean;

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
 * Find the fields of a TextDraw that are other than another has them. Which group it is in is no field: that is said by where its rule stands.
 * What its colors follow is one field, which is given whole, and so are the settings of a prefab it takes.
 *
 * @param before - The other TextDraw
 * @param after - The TextDraw
 * @returns The fields, or null when there are none
 */
function findFields(before: ITextDraw, after: ITextDraw): TNullable<TSheetSetFields> {
  const [isFollowing, isTaking] = [isFollowingAlike(before, after), isTakingAlike(before, after)];

  if (isAlike(before, after) && isSamePart(before, after) && isFollowing && isTaking) {
    return null;
  }

  const isSame = <T extends object>(first: T, second: T): boolean => (Object.keys(first) as Array<keyof T>).every(key => first[key] === second[key]);
  const pick = <T extends object>(first: T, second: T): Partial<T> => Object.fromEntries(Object.entries(second).filter(([key, value]) => {
    const old = first[key as keyof T] as unknown;

    return typeof value === "object" && value !== null && typeof old === "object" && old !== null ? !isSame(old, value as object) : old !== value;
  })) as Partial<T>;

  const { group: _group, id: _id, name: _name, named = {}, own, part, preview, settings = {}, ...fields } = after;
  const { group: _around, id: _old, name: _was, named: _known, own: _own, part: _part, preview: known, settings: _settings, ...values } = before;
  const changed = pick(known, preview);

  // What is a part of nothing says nothing of that, which its lines are taken out for.
  const found = { ...pick(values, fields), ...!isFollowing && { named }, ...!isTaking && { settings }, ...part !== undefined && !isSamePart(before, after) && { part, own }, ...Object.keys(changed).length > 0 && { preview: changed } };

  return Object.keys(found).length === 0 ? null : found;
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
 * Work out what to replace in a rule for it to have a name, to write its id when its name gives it another, and to say nothing of a prefab it is no part of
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

  if (wanted.textdraw.part === undefined) {
    changes.push(...rule.declarations.filter(({ property }) => property === ESheetProperty.PART || property === ESheetProperty.OWN).map(declaration => removeSheetDeclaration(fragment.source, declaration)));
  }

  if (wanted.writesId) {
    changes.push(last === undefined ? insertSheetDeclarations(fragment.source, rule, [line], "\n", unit) : { start: last.start, end: last.end, text: line });
  }

  return changes.toSorted((first, second) => first.start - second.start);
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
  const frame = { unit, indent, lent: wanted.isOpen ? "\n}" : "", isFollowing: wanted.textdraw.named !== undefined || wanted.textdraw.settings !== undefined };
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
  const changed = said === undefined ? null : findFields(wanted.before ?? said, wanted.textdraw);
  const fields = wanted.isAstray && (changed?.alignment !== undefined || changed?.font !== undefined) ? { ...changed, textSize: wanted.textdraw.textSize } : changed;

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
    // What a group declares is taken out with it when it is taken apart, and what it says of a prefab is replaced: that takes no more than what stands where.
    groups: reading.groups.map(group => ({ ...group, origin, declarations: group.declarations.map(line => ({ ...line, name: line, values: [] })), rules: [] })),
    // A named value, a palette and the name of the document go above what is grouped around them, and that takes no more than where they stand either.
    definitions: reading.statements.map(range => ({ ...range, name: "", value: null, holds: null })),
    palettes: [],
    settings: [],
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

  /**
   * @description
   * What brings a TextDraw of the document to what the text says of one, and back
   */
  readonly link: ISheetLink;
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
  const refused = reading.faults.filter(fault => fault.code === ESheetProblemCode.DUPLICATE_ID).map(fault => fault.start);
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

    // That an id is taken elsewhere is not for a rule to tell by itself, nor that what stands before one without a name takes the name it is given.
    const isTold = !refused.some(start => start >= rule.start && start < rule.end) && (rule.head.end > rule.head.start || rule.name === textdraw.name);
    const { detached, part } = written;
    const [read, said] = isTold ? [part?.rules[0], part?.textdraws[0]] : [];

    work.detached.push(...detached.map(property => ({ name: textdraw.name, property })));
    changes.push(...written.changes.map(change => ({ ...change, start: change.start + rule.start, end: change.end + rule.start })));

    if (part !== null && read !== undefined && said !== undefined) {
      patches.push({ index: place, rule: { ...read, id: textdraw.id }, textdraw: { ...said, id: textdraw.id, group: textdraw.group }, faults: part.faults, by: written.source.length - (rule.end - rule.start) });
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
 * A change of a document as it is written into the text, as far as the TextDraws go
 */
interface IChange {

  /**
   * @description
   * What the text says of each TextDraw now, in the order of its rules
   */
  readonly before: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The document it is to say
   */
  readonly after: IDocument;

  /**
   * @description
   * For each TextDraw after, the place of its rule, or -1 for one that has none
   */
  readonly pairs: ReadonlyArray<number>;

  /**
   * @description
   * For each TextDraw after, the id the text the user typed last has it under, or null when it was not in there
   */
  readonly typedIds: ReadonlyArray<TNullable<string>>;

  /**
   * @description
   * What the text the user typed last says, or null when the user typed none of it
   */
  readonly typed: TNullable<ISheetReading>;

  /**
   * @description
   * The indexes of the TextDraws that were moved, as far as that is known
   */
  readonly moved: ReadonlySet<number>;
}

/**
 * @description
 * Write what TextDraws changed into the rules of a text, a rule in each step. The groups of the text have to be those of the document already.
 *
 * @param reading - What the text says
 * @param change - The change
 * @returns The text after that and what was replaced, once the last step is taken, or null when it cannot be written in place
 */
function* writeRules(reading: ISheetReading, change: IChange): Generator<void, TNullable<Pick<ISheetWritten, "changes" | "detached" | "reading">>> {
  const { source, rules } = reading;
  const { after, before, moved, pairs, typed, typedIds } = change;
  const { textdraws } = after;
  const unnamed = findUnnamed(textdraws, pairs.map(place => rules[place]?.claim ?? null));
  const users = new Map(typed?.rules.map(rule => [rule.id, rule]));
  const link = createLink(reading.palettes, matchPalettes(reading.palettes, after.palettes));

  /**
   * @description
   * Tell what the rule of a TextDraw has to say, and what the user typed in it
   *
   * @param index - The place of the TextDraw
   * @param textdraw - The TextDraw
   * @returns What it has to say
   */
  const wanted = (index: number, textdraw: ITextDraw): IWanted => {
    const old = before[pairs[index] ?? -1] ?? null;
    const own = users.get(typedIds[index] ?? "");

    return {
      textdraw: link.toText(textdraw),
      before: old === null ? null : link.toText(old),
      writesId: unnamed.has(index),
      typed: isNil(typedIds[index]) || own === undefined || typed === null ? null : typed.source.slice(own.open + 1, own.end - (own.closed ? 1 : 0)),
      isAstray: rules[pairs[index] ?? -1]?.unsaid.includes(`${ESheetProperty.TEXT_SIZE} 0`) === true,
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
    const old = before[pairs[index] ?? -1];

    return old !== undefined && !unnamed.has(index) && rules[pairs[index] ?? -1]?.isLoose !== true && isSameTextDraw(old, textdraw);
  };

  const work: IWork = { isSettled, link, reading, textdraws, pairs, staying: findStayingPlaces(pairs, moved), wanted, unit: readIndentUnit(source), changes: [], detached: [] };
  const isNamed = reading.title === null || after.name === reading.name;
  const isInPlace = textdraws.length === rules.length && work.staying.size === textdraws.length;

  if (reading.title !== null && !isNamed) {
    work.changes.push({ ...reading.title, text: formatSheetText(after.name) });
  }

  const patches = yield* rewriteRules(work);
  const isWritten = patches !== null && (isInPlace || (yield* rearrangeRules(work)));

  if (!isWritten) {
    return null;
  }

  const written = applySheetChanges(source, work.changes);
  const changes = composeSheetChanges(source, work.changes, []);
  const next = isInPlace && isNamed && patches.length > 0 ? patchSheet(reading, written, patches) : followSheet(reading, written, changes);

  if (!isSaid(next, after)) {
    return null;
  }

  // What the text says of a TextDraw is that TextDraw, for whoever tells the two apart by which they are. One that follows a color goes by other ids there.
  const own = next.textdraws.map((said, index) => {
    const textdraw = textdraws[index] ?? said;

    if (said.named === undefined && textdraw.named === undefined) {
      return isSameTextDraw(said, textdraw) ? textdraw : said;
    }

    if (isSameTextDraw(link.toDocument(said), textdraw)) {
      noteWritten(said, textdraw);
    }

    return said;
  });

  return { reading: { ...next, textdraws: own }, changes, detached: work.detached };
}

/**
 * @description
 * Read the values of the line that says what something ready-made is set to, for each to be replaced where it stands
 *
 * @param reading - What the text says
 * @param line - The line
 * @returns The line with its values
 */
function readSettings(reading: ISheetReading, line: ISheetLine): ISheetDeclaration {
  const { source } = createFragment(reading, null, `${ESheetAtWord.GROUP} {\n${reading.source.slice(line.start, line.end)}\n}`);
  const { end = 0, name = line, start = 0, values = [] } = parseSheet(source).outline.groups[0]?.declarations[0] ?? {};
  const shift = <T extends ISheetRange>(range: T): T => ({ ...range, start: range.start - start + line.start, end: range.end - start + line.start });

  return { property: line.property, start: line.start, end: line.start + end - start, name: shift(name), values: values.map(shift) };
}

/**
 * @description
 * Work out what to replace in a text for its groups to say what those of a document do of the prefabs they are copies of, and of what they are that is ready-made
 *
 * @param reading - What the text says
 * @param document - The document
 * @returns What to replace, in the order of the text
 */
function writeCopies(reading: ISheetReading, document: Pick<IDocument, "groups" | "palettes">): ReadonlyArray<ISheetChange> {
  if (document.groups.length === 0) {
    return [];
  }

  const link = createLink(reading.palettes, matchPalettes(reading.palettes, document.palettes));
  const groups = document.groups.map(({ copy, piece, ...group }): IGroup => ({ ...group, ...copy === undefined ? null : { copy: link.toText(copy) }, ...piece === undefined ? null : { piece: link.toText(piece) } }));
  const wanted = new Map(groups.map(group => [group.id, group]));

  // What a group is set to is read again only where it is to be another: that is one line, and all of the text can be long.
  const clusters = toOutline(reading).groups.map((cluster, index) => {
    const group = wanted.get(cluster.id ?? "");

    return group?.piece === undefined || isSameSheetCopy(cluster, group)
      ? cluster
      : { ...cluster, declarations: reading.groups[index]?.declarations.map((line, place) => line.property === ESheetProperty.PIECE_SETTINGS ? readSettings(reading, line) : cluster.declarations[place]).filter(isDefined) ?? [] };
  });

  return writeSheetCopies(reading.source, { ...toNaming(reading), groups: clusters }, { groups }, readIndentUnit(reading.source), tellColor);
}

/**
 * @description
 * Write what groups say of the prefabs they are copies of, and then what TextDraws changed into the rules. It comes first, since a rule in a copy says which part
 * of the prefab it is, which means nothing in a group that is none.
 *
 * @param reading - What the text says
 * @param change - The change
 * @returns The text after that and what was replaced, once the last step is taken, or null when it cannot be written in place
 */
function* writeWithCopies(reading: ISheetReading, change: IChange): Generator<void, TNullable<Pick<ISheetWritten, "changes" | "detached" | "reading">>> {
  const changes = writeCopies(reading, change.after);

  if (changes.length === 0) {
    return yield* writeRules(reading, change);
  }

  const next = followSheet(reading, applySheetChanges(reading.source, changes), changes);

  yield;

  const written = yield* writeRules(next, change);

  return written === null ? null : { ...written, changes: composeSheetChanges(reading.source, changes, written.changes) };
}

/**
 * @description
 * Plan where the rules and the groups of a text are to stand for it to say a document
 *
 * @param reading - What the text says
 * @param before - The document the text says
 * @param after - The document it is to say
 * @param pairs - For each TextDraw after, the place of its rule, or -1 for one that has none
 * @returns What is to stand in the text
 */
function planGroups(reading: ISheetReading, before: IDocument, after: IDocument, pairs: ReadonlyArray<number>): Array<TSheetPlanned> {
  const groups = pairGroups(before, after, pairs);
  const clusters = new Map(reading.groups.map(({ id }, index) => [id, index]));
  const places = new Map(after.textdraws.map(({ id }, index) => [id, pairs[index] ?? -1]));

  /**
   * @description
   * Plan what stands in a group, or outside every group
   *
   * @param members - What stands there in the document
   * @returns What is to stand there in the text
   */
  const plan = (members: ReadonlyArray<TMember>): Array<TSheetPlanned> => members.map((member) => {
    if (member.kind === EMemberKind.TEXTDRAW) {
      const place = places.get(member.textdraw.id) ?? -1;

      return { kind: member.kind, from: place === -1 ? null : place, name: member.textdraw.name };
    }

    const { id, name } = member.group;

    return { kind: member.kind, from: clusters.get(groups.get(id) ?? null) ?? null, id, name, members: plan(member.members) };
  });

  return plan(toMembers(after));
}

/**
 * @description
 * A text that has the palettes it is to have, before its rules are looked at
 */
interface IPainted {

  /**
   * @description
   * What the text says then
   */
  readonly reading: ISheetReading;

  /**
   * @description
   * The document it says then
   */
  readonly document: IDocument;

  /**
   * @description
   * What was replaced
   */
  readonly changes: ReadonlyArray<ISheetChange>;
}

/**
 * @description
 * Tell of a document that is written whether it is a prefab: one of the two has settings. Where neither has any there is nothing to tell them by, and nothing to write.
 *
 * @param before - The document the text says
 * @param after - The document it is to say
 * @returns What is known of how the text came to say what it does
 */
function toPairing(before: IDocument, after: IDocument): IPairing {
  return { isPrefab: before.settings !== undefined || after.settings !== undefined };
}

/**
 * @description
 * Write the palettes of a document into a text, with every name that goes by one of them. The rules stay as they are but for those names.
 *
 * @param reading - What the text says
 * @param before - The document the text says
 * @param after - The document it is to say
 * @param pairs - For each TextDraw after, the place of its rule, or -1 for one that has none
 * @returns The text after that, which is the very one it was where it has the palettes already, or null when it cannot be written in place
 */
function writePalettes(reading: ISheetReading, before: IDocument, after: IDocument, pairs: ReadonlyArray<number>): TNullable<IPainted> {
  const { source } = reading;
  const { palettes } = after;
  const known: ReadonlyArray<TNullable<IPalette>> = matchPalettes(reading.palettes, before.palettes);

  if (before.palettes === palettes) {
    return { reading, document: before, changes: [] };
  }

  if (isSaidPalettes(reading.palettes, palettes)) {
    return { reading, document: toDocument(reading, before.name, { reading, document: before }, palettes, toPairing(before, after))[0], changes: [] };
  }

  // Only where names are others does it take what is written in every rule.
  const outline = isSameSheetNames(known, palettes) ? { ...toOutline(reading), palettes: reading.palettes } : parseSheet(source).outline;
  const wanted = new Map(pairs.map((place, index) => [place, after.textdraws[index]]));
  const textdraws = before.textdraws.map((textdraw, place) => wanted.get(place) ?? textdraw);
  const changes = writeSheetPalettes(source, outline, known, { palettes, textdraws, groups: after.groups }, readIndentUnit(source));
  const next = followSheet(reading, applySheetChanges(source, changes), changes);

  return isSaidPalettes(next.palettes, palettes)
    ? { reading: next, document: toDocument(next, before.name, { reading, document: before }, palettes, toPairing(before, after))[0], changes }
    : null;
}

/**
 * @description
 * Write the settings of a prefab into a text that has its palettes already, and the value each had where one that is gone is named. The rules stay as they are but for that.
 *
 * @param source - The text there was before its palettes were written
 * @param painted - The text, and the document it says
 * @param after - The document it is to say
 * @param isPrefab - Whether that is a prefab
 * @returns The text after that, which is the very one it was where it has the settings already
 */
function writeSettings(source: string, painted: IPainted, after: IDocument, isPrefab: boolean): IPainted {
  const { changes, document, reading } = painted;
  const link = createLink(reading.palettes, matchPalettes(reading.palettes, after.palettes));
  const settings = after.settings?.map(setting => linkSetting(setting, link.toText)) ?? [];
  const isGone = document.settings?.some(({ id }) => settings.every(setting => setting.id !== id)) === true;

  if (!isPrefab || (!isGone && isSaidSettings(reading, settings))) {
    return painted;
  }

  const own = writeSheetSettingsBlock(reading.source, parseSheet(reading.source).outline, document.settings ?? [], { settings }, readIndentUnit(reading.source));
  const next = followSheet(reading, applySheetChanges(reading.source, own), own);

  return own.length === 0
    ? painted
    : { reading: next, document: toDocument(next, document.name, { reading, document }, after.palettes, { isPrefab, isTypedOver: false })[0], changes: changes.length === 0 ? own : composeSheetChanges(source, changes, own) };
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
  const pairs = pairTextDraws(before.textdraws, after.textdraws);
  const known = followIds(typed, before.textdraws, after.textdraws, pairs);
  const colored = writePalettes(reading, before, after, pairs);
  const painted = colored === null ? null : writeSettings(reading.source, colored, after, toPairing(before, after).isPrefab === true);
  let written = null;

  if (painted !== null) {
    if (painted.changes.length > 0) {
      yield;
    }

    written = yield* writeMembers(painted.reading, painted.document, after, { pairs, typed, touched });
  }

  if (painted !== null && written !== null) {
    return { ...written, changes: painted.changes.length === 0 ? written.changes : composeSheetChanges(reading.source, painted.changes, written.changes), typed: known, reprinted: false };
  }

  const printed = printText(after);

  return { reading: readSheet(printed), changes: [{ start: 0, end: reading.source.length, text: printed }], typed: known, detached: [], reprinted: true };
}

/**
 * @description
 * Write the groups, the order and the TextDraws of a document into a text that has its palettes already, a rule in each step
 *
 * @param reading - What the text says
 * @param before - The document the text says
 * @param after - The document it is to say
 * @param known - What is known of the change
 * @param known.pairs - For each TextDraw after, the place of its rule, or -1 for one that has none
 * @param known.typed - What the text the user typed last says, or null
 * @param known.touched - The ids of the TextDraws the change was made to
 * @returns The text after that and what was replaced, once the last step is taken, or null when it cannot be written in place
 */
function* writeMembers(reading: ISheetReading, before: IDocument, after: IDocument, { pairs, touched, typed }: Pick<IChange, "pairs" | "typed"> & { readonly touched: ReadonlySet<string> }): Generator<void, TNullable<Pick<ISheetWritten, "changes" | "detached" | "reading">>> {
  const { source } = reading;
  const change: IChange = {
    before: before.textdraws,
    after,
    pairs,
    typedIds: pairs.map(place => before.textdraws[place]?.id ?? null),
    typed,
    moved: new Set(after.textdraws.flatMap(({ id }, index) => touched.has(id) ? [index] : [])),
  };
  const isInOrder = pairs.length === before.textdraws.length && pairs.every((place, index) => place === index && before.textdraws[place]?.group === after.textdraws[index]?.group);
  const isArranged = before.groups.length + after.groups.length === 0 || (isInOrder && isSameNesting(before.groups, after.groups));

  if (isArranged) {
    return yield* writeWithCopies(reading, change);
  }

  // The groups and the order are written first, all at once, and then each rule is brought to what it has to say where it stands now.
  const outline = reading.groups.every(({ claim }) => claim === null) ? { outline: toOutline(reading) } : {};
  const moved = new Set([...change.moved].map(index => pairs[index] ?? -1));
  const arranged = yield* arrangeSheet(source, planGroups(reading, before, after, pairs), { ...outline, touched: moved, unit: readIndentUnit(source) });
  const next = arranged === null ? null : followSheet(reading, arranged.source, arranged.changes);

  // Where braces are missing or too many a rule can have come to stand in another group than it was put in, which no line in it mends.
  if (arranged === null || next === null || next.rules.length !== after.textdraws.length || next.textdraws.some((textdraw, index) => textdraw.group !== after.textdraws[index]?.group)) {
    return null;
  }

  yield;

  const [now] = toDocument(next, before.name, { reading, document: before }, before.palettes, toPairing(before, after));
  const own = yield* writeWithCopies(next, { ...change, before: now.textdraws, pairs: pairs.map((_, index) => index), moved: new Set() });

  return own === null ? null : { ...own, changes: composeSheetChanges(source, arranged.changes, own.changes) };
}
