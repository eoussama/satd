import type { IRectangle, IScreen } from "@satd/layout";

import type { IChatLayout, IChatLine, IColoredText, IInterfaceFont, IPlacedLetter, IPlacedLine, ITypingLayout } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import {
  AUTHOR_GAP,
  CHAT_GAP,
  CHAT_KEPT,
  CHAT_LEFT,
  CHAT_PAGE_MAX,
  CHAT_PAGE_MIN,
  CHAT_TOP,
  SCROLL_BAR,
  THIN_OUTLINE_WIDTH,
  TYPING_CURSOR,
  TYPING_LINE,
} from "../consts/index.ts";
import { getChatFont, measureText } from "./interface-font.helper.ts";



/**
 * @description
 * Bring a number of lines to one the chat can have: a whole one, as /pagesize takes it
 *
 * @param page - The number asked for
 * @returns The nearest number the chat can have, which is the least when the one asked for is no number
 */
export function clampChatPage(page: number): number {
  return Number.isNaN(page) ? CHAT_PAGE_MIN : Math.min(CHAT_PAGE_MAX, Math.max(CHAT_PAGE_MIN, Math.round(page)));
}

/**
 * @description
 * Tell how thick the outline of the chat is on a screen
 *
 * @param screen - The screen
 * @returns How many pixels
 */
export function getChatOutline(screen: IScreen): number {
  return screen.width > THIN_OUTLINE_WIDTH ? 2 : 1;
}

/**
 * @description
 * Place words from a pen on, all of them measured as one text whatever color they have
 *
 * @param words - The words
 * @param x - Where the pen starts
 * @param font - The font
 * @returns The letters, and where the pen ends
 */
function placeWords(words: ReadonlyArray<IColoredText>, x: number, font: IInterfaceFont): readonly [letters: Array<IPlacedLetter>, end: number] {
  const { pens, width } = measureText(words.map(({ text }) => text).join(""), font);
  const letters = words.flatMap(({ text, color }) => Array.from(text, character => ({ character, color })));

  return [letters.map((letter, index) => ({ ...letter, x: x + (pens[index] ?? 0) })), x + width];
}

/**
 * @description
 * Place words on a line of their own
 *
 * @param words - The words
 * @param x - Where they start, in pixels
 * @param top - The top of the line, in pixels
 * @param font - The font
 * @returns The line
 */
export function placeLine(words: ReadonlyArray<IColoredText>, x: number, top: number, font: IInterfaceFont): IPlacedLine {
  const [letters, end] = placeWords(words, x, font);

  return { top, end, letters };
}

/**
 * @description
 * Place a line of the chat. The name of a player and its colon are written first, and what the player says a few pixels after them.
 *
 * @param line - The line
 * @param top - Its top, in pixels
 * @param font - The font
 * @returns The line where it stands
 */
function placeChatLine(line: IChatLine, top: number, font: IInterfaceFont): IPlacedLine {
  const { author, words } = line;

  if (isNil(author)) {
    return placeLine(words, CHAT_LEFT, top, font);
  }

  const [name, colon] = placeWords([{ ...author, text: `${author.text}:` }], CHAT_LEFT, font);
  const [letters, end] = placeWords(words, colon + AUTHOR_GAP, font);

  return { top, end, letters: [...name, ...letters] };
}

/**
 * @description
 * Find where the client writes the chat on a screen. Nothing of it is stretched: it starts at the same pixel on every screen,
 * and its letters have one of four sizes, by the width of the screen. The page is filled from the bottom.
 * See "The chat" in docs/rendering/hud.md.
 *
 * @param screen - The screen
 * @param lines - The lines there are, the oldest first. Those that are more than a page are out of sight.
 * @param page - How many lines a page has
 * @returns Where the lines stand
 */
export function layoutChat(screen: IScreen, lines: ReadonlyArray<IChatLine>, page: number): IChatLayout {
  const font = getChatFont(screen);
  const shown = lines.slice(-page);

  return {
    font,
    outline: getChatOutline(screen),
    lines: shown.map((line, index) => placeChatLine(line, CHAT_TOP + (page - shown.length + index) * (font.line + CHAT_GAP), font)),
  };
}

/**
 * @description
 * Find where the line a player types in is, which opens under the chat, and the bar that shows beside the chat with it.
 * See "The line a player types in" in docs/rendering/hud.md.
 *
 * @param screen - The screen
 * @param page - How many lines a page of the chat has
 * @returns Where the line and the bar are
 */
export function layoutTyping(screen: IScreen, page: number): ITypingLayout {
  const step = getChatFont(screen).line + CHAT_GAP;
  const top = CHAT_TOP + (page + 1) * step;
  const box = { left: TYPING_LINE.left, top, right: TYPING_LINE.left + Math.min(Math.trunc(screen.width * TYPING_LINE.share), TYPING_LINE.width), bottom: top + TYPING_LINE.height };
  const bar = { left: SCROLL_BAR.left, top: SCROLL_BAR.top, right: SCROLL_BAR.right, bottom: SCROLL_BAR.top + step * page - SCROLL_BAR.shorter };
  const onBar = (from: number, to: number): IRectangle => ({ ...bar, top: from, bottom: to });
  const [start, end] = [bar.top + SCROLL_BAR.arrow, bar.bottom - SCROLL_BAR.arrow];
  const thumb = Math.max(Math.floor((end - start) * page / CHAT_KEPT), SCROLL_BAR.thumb);

  return {
    box,
    cursor: { left: box.left + TYPING_CURSOR.inset, top: box.top + TYPING_CURSOR.inset, right: box.left + TYPING_CURSOR.inset + TYPING_CURSOR.width, bottom: box.bottom - TYPING_CURSOR.inset },
    bar,
    up: onBar(bar.top, start),
    down: onBar(end, bar.bottom),
    thumb: onBar(end - thumb, end),
  };
}
