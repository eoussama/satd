import type { TNullable } from "@eoussama/core";

import type { ISheetChange, ISheetPlaced, ISheetRange, ISheetToken } from "../types/index.ts";

import { findAttachedStart, insertSheetDeclarations, removeSheetDeclaration } from "./block.helper.ts";
import { applySheetChanges } from "./change.helper.ts";
import { findLineEnd, findLineStart, getIndent, isBlank, isFreeRest } from "./line.helper.ts";



/*
 * How the definitions of a block are brought to what it is to define, be that the colors of a palette or the settings of a prefab: each is changed where it stands,
 * one that is new goes in behind the one before it, and one that is gone goes with the comment behind it.
 */

/**
 * @description
 * What of a text goes for all of its blocks
 */
interface IText {

  /**
   * @description
   * The text
   */
  readonly source: string;

  /**
   * @description
   * Its comments
   */
  readonly comments: ReadonlyArray<ISheetToken>;

  /**
   * @description
   * What ends a line of it
   */
  readonly ending: string;

  /**
   * @description
   * What it indents by
   */
  readonly unit: string;
}

/**
 * @description
 * Take a statement with the comment behind it, where nothing else follows it on its line
 *
 * @param source - The text
 * @param range - The statement
 * @returns Where both stand
 */
export function withLineComment(source: string, range: ISheetRange): ISheetRange {
  const lineEnd = findLineEnd(source, range.end);

  return { start: range.start, end: isFreeRest(source.slice(range.end, lineEnd)) ? range.end + source.slice(range.end, lineEnd).trimEnd().length : range.end };
}

/**
 * @description
 * Have a comment that goes on to the end of its line be one that ends by itself, for a place where something follows it
 *
 * @param line - A statement, with a comment behind it or none
 * @param length - How long the statement is by itself
 * @returns The line
 */
export function closeLineComment(line: string, length: number): string {
  const [statement, comment] = [line.slice(0, length), line.slice(length)];
  const text = comment.trimStart().slice(2).trim();

  return !comment.trimStart().startsWith("//") ? line : text.includes("*/") ? statement : `${statement} /* ${text} */`;
}

/**
 * @description
 * Work out what to replace in a block for it to define some things in an order
 *
 * @param text - The text
 * @param block - The block as it stands in it
 * @param items - What it is to define, in that order
 * @param gone - The definitions of what it does not anymore
 * @returns What to replace
 */
export function placeSheetDefinitions(text: IText, block: ISheetRange & { readonly closed: boolean; readonly definitions: ReadonlyArray<ISheetRange>; readonly open: number }, items: ReadonlyArray<ISheetPlaced>, gone: ReadonlyArray<ISheetRange>): Array<ISheetChange> {
  const { comments, ending, source, unit } = text;
  const changes: Array<ISheetChange> = [];
  const goners = [...gone];
  const kept = items.flatMap(item => item.written === null ? [] : [{ item, main: item.written.main, others: item.written.definitions.filter(definition => definition !== item.written?.main) }]);
  const slots = kept.map(({ main }) => main).toSorted((first, second) => first.start - second.start);
  const isInline = (range: ISheetRange): boolean => !isFreeRest(source.slice(range.end, findLineEnd(source, range.end))) || !isBlank(source.slice(findLineStart(source, range.start), range.start));

  for (const [index, { item, main, others }] of kept.entries()) {
    const slot = slots[index] ?? main;

    if (slot === main) {
      changes.push(...item.rewrite(false));
    }
    else {
      // The lines stay where they are, and what stands in them trades places.
      const { end, start } = withLineComment(source, main);
      const own = item.rewrite(true).map(change => ({ ...change, start: change.start - start, end: change.end - start }));
      const statement = applySheetChanges(source.slice(start, main.end), own);
      const closed = statement.endsWith(";") ? statement : `${statement};`;
      const line = `${closed}${source.slice(main.end, end)}`;

      changes.push({ ...withLineComment(source, slot), text: isInline(slot) ? closeLineComment(line, closed.length) : line });
      changes.push(...others.map(definition => removeSheetDeclaration(source, withLineComment(source, definition))));
    }
  }

  // Each run of new ones goes in behind what is before it.
  let run: Array<ISheetPlaced> = [];
  let last: TNullable<ISheetRange> = null;
  let passed = 0;

  /**
   * @description
   * Write the run where it belongs
   *
   * @param next - The definition that comes after it, or null when none does
   */
  const putIn = (next: TNullable<ISheetRange>): void => {
    const added = (inline: boolean): Array<string> => run.map(item => item.write(inline));
    const [first] = block.definitions;

    if (run.length === 0) {
      return;
    }

    if (last !== null) {
      changes.push(insertSheetDeclarations(source, { ...block, declarations: [last] }, added(!isFreeRest(source.slice(last.end, findLineEnd(source, last.end)))), ending, unit));
    }
    else if (next !== null) {
      const top = findLineStart(source, findAttachedStart(source, comments, next.start));

      changes.push(isBlank(source.slice(findLineStart(source, next.start), next.start))
        ? { start: top, end: top, text: added(false).map(line => `${getIndent(source, next.start)}${line}${ending}`).join("") }
        : { start: next.start, end: next.start, text: `${added(true).join(" ")} ` });
    }
    else if (first !== undefined && goners.includes(first)) {
      // All there was is gone, and what is new stands in the place of the first.
      goners.splice(goners.indexOf(first), 1);
      changes.push({ ...withLineComment(source, first), text: added(isInline(first)).join(isInline(first) ? " " : `${ending}${getIndent(source, first.start)}`) });
    }
    else {
      changes.push(insertSheetDeclarations(source, { ...block, declarations: [] }, added(!source.slice(block.open, block.end).includes(ending)), ending, unit));
    }

    run = [];
  };

  for (const item of items) {
    if (item.written === null) {
      run.push(item);
    }
    else {
      const slot = slots[passed] ?? item.written.main;

      putIn(slot);
      last = slot;
      passed++;
    }
  }

  putIn(null);
  changes.push(...goners.map(definition => removeSheetDeclaration(source, withLineComment(source, definition))));

  return changes;
}
