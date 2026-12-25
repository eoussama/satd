import type { ICode, ICodeBlock, ICodePiece, ICodeSpan, ILineRange } from "../types/code.type.ts";

import { tokenize } from "@satd/pawn";

import { CODE_BLOCK_LINES } from "../consts/code.const.ts";
import { highlightPawn } from "./highlight.helper.ts";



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
  return `${count} ${count === 1 ? "line" : "lines"}`;
}

/**
 * @description
 * Put the lines of some code in blocks, each with the stretches of it that have a color
 *
 * @param source - The code
 * @param starts - Where each line starts
 * @param spans - The stretches that have a color, in order
 * @returns The blocks, in order
 */
function toBlocks(source: string, starts: ReadonlyArray<number>, spans: ReadonlyArray<ICodeSpan>): Array<ICodeBlock> {
  const blocks: Array<ICodeBlock> = [];
  let first = 0;

  for (let line = 0; line < starts.length; line += CODE_BLOCK_LINES) {
    const count = Math.min(CODE_BLOCK_LINES, starts.length - line);
    const [start, end] = [starts[line] ?? 0, starts[line + count] ?? source.length];

    // A comment can go on from one block into the next, and is of both.
    while (first < spans.length && (spans[first]?.end ?? 0) <= start) {
      first++;
    }

    let last = first;

    while (last < spans.length && (spans[last]?.start ?? 0) < end) {
      last++;
    }

    blocks.push({ line, count, start, end, spans: spans.slice(first, last) });
  }

  return blocks;
}

/**
 * @description
 * Take Pawn code apart to show it
 *
 * @param source - The code
 * @returns The code with its pieces, its lines and the blocks it is shown in
 */
export function createCode(source: string): ICode {
  const pieces = tokenize(source);
  const starts = findLineStarts(source);

  return { source, tokens: pieces.tokens, starts, blocks: toBlocks(source, starts, highlightPawn(pieces)) };
}

/**
 * @description
 * Write a part of some code as it is shown: with a line feed at the end of each line. A carriage return would show as a blank.
 *
 * @param source - The code
 * @param start - Where the part starts
 * @param end - Where the part ends
 * @returns The part
 */
export function toShownText(source: string, start: number, end: number): string {
  return source.slice(start, end).replaceAll(/\r\n?/g, "\n");
}

/**
 * @description
 * Take a block of code apart into what is shown one after the other, each piece in one color
 *
 * @param source - The code
 * @param block - The block
 * @returns The pieces, which are the block when put together
 */
export function toPieces(source: string, block: ICodeBlock): Array<ICodePiece> {
  const pieces: Array<ICodePiece> = [];
  let place = block.start;

  for (const span of block.spans) {
    const [start, end] = [Math.max(span.start, block.start), Math.min(span.end, block.end)];

    if (start > place) {
      pieces.push({ text: toShownText(source, place, start), tone: null });
    }

    pieces.push({ text: toShownText(source, start, end), tone: span.tone });
    place = end;
  }

  if (place < block.end) {
    pieces.push({ text: toShownText(source, place, block.end), tone: null });
  }

  return pieces;
}
