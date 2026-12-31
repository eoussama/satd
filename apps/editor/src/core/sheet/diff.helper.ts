import type { TNullable } from "@eoussama/core";
import type { ISheetChange } from "@satd/dsl";

import { findLineEnd, findLineStart } from "@satd/dsl";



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
 * How many lines of two texts can differ for it to be told which. Past that the lines between are taken for others as well, so that no text is waited for.
 */
const MOST_LINES = 1000;

/**
 * @description
 * A stretch of lines that is another in a second text, by the places of its lines in both
 */
interface IStretch {

  /**
   * @description
   * The place of its first line in the text there was
   */
  readonly from: number;

  /**
   * @description
   * The place after its last line there, which is that of the first one where nothing is replaced
   */
  readonly to: number;

  /**
   * @description
   * The place of the first line there is instead
   */
  readonly nowFrom: number;

  /**
   * @description
   * The place after the last one, which is that of the first one where nothing is put in
   */
  readonly nowTo: number;
}

/**
 * @description
 * Tell what a line is of, which is the property where it says one, and the line itself where it does not
 *
 * @param line - The line
 * @returns What two lines have in common of which one is the other with another value
 */
function readSubject(line: string): string {
  const colon = line.indexOf(":");

  return colon === -1 ? line : line.slice(0, colon + 1);
}

/**
 * @description
 * Find the lines that two lists of them have in common, in their order, as many as there are, and what lies between those: what Myers describes in
 * "An O(ND) Difference Algorithm and Its Variations", which is quick where little differs, however long the lists are
 *
 * @param old - The lines there were
 * @param now - The lines there are
 * @returns The stretches that differ, in their order, or null where too much does
 */
function findStretches(old: ReadonlyArray<string>, now: ReadonlyArray<string>): TNullable<Array<IStretch>> {
  const most = Math.min(old.length + now.length, MOST_LINES);
  // How far into the lines there were each diagonal comes, and what that was before each round.
  const reach = new Int32Array(2 * most + 3);
  const rounds: Array<Int32Array> = [];
  const isLower = (values: Int32Array, middle: number, round: number, diagonal: number): boolean => {
    return diagonal === -round || (diagonal !== round && (values[middle + diagonal - 1] ?? 0) < (values[middle + diagonal + 1] ?? 0));
  };
  let isDone = false;

  for (let round = 0; round <= most && !isDone; round++) {
    rounds.push(reach.slice(most - round, most + round + 3));

    for (let diagonal = -round; diagonal <= round && !isDone; diagonal += 2) {
      const middle = most + 1;
      let line = isLower(reach, middle, round, diagonal) ? reach[middle + diagonal + 1] ?? 0 : (reach[middle + diagonal - 1] ?? 0) + 1;

      while (line < old.length && line - diagonal < now.length && old[line] === now[line - diagonal]) {
        line++;
      }

      reach[middle + diagonal] = line;
      isDone = line >= old.length && line - diagonal >= now.length;
    }
  }

  if (!isDone) {
    return null;
  }

  const stretches: Array<IStretch> = [];
  let [to, nowTo] = [old.length, now.length];

  // From the last round to the first, each of which took one line out or put one in.
  for (let round = rounds.length - 1; round > 0; round--) {
    const values = rounds[round] ?? reach;
    const diagonal = to - nowTo;
    const isPutIn = isLower(values, round + 1, round, diagonal);
    const from = values[round + 1 + diagonal + (isPutIn ? 1 : -1)] ?? 0;
    const nowFrom = from - diagonal - (isPutIn ? 1 : -1);
    const [end, nowEnd] = isPutIn ? [from, nowFrom + 1] : [from + 1, nowFrom];
    const next = stretches.at(-1);

    if (next !== undefined && next.from === end && next.nowFrom === nowEnd) {
      stretches.pop();
      stretches.push({ ...next, from, nowFrom });
    }
    else {
      stretches.push({ from, to: end, nowFrom, nowTo: nowEnd });
    }

    [to, nowTo] = [from, nowFrom];
  }

  return stretches.reverse();
}

