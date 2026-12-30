import type { ISheetPlace, ISheetReading } from "../types/sheet.type.ts";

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
