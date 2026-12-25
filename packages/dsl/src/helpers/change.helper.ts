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
 * Take a part of a piece
 *
 * @param piece - The piece
 * @param from - Where the part starts, counted in the piece
 * @param to - Where the part ends, counted in the piece
 * @returns The part, which is a piece of the same kind
 */
function slicePiece(piece: TPiece, from: number, to: number): TPiece {
  return typeof piece === "string" ? piece.slice(from, to) : { start: piece.start + from, end: piece.start + to };
}

/**
 * @description
 * Make changes to the text a list of pieces makes: what each change takes out goes, and its text stands in its place.
 * A text that is put in where a piece starts stands before that piece.
 * The pieces and the changes are gone through once, side by side, however many there are of either.
 *
 * @param pieces - The pieces
 * @param changes - The changes, told against the text the pieces make, in its order, of which no two touch
 * @returns The pieces of the text with every change made
 */
function replacePieces(pieces: ReadonlyArray<TPiece>, changes: ReadonlyArray<ISheetChange>): Array<TPiece> {
  const replaced: Array<TPiece> = [];
  let next = 0;
  let reached = 0;
  let kept = 0;

  for (const piece of pieces) {
    const length = typeof piece === "string" ? piece.length : piece.end - piece.start;
    const end = reached + length;
    let change = changes[next];

    // What a change that started in an earlier piece takes out of this one is gone already.
    kept = Math.max(kept, reached);

    while (change !== undefined && change.start < end) {
      if (change.start > kept) {
        replaced.push(slicePiece(piece, kept - reached, change.start - reached));
      }

      replaced.push(change.text);
      kept = change.end;
      next++;
      change = changes[next];
    }

    if (kept < end) {
      replaced.push(slicePiece(piece, kept - reached, length));
    }

    reached = end;
  }

  // A change that is left starts where the text ends, and puts its text there.
  return [...replaced, ...changes.slice(next).map(change => change.text)];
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
  const pieces: Array<TPiece> = [];
  let index = 0;

  for (const change of tidyChanges(first)) {
    pieces.push({ start: index, end: change.start }, change.text);
    index = change.end;
  }

  pieces.push({ start: index, end: source.length });

  const changes: Array<ISheetChange> = [];
  let text = "";

  index = 0;

  for (const piece of [...replacePieces(pieces, tidyChanges(second)), { start: source.length, end: source.length }]) {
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