/**
 * @description
 * Find the lines that are others in a list of them. Lines of the same property stand for each other among those, so that a value that is another is no line that is.
 *
 * @param old - The lines there were
 * @param now - The lines there are
 * @returns The stretches that differ, in their order. A line that only has another value is a stretch of its own.
 */
function findLines(old: ReadonlyArray<string>, now: ReadonlyArray<string>): Array<IStretch> {
  const pair = ({ from, nowFrom, to }: Pick<IStretch, "from" | "nowFrom" | "to">): Array<IStretch> => {
    return old.slice(from, to).map((_, index) => ({ from: from + index, to: from + index + 1, nowFrom: nowFrom + index, nowTo: nowFrom + index + 1 }));
  };

  // Values that change here and there leave every line where it is, as most of what is done on the canvas does.
  if (old.length === now.length && old.every((line, index) => line === now[index] || readSubject(line) === readSubject(now[index] ?? ""))) {
    return pair({ from: 0, to: old.length, nowFrom: 0 });
  }

  const whole = { from: 0, to: old.length, nowFrom: 0, nowTo: now.length };

  // A line that something is put into with line breaks of its own is that line still, on both sides of what is put in.
  const isSplit = ({ from, nowFrom, nowTo, to }: IStretch): boolean => {
    const change = findChange(old.slice(from, to).join("\n"), now.slice(nowFrom, nowTo).join("\n"));

    return change !== null && (change.start === change.end || change.text === "");
  };

  return (findStretches(old, now) ?? [whole]).flatMap((stretch) => {
    const { from, nowFrom, nowTo, to } = stretch;

    if (to === from || nowTo === nowFrom || isSplit(stretch)) {
      return [stretch];
    }

    const found = findStretches(old.slice(from, to).map(readSubject), now.slice(nowFrom, nowTo).map(readSubject));
    const parts: Array<IStretch> = [];
    let [line, nowLine] = [from, nowFrom];

    // What lies between those that differ even in what they are of is of the same, one by one.
    for (const part of found ?? [{ from: 0, to: to - from, nowFrom: 0, nowTo: nowTo - nowFrom }]) {
      const next = { from: part.from + from, to: part.to + from, nowFrom: part.nowFrom + nowFrom, nowTo: part.nowTo + nowFrom };

      parts.push(...pair({ from: line, to: next.from, nowFrom: nowLine }), ...next.to - next.from === next.nowTo - next.nowFrom ? pair(next) : [next]);
      [line, nowLine] = [next.to, next.nowTo];
    }

    return [...parts, ...pair({ from: line, to, nowFrom: nowLine })];
  });
}

/**
 * @description
 * Find what two texts differ in, line by line: values that are written here and there change here and there, and what is put in or taken out is whole lines.
 * Nothing between them changes, so whoever has a caret there has it there still.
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

  const [start, end] = [findLineStart(before, whole.start), findLineEnd(before, whole.end)];
  const old = before.slice(start, end).split("\n");
  const now = after.slice(start, end + after.length - before.length).split("\n");
  const places = [start];

  old.forEach((line, index) => places.push((places[index] ?? 0) + line.length + 1));

  return findLines(old, now).flatMap(({ from, nowFrom, nowTo, to }) => {
    const [place, next] = [places[from] ?? 0, places[to] ?? 0];
    const lines = now.slice(nowFrom, nowTo);

    if (from < to && lines.length > 0) {
      const change = findChange(before.slice(place, next - 1), lines.join("\n"));

      return change === null ? [] : [{ ...change, start: change.start + place, end: change.end + place }];
    }

    // A line goes with the break before it, so that whoever has a caret at the end of the line before or at the start of the one after has it there still.
    return place > 0
      ? [{ start: place - 1, end: next - 1, text: lines.map(line => `\n${line}`).join("") }]
      : [{ start: place, end: next, text: lines.map(line => `${line}\n`).join("") }];
  });
}
