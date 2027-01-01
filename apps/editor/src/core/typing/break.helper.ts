import { listCodes } from "@satd/layout";
import { LINE_BREAK } from "../consts/typing.const.ts";



/*
 * The field a text is typed in on the canvas holds the text of the document as it is written, but for one thing: a new line of the game is a new line there.
 * So Enter and what takes one out again are the browser's own, and a screen reader reads lines. This is all that knows of the difference.
 */

/**
 * @description
 * What a new line is in a field
 */
const FIELD_BREAK = "\n";

/**
 * @description
 * Write a text of the document as the field holds it. A token that is written otherwise, such as ~N~, stays one, and so does what only looks like one
 * between two others.
 *
 * @param text - The text, as the document has it
 * @returns What the field holds
 */
export function toFieldText(text: string): string {
  let typed = "";
  let last = 0;

  for (const { start, end } of listCodes(text)) {
    if (text.slice(start, end) === LINE_BREAK) {
      typed += `${text.slice(last, start)}${FIELD_BREAK}`;
      last = end;
    }
  }

  return typed + text.slice(last);
}

/**
 * @description
 * Write what the field holds as the text of the document
 *
 * @param value - What the field holds
 * @returns The text
 */
export function toDocumentText(value: string): string {
  return value.replaceAll(FIELD_BREAK, LINE_BREAK);
}

/**
 * @description
 * Write what the field holds with each place where the document has it, and with something no token can have in it where a new line is
 *
 * @param value - What the field holds
 * @returns A text as long as that of the document
 */
export function toMaskedText(value: string): string {
  return value.replaceAll(FIELD_BREAK, FIELD_BREAK.repeat(LINE_BREAK.length));
}

/**
 * @description
 * Tell where a place of the field is in the text of the document
 *
 * @param value - What the field holds
 * @param place - The place in the field
 * @returns The place in the text
 */
export function toTextPlace(value: string, place: number): number {
  return toMaskedText(value.slice(0, place)).length;
}

/**
 * @description
 * Tell where a place of the text of the document is in the field. One within a new line is after it there.
 *
 * @param value - What the field holds
 * @param place - The place in the text
 * @returns The place in the field
 */
export function toFieldPlace(value: string, place: number): number {
  let at = 0;
  let index = 0;

  while (index < value.length && at < place) {
    at += value[index] === FIELD_BREAK ? LINE_BREAK.length : 1;
    index++;
  }

  return index;
}
