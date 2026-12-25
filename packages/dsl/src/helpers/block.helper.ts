import type { TNullable } from "@eoussama/core";

import type { ISheetChange, ISheetDeclaration, ISheetOutline, ISheetRange, ISheetRule } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";

import { findLineEnd, findLineStart, findPreviousLine, getIndent, isBlank, skipLineEnding } from "./line.helper.ts";



/**
 * @description
 * Where a rule goes in the text: after a block, before one, or at the end of a text that has none
 */
interface ISlot {

  /**
   * @description
   * The block it is written after, when a TextDraw stands before it in the order
   */
  readonly after: TNullable<ISheetRange>;

  /**
   * @description
   * The block it is written before, when it is the first in the order
   */
  readonly before: TNullable<ISheetRange>;
}

/**
 * @description
 * A rule as it is taken out of a text: what to take out, and the rule as it was written
 */
interface IRemoval {

  /**
   * @description
   * What goes: the rule, the comment lines right above it and one of the blank lines around it
   */
  readonly change: ISheetChange;

  /**
   * @description
   * The rule with the comment lines right above it, as they are written, from the start of the first line
   */
  readonly text: string;
}

/**
 * @description
 * List the groups around a rule, the outermost first
 *
 * @param outline - The outline of the sheet
 * @param rule - The rule
 * @returns The place of each of those groups among the groups of the outline
 */
function listGroups(outline: ISheetOutline, rule: ISheetRule): Array<number> {
  const groups: Array<number> = [];
  let group = rule.group;

  while (isDefined(group)) {
    groups.unshift(group);
    group = outline.groups[group]?.parent ?? null;
  }

  return groups;
}

/**
 * @description
 * Find where a rule goes in the text, from where it goes in the order.
 * Between two rules of one group it becomes a member of the deepest group that holds both, right after the block
 * that holds the one before it. Next to the edge of a group, or at either end of the document, it goes outside.
 * See "Adding, removing, renaming and moving" in docs/dsl.md.
 *
 * @param outline - The outline of the sheet
 * @param rules - The rules it goes among, in the order of the document
 * @param index - The place it takes among them, from 0
 * @returns The block it is written after or before, or neither when the sheet has no rule
 */
export function findSheetSlot(outline: ISheetOutline, rules: ReadonlyArray<ISheetRule>, index: number): ISlot {
  const previous = rules[index - 1];
  const next = rules[index];
  const around = isNil(previous) ? [] : listGroups(outline, previous);
  const ahead = isNil(next) ? [] : listGroups(outline, next);
  const shared = isNil(previous) || isNil(next) ? 0 : around.findIndex((group, depth) => group !== ahead[depth]);
  const depth = shared === -1 ? around.length : shared;

  if (isDefined(previous)) {
    return { after: outline.groups[around[depth] ?? -1] ?? previous, before: null };
  }

  return { after: null, before: outline.groups[ahead[0] ?? -1] ?? next ?? null };
}

/**
 * @description
 * Find where what belongs to a rule starts: the rule, or the first of the comment lines right above it.
 * A comment belongs to the rule when it stands on lines of its own, with no blank line between it and the rule.
 *
 * @param source - The text of the sheet
 * @param comments - Where the comments of the sheet stand, in the order of the text
 * @param start - Where the rule starts
 * @returns Where the first of its comment lines starts, or where the rule starts when it has none
 */
export function findAttachedStart(source: string, comments: ReadonlyArray<ISheetRange>, start: number): number {
  let top = start;

  for (const comment of comments.filter(candidate => candidate.end <= start).toReversed()) {
    const between = source.slice(comment.end, findLineStart(source, top));
    const isAbove = /^[ \t]*(?:\r\n|[\r\n])$/.test(between) && isBlank(source.slice(findLineStart(source, top), top));

    if (!isAbove || !isBlank(source.slice(findLineStart(source, comment.start), comment.start))) {
      break;
    }

    top = comment.start;
  }

  return top;
}

/**
 * @description
 * Work out what to take out of a text to remove a rule.
 * A rule that stands on lines of its own goes with those lines and with the comment lines right above it.
 * Where that leaves two blank lines, or a blank line right inside a brace or at either end of the text,
 * one blank line goes too. A rule that shares a line goes alone, with the blanks after it.
 *
 * @param source - The text of the sheet
 * @param comments - Where the comments of the sheet stand, in the order of the text
 * @param rule - The rule
 * @returns What to take out, and the rule as it was written
 */
export function removeSheetRule(source: string, comments: ReadonlyArray<ISheetRange>, rule: ISheetRange): IRemoval {
  const top = findAttachedStart(source, comments, rule.start);
  const lineEnd = findLineEnd(source, rule.end);
  const isAlone = isBlank(source.slice(findLineStart(source, top), top)) && isBlank(source.slice(rule.end, lineEnd));

  if (!isAlone) {
    const blanks = /^[ \t]*/.exec(source.slice(rule.end, lineEnd))?.[0].length ?? 0;

    return { change: { start: rule.start, end: rule.end + blanks, text: "" }, text: source.slice(rule.start, rule.end) };
  }

  const start = findLineStart(source, top);
  const end = skipLineEnding(source, lineEnd);
  const before = findPreviousLine(source, start);
  const hasBlankBefore = isDefined(before) && isBlank(source.slice(before.start, before.end));
  const hasBlankAfter = end < source.length && isBlank(source.slice(end, findLineEnd(source, end)));
  const opens = start === 0 || source.slice(0, start).trimEnd().endsWith("{");
  const closes = end === source.length || source.slice(end).trimStart().startsWith("}");
  const text = source.slice(start, rule.end);

  // Where the rule leaves two blank lines, or one right inside a brace or at an end of the text, one goes with it.
  if (hasBlankAfter && (hasBlankBefore || opens)) {
    return { change: { start, end: skipLineEnding(source, findLineEnd(source, end)), text: "" }, text };
  }

  return { change: { start: hasBlankBefore && closes ? before.start : start, end, text: "" }, text };
}

