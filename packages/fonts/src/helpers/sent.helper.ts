import type { ITextDraw } from "@satd/model";

import { encodeText } from "./encoding.helper.ts";



/*
 * What the server is given of a text, which is what a player sees of it.
 *
 * The game draws no last line for a text that ends in a space: the letters are gone, and a box is left with its padding alone
 * (docs/rendering/layout.md, "A string that ends in a space loses its last line"). The open.mp server takes such spaces away before
 * it sends the text, and nothing is known to do so for SA-MP. Nobody means the line to go, so the editor writes no such text for either.
 *
 * This is the one place that says what is written in its place. Whatever draws, measures, frames, checks or exports a TextDraw
 * asks here first. The document keeps the text as it was typed, and so does the text in the panel. The layout package stays
 * the game's own: it says what comes of the text it is given, and is given this one.
 *
 * - Spaces at the end are left out. A character the game has no byte for is not sent, so spaces before one at the end go too.
 * - A text with nothing else in it is written as an underscore, the blank a script writes for a box alone. Its box is one line high,
 *   as that of a text in which nothing shows should be. An empty text would draw no box, and crashes old SA-MP servers.
 * - Everything else is what it says. Spaces at the start and before a ~n~ or a color, and a ~n~ at the end, lose no line:
 *   the game draws them, both servers send them, and they are how texts are indented, moved over and boxes made higher.
 */

/**
 * @description
 * The byte of a space
 */
const SPACE_BYTE = 32;

/**
 * @description
 * What a text with nothing in it is written as: a blank, on which a line does not break and which the game draws no letter for
 */
const BLANK = "_";

/**
 * @description
 * The TextDraws whose text is written otherwise than it was typed, as they are given to whoever asks. Each stays the same one
 * for as long as the TextDraw it was made of does, which is how a layout knows that nothing changed.
 */
const known = new WeakMap<ITextDraw, ITextDraw>();

/**
 * @description
 * Find where what is written of a text for the server ends: after the last character of it that is no space and that the game has a byte for
 *
 * @param text - The text, as it was typed
 * @returns The place, which is 0 when nothing of it is written
 */
export function findSentEnd(text: string): number {
  let end = text.length;

  // This is asked for every TextDraw on every frame of a drag, so only the end of the text is looked at. A character is one unit of it or two.
  while (end > 0) {
    const character = Array.from(text.slice(Math.max(0, end - 2), end)).at(-1) ?? "";

    if (character !== " " && encodeText(character).bytes.length > 0) {
      break;
    }

    end -= character.length;
  }

  return end;
}

/**
 * @description
 * Tell what is written of a text for the server. What the game has no byte for stays in it, for whoever tells of what is left out.
 *
 * @param text - The text, as it was typed
 * @returns The text without the spaces at its end, or a blank when nothing is left of it
 */
export function toSentText(text: string): string {
  const last = text.charCodeAt(text.length - 1);

  // Nearly every text ends in a letter, a digit or a sign of ASCII, and is what it is.
  if (last > 0x20 && last < 0x7F) {
    return text;
  }

  const end = findSentEnd(text);

  return `${end === 0 ? BLANK : text.slice(0, end)}${text.slice(end).replaceAll(" ", "")}`;
}

/**
 * @description
 * Tell what is written of a TextDraw for the server
 *
 * @param textdraw - The TextDraw, as the document has it
 * @returns The TextDraw with its text as it is written, which is the same one when that is how it was typed
 */
export function toSentTextDraw(textdraw: ITextDraw): ITextDraw {
  const made = known.get(textdraw);

  if (made !== undefined) {
    return made;
  }

  const text = toSentText(textdraw.text);

  if (text === textdraw.text) {
    return textdraw;
  }

  const sent = { ...textdraw, text };

  known.set(textdraw, sent);

  return sent;
}

/**
 * @description
 * Count the bytes the server is given of a text, of which the game takes so many. A text with nothing in it counts for none.
 *
 * @param text - The text, as it was typed
 * @returns How many bytes there are, without the spaces at its end and what the game has no byte for
 */
export function countSentBytes(text: string): number {
  return encodeText(text).bytes.findLastIndex(byte => byte !== SPACE_BYTE) + 1;
}
