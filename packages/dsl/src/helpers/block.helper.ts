import type { TNullable } from "@eoussama/core";

import type { ISheetChange, ISheetDeclaration, ISheetGroup, ISheetOutline, ISheetRange, ISheetRemoval, ISheetRule, ISheetSlot } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";

import { ESheetTokenKind } from "../enums/index.ts";
import { findLineEnd, findLineStart, findPreviousLine, getIndent, getIndentUnit, getLineEnding, isBlank, skipLineEnding } from "./line.helper.ts";
import { tokenizeSheet } from "./token.helper.ts";



/**
 * @description
 * Check if what is left of a line holds nothing that is read: blanks, and a comment that ends on the line if any.
 * A new line can then follow it, and whatever is written there stands apart from what the line holds.
 *
 * @param rest - What is left of the line, without what ends it
 * @returns True if nothing but blanks and a comment stands there, false otherwise
 */
function isFree(rest: string): boolean {
  return /^[ \t]*(?:\/\/.*|\/\*.*\*\/[ \t]*)?$/.test(rest);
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
export function findSheetSlot(outline: ISheetOutline, rules: ReadonlyArray<ISheetRule>, index: number): ISheetSlot {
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
export function removeSheetRule(source: string, comments: ReadonlyArray<ISheetRange>, rule: ISheetRange): ISheetRemoval {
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
 * Work out where to write rules into a group that has none: at its end, on lines of their own,
 * with a blank line between them and whatever else the group holds
 *
 * @param source - The text of the sheet
 * @param group - The group
 * @param block - The rules as they are to be written, indented, with no line end after the last line
 * @param ending - What ends a line in the sheet
 * @returns What to put into the text
 */
function insertIntoGroup(source: string, group: ISheetGroup, block: string, ending: string): ISheetChange {
  const close = group.closed ? group.end - 1 : group.end;
  const body = source.slice(group.open + 1, close);
  const braceLine = findLineStart(source, close);
  const before = findPreviousLine(source, braceLine);
  const isParted = body.trim() === "" || (isDefined(before) && isBlank(source.slice(before.start, before.end)));

  return group.closed && braceLine > group.open && isBlank(source.slice(braceLine, close))
    ? { start: braceLine, end: braceLine, text: `${isParted ? "" : ending}${block}${ending}` }
    : { start: group.open + 1 + body.trimEnd().length, end: close, text: `${ending}${isParted ? "" : ending}${block}${ending}${getIndent(source, group.start)}` };
}

/**
 * @description
 * Work out where to write a rule into a text, and with what around it: a blank line between it and its neighbors,
 * and lines of its own
 *
 * @param source - The text of the sheet
 * @param comments - Where the comments of the sheet stand, in the order of the text
 * @param slot - The block the rule goes after or before, or the group it goes in
 * @param block - The rule as it is to be written, indented, with no line end after its last line
 * @param ending - What ends a line in the sheet
 * @returns What to put into the text
 */
export function insertSheetRule(source: string, comments: ReadonlyArray<ISheetRange>, slot: ISheetSlot, block: string, ending: string): ISheetChange {
  if (isDefined(slot.after)) {
    const lineEnd = findLineEnd(source, slot.after.end);

    return isFree(source.slice(slot.after.end, lineEnd))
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

  if (isDefined(slot.within)) {
    return insertIntoGroup(source, slot.within, block, ending);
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
 * @param slot - The block the rule goes after or before, or the group it goes in
 * @param unit - What the sheet indents by, for a rule that goes in a group that has none. It is looked up unless given.
 * @returns The blanks to start each line of the rule with
 */
export function getSlotIndent(source: string, slot: ISheetSlot, unit: string = getIndentUnit(source)): string {
  const block = slot.after ?? slot.before;

  if (isNil(block)) {
    return isNil(slot.within) ? "" : `${getIndent(source, slot.within.start)}${unit}`;
  }

  return getIndent(source, block.start);
}

/**
 * @description
 * Work out where to write new declarations into a rule: after its last declaration.
 * In a rule that stands on one line they go on that line, and otherwise on lines of their own,
 * indented as the line above them is.
 * They are written so that they are read whatever else the rule holds: right behind the last declaration when
 * something follows it on its line, a brace or anything else, and after a semicolon of their own when what
 * stands before them is a line that could not be read, which would otherwise run on into them.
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
    // Whatever else follows the declaration on its line, a line written under it would come after that too.
    return isFree(source.slice(last.end, lineEnd))
      ? { start: lineEnd, end: lineEnd, text: lines(isOwnLine ? getIndent(source, last.start) : inner) }
      : { start: last.end, end: last.end, text: `${source.charAt(last.end - 1) === ";" ? "" : ";"} ${added.join(" ")}` };
  }

  const body = source.slice(rule.open + 1, close);
  const braceLine = findLineStart(source, close);

  if (!rule.closed) {
    const lineEnd = findLineEnd(source, rule.open);

    // A comment that ends the line of the brace stays there: the declarations go under it.
    // Anything else that follows the brace on its line stands outside the rule, and they go before it.
    const start = isFree(source.slice(rule.open + 1, lineEnd)) ? lineEnd : rule.open + 1;

    return { start, end: start, text: lines(inner) };
  }

  if (/[\r\n]/.test(body) && isBlank(source.slice(braceLine, close))) {
    return { start: braceLine, end: braceLine, text: added.map(declaration => `${inner}${declaration}${ending}`).join("") };
  }

  // A rule that declares nothing and still holds something holds a line that could not be read.
  // A semicolon ends that line, so that it does not take the declarations with it.
  const blanks = /[ \t]*$/.exec(body)?.[0].length ?? 0;
  const isUnread = tokenizeSheet(body).tokens.some(token => token.kind !== ESheetTokenKind.COMMENT);

  return isUnread
    ? { start: close - blanks, end: close - blanks, text: `; ${added.join(" ")}${blanks === 0 ? " " : ""}` }
    : { start: close, end: close, text: `${blanks === 0 ? " " : ""}${added.join(" ")} ` };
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
    const next = skipLineEnding(source, lineEnd);

    // The last line of a text that ends with no line end has none behind it: the one in front of it goes instead.
    return { start: next === lineEnd ? findPreviousLine(source, lineStart)?.end ?? lineStart : lineStart, end: next, text: "" };
  }

  // Last on its line, it goes with the blanks around it. Before something else, it goes with the blanks behind it,
  // so that what follows takes its place.
  const leading = before.length - before.trimEnd().length;
  const trailing = after.length - after.trimStart().length;

  return isBlank(after)
    ? { start: declaration.start - leading, end: lineEnd, text: "" }
    : { start: declaration.start, end: declaration.end + trailing, text: "" };
}

/**
 * @description
 * Work out where to write declarations that are to be the first of a rule or of a group: right after what stands before them there, or after the brace.
 * They go on lines of their own, but for a block that goes on behind its brace on the same line.
 *
 * @param source - The text of the sheet
 * @param block - The rule or the group
 * @param after - The declaration they go after, or null when they are the first
 * @param added - The declarations to write, each with its semicolon
 * @param unit - What the sheet indents by
 * @returns What to put into the text
 */
export function insertSheetLead(source: string, block: Pick<ISheetRule, "open" | "start">, after: TNullable<ISheetRange>, added: ReadonlyArray<string>, unit: string): ISheetChange {
  const start = after?.end ?? block.open + 1;
  const lineEnd = findLineEnd(source, start);
  const indent = `${getIndent(source, block.start)}${unit}`;

  if (isFree(source.slice(start, lineEnd))) {
    return { start: lineEnd, end: lineEnd, text: added.map(declaration => `${getLineEnding(source)}${indent}${declaration}`).join("") };
  }

  return { start, end: start, text: `${after === null || source.charAt(start - 1) === ";" ? "" : ";"} ${added.join(" ")}` };
}
