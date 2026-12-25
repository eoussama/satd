import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";

import type { TButton, TTokenKind } from "../enums/index.ts";
import type { IToken } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { TILDE_BYTE } from "@satd/fonts";
import { toChannels, toColor, withAlpha } from "@satd/model";

import {
  LIGHTER_SCALE,
  LIGHTER_TOKEN,
  NEW_LINE_TOKEN,
  SMALL_ONLY_TOKEN,
  TOKEN_BUTTONS,
  TOKEN_COLORS,
} from "../consts/index.ts";
import { ETokenKind } from "../enums/index.ts";



/**
 * @description
 * The byte the game finds where a text ends
 */
const END_OF_TEXT = 0;

/**
 * @description
 * The most a channel of a color can be
 */
const MAX_CHANNEL = 255;

/**
 * @description
 * Turn the byte that decides a token into the letter its tables are kept under.
 * A capital counts as its small letter, but for the one token that is read small only.
 *
 * @param letter - The byte right after the opening tilde
 * @returns The small letter or the sign to look the token up by
 */
function toKey(letter: number): string {
  const key = String.fromCharCode(letter);
  const small = key.toLowerCase();

  return small === SMALL_ONLY_TOKEN ? key : small;
}

/**
 * @description
 * Tell what a token does, from what its letter was found to stand for
 *
 * @param key - The small letter or the sign of the token
 * @param color - The color the token gives, if it is a color token
 * @param button - The button the token draws, if it is a button token
 * @returns The kind of the token
 */
function toKind(key: string, color: TNullable<TColor>, button: TNullable<TButton>): TTokenKind {
  if (isDefined(color)) {
    return ETokenKind.COLOR;
  }

  if (isDefined(button)) {
    return ETokenKind.BUTTON;
  }

  if (key === LIGHTER_TOKEN) {
    return ETokenKind.LIGHTER;
  }

  return key === NEW_LINE_TOKEN ? ETokenKind.NEW_LINE : ETokenKind.SKIPPED;
}

/**
 * @description
 * Make a channel of a color lighter, the way the lighter token does: times 1.5, without the fraction, 255 at most
 *
 * @param channel - The red, the green or the blue of a color
 * @returns The lighter channel
 */
function lighten(channel: number): number {
  return Math.min(Math.trunc(channel * LIGHTER_SCALE), MAX_CHANNEL);
}

/**
 * @description
 * Read the token that opens at a place of a text, the way the game's font code does.
 * It looks at the byte after the opening tilde and at nothing else, then skips everything up to the closing tilde.
 * So ~red~ is the red of ~r~, and two tildes side by side are a token that does nothing.
 * The game does not watch for the end of the text when it looks for the closing tilde: it reads on into the memory
 * behind a text that leaves a token open. Nothing can be told of what it finds there, so here such a token
 * runs to the end of the text.
 * See "The form" and "The tokens" in docs/rendering/tokens.md.
 *
 * @param bytes - The bytes of the text
 * @param start - The place of the opening tilde
 * @returns The token
 */
export function parseToken(bytes: ReadonlyArray<number>, start: number): IToken {
  const letter = bytes[start + 1] ?? END_OF_TEXT;
  const closing = bytes.indexOf(TILDE_BYTE, start + 1);
  const key = toKey(letter);
  const color = TOKEN_COLORS[key] ?? null;
  const button = TOKEN_BUTTONS[key] ?? null;

  return {
    kind: toKind(key, color, button),
    letter,
    end: closing === -1 ? bytes.length : closing + 1,
    color,
    button,
  };
}

/**
 * @description
 * Give a color what a token does to it.
 * A color token replaces its red, its green and its blue, and the lighter token multiplies them by 1.5.
 * The alpha stays what it was either way, and any other token leaves the color alone.
 * See "Colors" in docs/rendering/tokens.md.
 *
 * @param color - The color the text has when the token is met
 * @param token - The token
 * @returns The color the text has from there on
 */
export function applyToken(color: TColor, token: IToken): TColor {
  const { red, green, blue, alpha } = toChannels(color);

  if (token.kind === ETokenKind.LIGHTER) {
    return toColor({ red: lighten(red), green: lighten(green), blue: lighten(blue), alpha });
  }

  return isDefined(token.color) ? withAlpha(token.color, alpha) : color;
}
