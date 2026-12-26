import type { ISheetChange } from "@satd/dsl";

import type { ILineChanges } from "../types/code.type.ts";

import { findChange } from "../sheet/diff.helper.ts";



/**
 * @description
 * A line two texts both have: which it is of the first, and which of the second
 */
type TAnchor = readonly [before: number, after: number];

/**
 * @description
 * Find the lines that are in both of two texts and only once in each, in as long a run of them as is in the same order in both.
 * They are what the texts are held against each other by: what lies between two of them is what changed there.
 *
 * @param before - The lines of a text
 * @param after - The lines of the text it became
 * @param head - How many lines the two start with alike, which are not looked at
 * @param tail - How many they end with alike, which are not either
 * @returns The lines, in their order
 */
function findAnchors(before: ReadonlyArray<string>, after: ReadonlyArray<string>, head: number, tail: number): Array<TAnchor> {
  const old = new Map<string, number>();
  const now = new Map<string, number>();

  for (let index = head; index < before.length - tail; index++) {
    const line = before[index] ?? "";

    old.set(line, old.has(line) ? -1 : index);
  }

  for (let index = head; index < after.length - tail; index++) {
    const line = after[index] ?? "";

    now.set(line, now.has(line) ? -1 : index);
  }

  // The longest run that rises in both: each line is put on the first pile whose last line stands after it in the first text,
  // and is told which line was the last of the pile before.
  const piles: Array<{ readonly anchor: TAnchor; readonly under: number }> = [];
  const chain: Array<{ readonly anchor: TAnchor; readonly under: number }> = [];
  const tops: Array<number> = [];

  for (const [line, place] of now) {
    const known = old.get(line) ?? -1;

    if (known === -1 || place === -1) {
      continue;
    }

    let [low, high] = [0, piles.length];

    while (low < high) {
      const middle = (low + high) >> 1;

      if ((piles[middle]?.anchor[0] ?? 0) < known) {
        low = middle + 1;
      }
      else {
        high = middle;
      }
    }

    const card = { anchor: [known, place] as const, under: low === 0 ? -1 : tops[low - 1] ?? -1 };

    piles[low] = card;
    tops[low] = chain.push(card) - 1;
  }

  const anchors: Array<TAnchor> = [];

  for (let index = tops.at(-1) ?? -1; index !== -1; index = chain[index]?.under ?? -1) {
    anchors.push(chain[index]?.anchor ?? [0, 0]);
  }

  return anchors.reverse();
}

/**
 * @description
 * Find what became of a text line by line: a line both texts have is left as it is, one that differs changes where it differs and nowhere else,
 * and lines that are new or gone are put in or taken out whole. So what is shown of the text stays where it is, and so does what is selected in it,
 * however much of the rest of it changes.
 *
 * @param before - A text whose lines end with a line feed
 * @param after - The text it became, whose lines do too
 * @returns What to replace in the first to get the second, in its order, and the lines of the second that are not in the first
 */
export function findLineChanges(before: string, after: string): ILineChanges {
  if (before === after) {
    return { changes: [], lines: [] };
  }

  const [old, now] = [before.split("\n"), after.split("\n")];
  const least = Math.min(old.length, now.length);
  let [head, tail] = [0, 0];

  while (head < least && old[head] === now[head]) {
    head++;
  }

  while (tail < least - head && old[old.length - 1 - tail] === now[now.length - 1 - tail]) {
    tail++;
  }

  const changes: Array<ISheetChange> = [];
  const lines: Array<number> = [];
  let [line, place] = [0, 0];
  let [from, to] = [head, head];

  /**
   * @description
   * Tell where a line of the first text starts. It is asked for lines further and further down.
   *
   * @param index - Which line, or how many lines there are for the end of the text
   * @returns The place, which for the end is where one more line would start
   */
  const startOf = (index: number): number => {
    while (line < index) {
      place += (old[line]?.length ?? 0) + 1;
      line++;
    }

    return place;
  };

  for (const [nextFrom, nextTo] of [...findAnchors(old, now, head, tail), [old.length - tail, now.length - tail] as const]) {
    let [endFrom, endTo] = [nextFrom, nextTo];

    // Lines that are there more than once, such as empty ones, are no anchors, and are left out of what changed here.
    while (from < endFrom && to < endTo && old[from] === now[to]) {
      from++;
      to++;
    }

    while (endFrom > from && endTo > to && old[endFrom - 1] === now[endTo - 1]) {
      endFrom--;
      endTo--;
    }

    for (; from < endFrom && to < endTo; from++, to++) {
      const change = findChange(old[from] ?? "", now[to] ?? "");
      const start = startOf(from);

      if (change !== null) {
        changes.push({ start: start + change.start, end: start + change.end, text: change.text });
        lines.push(to);
      }
    }

    // What is left are lines on one side alone. At the very end of the text it is the end of the line before them that goes or comes with them.
    if (from < endFrom) {
      const isLast = endFrom === old.length;
      const start = startOf(from);

      changes.push({ start: isLast ? start - 1 : start, end: startOf(endFrom) - (isLast ? 1 : 0), text: "" });
    }

    if (to < endTo) {
      const isLast = from === old.length;
      const added = now.slice(to, endTo).join("\n");
      const start = isLast ? before.length : startOf(from);

      changes.push({ start, end: start, text: isLast ? `\n${added}` : `${added}\n` });
      lines.push(...Array.from({ length: endTo - to }, (_, index) => to + index));
    }

    [from, to] = [nextFrom + 1, nextTo + 1];
  }

  return { changes, lines };
}
