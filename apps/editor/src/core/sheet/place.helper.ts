import type { ISheetRange } from "@satd/dsl";

import type { ISheetPlace, ISheetReading } from "../types/sheet.type.ts";

import { findLineEnd, findLineStart } from "@satd/dsl";
import { findFrom } from "./reading.helper.ts";



/**
 * @description
 * Check if two places of a text are on one line, with nothing between them but blanks
 *
 * @param source - The text
 * @param from - The first place
 * @param to - The other one, after it
 * @returns True if only blanks part them, false otherwise
 */
function isRightBefore(source: string, from: number, to: number): boolean {
  return /^[ \t]*$/.test(source.slice(from, to));
}

/**
 * @description
 * Find the TextDraws of the rules a stretch of the text is in or goes over. A caret in what a rule is indented by is in the rule,
 * and so is one after what follows its brace on the line.
 *
 * @param reading - What the text says
 * @param from - Where the stretch starts
 * @param to - Where it ends, which is where it starts for a caret
 * @returns The ids of the TextDraws, in the order of the text, none outside of every rule
 */
export function findPicked(reading: ISheetReading, from: number, to: number): Array<string> {
  const { rules, source } = reading;
  const next = findFrom(rules, from);
  const first = Math.max(0, next - 1);
  const last = findFrom(rules, to + 1);
  const within = rules.slice(first, last).filter(rule => rule.start <= to && rule.end >= from);

  if (within.length > 0 || from !== to) {
    return within.map(rule => rule.id);
  }

  const [before, after]: ReadonlyArray<ISheetPlace | undefined> = [rules[next - 1], rules[next]];

  if (after !== undefined && isRightBefore(source, from, after.start)) {
    return [after.id];
  }

  return before !== undefined && !source.slice(before.end, from).includes("\n") ? [before.id] : [];
}

/**
 * @description
 * Find the groups a stretch of the text goes over whole, or the one whose own lines a caret is on: the line it opens on, one it declares something on,
 * and the one it closes on. A caret on a line of a rule is in that rule, and whoever asks looks for that first.
 *
 * @param reading - What the text says
 * @param from - Where the stretch starts
 * @param to - Where it ends, which is where it starts for a caret
 * @returns The ids of the groups, in the order of the text. A group no rule stands in is none of the document, and is not found.
 */
export function findPickedGroups(reading: ISheetReading, from: number, to: number): Array<string> {
  const { groups, source } = reading;
  const isOn = ({ end, start }: ISheetRange): boolean => from >= findLineStart(source, start) && from <= findLineEnd(source, end);

  if (from !== to) {
    return groups.flatMap(({ end, id, start }) => id !== null && start >= from && end <= to ? [id] : []);
  }

  // One in another comes after it, so the last is the innermost.
  const own = groups.findLast(({ closed, declarations, end, open, start }) => isOn({ start, end: open }) || declarations.some(isOn) || (closed && isOn({ start: end - 1, end })));

  return own === undefined || own.id === null ? [] : [own.id];
}
