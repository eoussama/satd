import type { TNullable } from "@eoussama/core";

import type { ICaretMove, IDeletion, IShownText, ITyped, ITypedCode, TTextRange } from "../types/typing.type.ts";

import { findLine, findLineEnd, findOnLine, standAt } from "./place.helper.ts";



/*
 * Where the caret goes in a text that is typed on the canvas, and what a key takes out. A browser knows nothing of the lines of the game and nothing of its codes.
 * What has to do with either is told here, and all else is left to it.
 */

/**
 * @description
 * What parts words: a space, and an underscore, which is a blank in the game
 */
const GAP = /[\s_]/;

/**
 * @description
 * What words are made of
 */
const LETTER = /[\p{L}\p{N}]/u;

/**
 * @description
 * What kind of character something is, as far as words go
 *
 * @param character - The character
 * @returns 0 for what parts words, 1 for a letter or a digit, and 2 for any other sign
 */
function toWordKind(character: string): number {
  return GAP.test(character) ? 0 : LETTER.test(character) ? 1 : 2;
}

/**
 * @description
 * Find what stands right beside a place of the text and is no letter
 *
 * @param codes - What stands in the text
 * @param place - The place
 * @param way - Which side to look at: -1 for what is before it, 1 for what is after it
 * @returns What stands there, or null when it is a letter or nothing
 */
export function findBeside(codes: ReadonlyArray<ITypedCode>, place: number, way: -1 | 1): TNullable<ITypedCode> {
  return codes.find(({ end, start }) => (way < 0 ? end : start) === place) ?? null;
}

/**
 * @description
 * Take a place out of a code it is in, the way the caret was going: nobody types within a code, which would be another one with each letter
 *
 * @param codes - What stands in the text
 * @param place - The place
 * @param isBack - Whether the caret was going to the start of the text
 * @returns The place before or after the code, or the very place where it is in none
 */
export function leaveCode(codes: ReadonlyArray<ITypedCode>, place: number, isBack: boolean): number {
  const code = codes.find(({ end, start }) => place > start && place < end);

  return code === undefined ? place : isBack ? code.start : code.end;
}

/**
 * @description
 * Find where a word ends that begins at a place, or begins that ends there, for a key that goes by words: past what parts it from the place, and to its other end.
 * A code and a new line are words of their own.
 *
 * @param typed - What is typed
 * @param from - The place
 * @param way - -1 for the start of the text, 1 for its end
 * @returns The other end of the word
 */
export function findWordEnd(typed: ITyped, from: number, way: -1 | 1): number {
  const { codes, text } = typed;
  const beside = findBeside(codes, from, way);
  let place = from;

  if (beside !== null) {
    return way < 0 ? beside.start : beside.end;
  }

  const read = (): string => findBeside(codes, place, way) === null ? text.charAt(way < 0 ? place - 1 : place) : "";

  const pass = (kind: number): void => {
    while (read() !== "" && toWordKind(read()) === kind) {
      place += way;
    }
  };

  pass(0);

  if (read() !== "") {
    pass(toWordKind(read()));
  }

  return place;
}

/**
 * @description
 * Find the word a letter is in, which two clicks select: the letters and the digits around it, the signs around a sign, the spaces around a space.
 * A code is taken whole, and parts words.
 *
 * @param typed - What is typed
 * @param letter - The place the letter starts at
 * @returns The word
 */
export function findWord(typed: ITyped, letter: number): TTextRange {
  const { codes, text } = typed;
  const code = codes.find(({ end, start }) => letter >= start && letter < end);
  const kind = toWordKind(text.charAt(letter));
  let [start, end] = [letter, letter + 1];

  if (code !== undefined) {
    return [code.start, code.end];
  }

  while (start > 0 && findBeside(codes, start, -1) === null && toWordKind(text.charAt(start - 1)) === kind) {
    start--;
  }

  while (end < text.length && findBeside(codes, end, 1) === null && toWordKind(text.charAt(end)) === kind) {
    end++;
  }

  return [start, end];
}

