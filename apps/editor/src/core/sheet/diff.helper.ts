import type { TNullable } from "@eoussama/core";
import type { ISheetChange } from "@satd/dsl";



/**
 * @description
 * Find the one stretch two texts differ in
 *
 * @param before - A text
 * @param after - The text it became
 * @returns What to replace in the first to get the second, as little as one change can, or null when they are the same
 */
export function findChange(before: string, after: string): TNullable<ISheetChange> {
  if (before === after) {
    return null;
  }

  const least = Math.min(before.length, after.length);
  let head = 0;
  let tail = 0;

  while (head < least && before.charCodeAt(head) === after.charCodeAt(head)) {
    head++;
  }

  while (tail < least - head && before.charCodeAt(before.length - 1 - tail) === after.charCodeAt(after.length - 1 - tail)) {
    tail++;
  }

  return { start: head, end: before.length - tail, text: after.slice(head, after.length - tail) };
}

/**
 * @description
 * Find what two texts differ in, line by line where they have as many lines in the stretch that differs:
 * so values that are written here and there change here and there, and nothing between them does
 *
 * @param before - A text
 * @param after - The text it became
 * @returns What to replace in the first to get the second, in its order, none over another
 */
export function findChanges(before: string, after: string): Array<ISheetChange> {
  const whole = findChange(before, after);

  if (whole === null) {
    return [];
  }

  const start = before.lastIndexOf("\n", whole.start - 1) + 1;
  const old = before.slice(start, whole.end).split("\n");
  const now = `${before.slice(start, whole.start)}${whole.text}`.split("\n");

  if (old.length === 1 || old.length !== now.length) {
    return [whole];
  }

  const changes: Array<ISheetChange> = [];
  let place = start;

  for (const [index, line] of old.entries()) {
    const change = findChange(line, now[index] ?? "");

    if (change !== null) {
      changes.push({ ...change, start: change.start + place, end: change.end + place });
    }

    place += line.length + 1;
  }

  return changes;
}