/**
 * @description
 * Work out where to write a rule into a text, and with what around it: a blank line between it and its neighbors,
 * and lines of its own
 *
 * @param source - The text of the sheet
 * @param comments - Where the comments of the sheet stand, in the order of the text
 * @param slot - The block the rule goes after or before
 * @param block - The rule as it is to be written, indented, with no line end after its last line
 * @param ending - What ends a line in the sheet
 * @returns What to put into the text
 */
export function insertSheetRule(source: string, comments: ReadonlyArray<ISheetRange>, slot: ISlot, block: string, ending: string): ISheetChange {
  if (isDefined(slot.after)) {
    const lineEnd = findLineEnd(source, slot.after.end);
    const rest = source.slice(slot.after.end, lineEnd);
    const isFree = /^[ \t]*(?:\/\/.*|\/\*.*\*\/[ \t]*)?$/.test(rest);

    return isFree
      ? { start: lineEnd, end: lineEnd, text: `${ending}${ending}${block}` }
      : { start: slot.after.end, end: slot.after.end, text: `${ending}${ending}${block}${ending}` };
  }

  if (isDefined(slot.before)) {
    const top = findAttachedStart(source, comments, slot.before.start);
    const lineStart = findLineStart(source, top);

    return isBlank(source.slice(lineStart, top))
      ? { start: lineStart, end: lineStart, text: `${block}${ending}${ending}` }
      : { start: top, end: top, text: `${block}${ending}` };
  }

  const isEmpty = source.trim() === "";
  const lead = isEmpty || /[\r\n]$/.test(source) ? "" : ending;

  return { start: source.length, end: source.length, text: `${lead}${isEmpty ? "" : ending}${block}${ending}` };
}

/**
 * @description
 * Tell what the line a slot is on is indented by, which is what a rule written there is indented by
 *
 * @param source - The text of the sheet
 * @param slot - The block the rule goes after or before
 * @returns The blanks to start each line of the rule with
 */
export function getSlotIndent(source: string, slot: ISlot): string {
  const block = slot.after ?? slot.before;

  return isNil(block) ? "" : getIndent(source, block.start);
}

/**
 * @description
 * Work out where to write new declarations into a rule: after its last declaration.
 * In a rule that stands on one line they go on that line, and otherwise on lines of their own,
 * indented as the line above them is.
 *
 * @param source - The text of the sheet
 * @param rule - The rule
 * @param added - The declarations to write, each with its semicolon
 * @param ending - What ends a line in the sheet
 * @param unit - What the sheet indents by
 * @returns What to put into the text
 */
export function insertSheetDeclarations(source: string, rule: ISheetRule, added: ReadonlyArray<string>, ending: string, unit: string): ISheetChange {
  const last = rule.declarations.at(-1);
  const close = rule.closed ? rule.end - 1 : source.length;
  const inner = `${getIndent(source, rule.start)}${unit}`;
  const lines = (indent: string) => added.map(declaration => `${ending}${indent}${declaration}`).join("");

  if (isDefined(last)) {
    const lineEnd = findLineEnd(source, last.end);
    const isOwnLine = isBlank(source.slice(findLineStart(source, last.start), last.start));

    // A rule that closes on the line of its last declaration is written on one line, and stays on one.
    return rule.closed && close < lineEnd
      ? { start: last.end, end: last.end, text: `${source.charAt(last.end - 1) === ";" ? "" : ";"} ${added.join(" ")}` }
      : { start: lineEnd, end: lineEnd, text: lines(isOwnLine ? getIndent(source, last.start) : inner) };
  }

  const body = source.slice(rule.open + 1, close);
  const braceLine = findLineStart(source, close);

  if (!rule.closed) {
    return { start: rule.open + 1, end: rule.open + 1, text: lines(inner) };
  }

  if (/[\r\n]/.test(body) && isBlank(source.slice(braceLine, close))) {
    return { start: braceLine, end: braceLine, text: added.map(declaration => `${inner}${declaration}${ending}`).join("") };
  }

  return { start: close, end: close, text: `${/[ \t]$/.test(body) ? "" : " "}${added.join(" ")} ` };
}

/**
 * @description
 * Work out what to take out of a text to remove a declaration.
 * One that stands on a line of its own goes with its line. One that shares a line goes with the blanks behind it,
 * or with the blanks in front of it when nothing follows it on the line.
 *
 * @param source - The text of the sheet
 * @param declaration - The declaration
 * @returns What to take out
 */
export function removeSheetDeclaration(source: string, declaration: ISheetDeclaration): ISheetChange {
  const lineStart = findLineStart(source, declaration.start);
  const lineEnd = findLineEnd(source, declaration.end);
  const before = source.slice(lineStart, declaration.start);
  const after = source.slice(declaration.end, lineEnd);

  if (isBlank(before) && isBlank(after)) {
    return { start: lineStart, end: skipLineEnding(source, lineEnd), text: "" };
  }

  // Last on its line, it goes with the blanks around it. Before something else, it goes with the blanks behind it,
  // so that what follows takes its place.
  const leading = before.length - before.trimEnd().length;
  const trailing = after.length - after.trimStart().length;

  return isBlank(after)
    ? { start: declaration.start - leading, end: lineEnd, text: "" }
    : { start: declaration.start, end: declaration.end + trailing, text: "" };
}