/**
 * @description
 * Tell where a key takes the caret that goes by the lines of the game or comes to a code. The keys are those of the system:
 *
 * - Up and Down go to the line above and below, as far across as they set out from. Past the first line and the last they go to the start and the end of the text
 *   on a Mac, and nowhere elsewhere. On a Mac Control with P and N does the same.
 * - Home and End go to the ends of the line, and on a Mac Command with Left and Right, and Control with A and E.
 * - Page Up and Page Down go to the ends of the text.
 * - Left and Right go over a code in one step.
 *
 * @param press - The key press
 * @param typed - What is typed
 * @param shown - Where a caret stands
 * @param goal - How far across the key before this one set out from, or null when it went along no lines
 * @param isApple - Whether this is a Mac
 * @returns Where the caret goes, or null for what is the browser's to do
 */
export function findCaretMove(press: Pick<KeyboardEvent, "altKey" | "ctrlKey" | "key" | "metaKey" | "shiftKey">, typed: ITyped, shown: IShownText, goal: TNullable<number>, isApple: boolean): TNullable<ICaretMove> {
  const { altKey, ctrlKey, key, metaKey, shiftKey } = press;
  const { codes, end, isBackward, start, text } = typed;
  const caret = isBackward ? start : end;
  const line = findLine(shown, caret);
  const isPlain = !altKey && !ctrlKey && !metaKey;
  const isControl = isApple && ctrlKey && !altKey && !metaKey;
  const isCommand = isApple && metaKey && !altKey && !ctrlKey;

  if ((isPlain && (key === "ArrowUp" || key === "ArrowDown")) || (isControl && (key === "p" || key === "n"))) {
    const way = key === "ArrowUp" || key === "p" ? -1 : 1;
    // What is selected is left by its own end.
    const from = start !== end && !shiftKey ? way < 0 ? start : end : caret;
    const across = goal ?? standAt(shown, from).x;
    const next = findLine(shown, from) + way;

    if (next < 0 || next >= shown.lines.length) {
      return { to: isApple ? way < 0 ? 0 : text.length : from, goal: null };
    }

    return { to: findOnLine(shown, next, across), goal: across };
  }

  if (isPlain && (key === "ArrowLeft" || key === "ArrowRight")) {
    const way = key === "ArrowLeft" ? -1 : 1;
    const code = start === end || shiftKey ? findBeside(codes, caret, way) : null;

    return code === null || code.isBreak ? null : { to: way < 0 ? code.start : code.end, goal: null };
  }

  if ((!isApple && isPlain && key === "Home") || (isCommand && key === "ArrowLeft") || (isControl && key === "a")) {
    return { to: shown.lines[line]?.start ?? 0, goal: null };
  }

  if ((!isApple && isPlain && key === "End") || (isCommand && key === "ArrowRight") || (isControl && key === "e")) {
    return { to: findLineEnd(shown, codes, line), goal: null };
  }

  return isPlain && (key === "PageUp" || key === "PageDown") ? { to: key === "PageUp" ? 0 : text.length, goal: null } : null;
}

/**
 * @description
 * Tell what a key takes out that deletes, where the browser would cut a code in two or take out the wrong line:
 *
 * - Beside a code it is that code, which is selected first, so that nobody loses one without seeing it.
 * - By words it is up to the other end of the word, and by lines up to the end of the line of the game. At the start of a line it is the new line before it.
 *
 * @param inputType - What the browser is about to do, as it calls it
 * @param typed - What is typed, with nothing selected
 * @param shown - Where a caret stands
 * @returns What to take out, or null for what is the browser's to do
 */
export function findDeletion(inputType: string, typed: ITyped, shown: IShownText): TNullable<IDeletion> {
  const { codes, end: caret } = typed;
  const way = inputType.endsWith("Backward") ? -1 : 1;
  const beside = findBeside(codes, caret, way);
  const line = findLine(shown, caret);

  const upTo = (place: number): IDeletion => ({ range: [Math.min(place, caret), Math.max(place, caret)], isCode: false });

  if (beside !== null && !beside.isBreak) {
    return { range: [beside.start, beside.end], isCode: true };
  }

  if (inputType.includes("Word")) {
    return upTo(findWordEnd(typed, caret, way));
  }

  if (inputType.includes("Line")) {
    const to = way < 0 ? shown.lines[line]?.start ?? 0 : findLineEnd(shown, codes, line);

    return beside !== null && to === caret ? { range: [beside.start, beside.end], isCode: false } : upTo(to);
  }

  return null;
}
