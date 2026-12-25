import type { ISheetChange, ISheetRange } from "../types/index.ts";



/**
 * @description
 * A stretch of a text that is being changed: one that is left as it stands in the first text,
 * or one that was put in
 */
type TPiece = ISheetRange | string;

/**
 * @description
 * Put changes in the order of the text they are made to, and make one of two that touch or lie over one another:
 * it takes out what either takes out, and puts in what both put in, in their order.
 * Two changes that take out the same blank, as two declarations that go from one line do, are one change then.
 *
 * @param changes - The changes
 * @returns The changes by where each starts, of which no two touch
 */
function tidyChanges(changes: ReadonlyArray<ISheetChange>): Array<ISheetChange> {
  const tidy: Array<ISheetChange> = [];

  for (const change of changes.toSorted((first, second) => first.start - second.start || first.end - second.end)) {
    const last = tidy.at(-1);

    if (last !== undefined && last.end >= change.start) {
      tidy[tidy.length - 1] = { start: last.start, end: Math.max(last.end, change.end), text: `${last.text}${change.text}` };
    }
    else {
      tidy.push(change);
    }
  }

  return tidy.filter(change => change.end > change.start || change.text !== "");
}

/**
 * @description
 * Make changes to a text: take each stretch out and put its text in its place
 *
 * @param source - The text
 * @param changes - The changes, each told against the text as it is before any of them.
 * Two that touch or lie over one another are made as one.
 * @returns The text with every change made
 */
export function applySheetChanges(source: string, changes: ReadonlyArray<ISheetChange>): string {
  const pieces: Array<string> = [];
  let index = 0;

  for (const change of tidyChanges(changes)) {
    pieces.push(source.slice(index, change.start), change.text);
    index = change.end;
  }

  return `${pieces.join("")}${source.slice(index)}`;
}

/**
 * @description
 * Cut a list of pieces at a place of the text they make, so that a piece starts there
 *
 * @param pieces - The pieces
 * @param offset - The place, counted in the text the pieces make
 * @returns The pieces, and the place among them of the one that starts at the offset
 */
function cutPieces(pieces: ReadonlyArray<TPiece>, offset: number): readonly [pieces: Array<TPiece>, index: number] {
  const cut: Array<TPiece> = [];
  let index = -1;
  let reached = 0;

  for (const piece of pieces) {
    const length = typeof piece === "string" ? piece.length : piece.end - piece.start;
    const inside = offset - reached;

    if (index === -1 && inside > 0 && inside < length) {
      cut.push(typeof piece === "string" ? piece.slice(0, inside) : { start: piece.start, end: piece.start + inside });
      index = cut.length;
      cut.push(typeof piece === "string" ? piece.slice(inside) : { start: piece.start + inside, end: piece.end });
    }
    else {
      index = index === -1 && inside === 0 ? cut.length : index;
      cut.push(piece);
    }

    reached += length;
  }

  return [cut, index === -1 ? cut.length : index];
}

/**
 * @description
 * Make one list of changes out of two that follow each other: the first made to a text,
 * the second made to what the first gives. The list that comes out is told against the first text,
 * and gives the same text as making one after the other.
 * It is how a write-back that works in steps tells an editor what to replace in the text it still shows.
 *
 * @param source - The text the first changes are made to
 * @param first - The first changes, none over another
 * @param second - The changes to make to the text the first ones give, none over another
 * @returns The changes to make to the first text, in its order, of which no two touch
 */
export function composeSheetChanges(source: string, first: ReadonlyArray<ISheetChange>, second: ReadonlyArray<ISheetChange>): Array<ISheetChange> {
  let pieces: Array<TPiece> = [];
  let index = 0;

  for (const change of tidyChanges(first)) {
    pieces.push({ start: index, end: change.start }, change.text);
    index = change.end;
  }

  pieces.push({ start: index, end: source.length });

  // The later changes are made from the last to the first, so that the places of the earlier ones stay true.
  for (const change of tidyChanges(second).toReversed()) {
    const [tail, end] = cutPieces(pieces, change.end);
    const [head, start] = cutPieces(tail, change.start);

    pieces = [...head.slice(0, start), change.text, ...head.slice(end + head.length - tail.length)];
  }

  const changes: Array<ISheetChange> = [];
  let text = "";

  index = 0;

  for (const piece of [...pieces, { start: source.length, end: source.length }]) {
    if (typeof piece === "string") {
      text += piece;
    }
    else {
      changes.push({ start: index, end: piece.start, text });
      index = piece.end;
      text = "";
    }
  }

  return tidyChanges(changes);
}
