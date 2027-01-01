import type { ILineRange } from "../types/code.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * Find where each line of a text starts. A line ends with a line feed, a carriage return, or one after the other.
 *
 * @param source - The text
 * @returns Where each line starts, the first at 0. A text that ends with the ending of a line has no other line after it.
 */
export function findLineStarts(source: string): Array<number> {
  const starts = [0];

  for (const match of source.matchAll(/\r\n|\n|\r/g)) {
    starts.push(match.index + match[0].length);
  }

  return starts.length > 1 && starts.at(-1) === source.length ? starts.slice(0, -1) : starts;
}

/**
 * @description
 * Find the line a place of a text is on
 *
 * @param starts - Where each line of the text starts
 * @param offset - The place, from the start of the text
 * @returns The line, counted from 0
 */
export function getLineAt(starts: ReadonlyArray<number>, offset: number): number {
  let [low, high] = [0, starts.length - 1];

  while (low < high) {
    const middle = Math.ceil((low + high) / 2);

    if ((starts[middle] ?? 0) <= offset) {
      low = middle;
    }
    else {
      high = middle - 1;
    }
  }

  return low;
}

/**
 * @description
 * Find the lines a stretch of a text lies on
 *
 * @param starts - Where each line of the text starts
 * @param range - The stretch
 * @param range.start - Where it starts
 * @param range.end - Where it ends, which is the place after its last character
 * @returns The lines, at least one
 */
export function toLineRange(starts: ReadonlyArray<number>, range: { readonly start: number; readonly end: number }): ILineRange {
  return { start: getLineAt(starts, range.start), end: getLineAt(starts, Math.max(range.start, range.end - 1)) + 1 };
}

/**
 * @description
 * Count lines, the way a sentence says it
 *
 * @param count - How many lines
 * @returns The count with what is counted, as in "1 line" or "96 lines"
 */
export function formatLines(count: number): string {
  return t("common.lines", { count });
}
