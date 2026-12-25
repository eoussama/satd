import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ITextDraw } from "@satd/model";

import type { IFontState, IScreen, TKeyNames } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { getFontSource, getGlyph, getGlyphWidth } from "@satd/fonts";

import { toGlyphScale, toTextWidth } from "./screen.helper.ts";



/**
 * @description
 * The width taken for a glyph whose width the game reads in the memory that follows its two tables.
 * That memory holds no font data, and what the game finds there cannot be told.
 */
const UNKNOWN_WIDTH = 0;

/**
 * @description
 * Read a number the way the game reads the size of a shadow or of an outline:
 * it travels as one byte, and the game takes that byte for a signed number.
 * So 255 is read as -1, and 200 as -56.
 *
 * @param value - The number a script sets
 * @returns The number the game reads, from -128 to 127
 */
function toSignedByte(value: number): number {
  return (value << 24) >> 24;
}

/**
 * @description
 * Set the state of the game's font code the way the client does before it has the game print a TextDraw's text.
 * The outline takes the place of the shadow when it is not 0, and both are read as signed bytes.
 * Both values of the text size are scaled across the screen: the first is the edge lines wrap at,
 * the second the width of centered lines.
 * See "What the client sets" in docs/rendering/text.md.
 *
 * @param textdraw - The TextDraw whose text is printed
 * @param data - The widths of the glyphs
 * @param screen - The screen the text is printed on
 * @param keyNames - The name of the key to show for each action a key token can name
 * @returns The state of the font code, or null if the font of the TextDraw is not one that draws text
 */
export function toFontState(textdraw: ITextDraw, data: IFontData, screen: IScreen, keyNames: TKeyNames = {}): TNullable<IFontState> {
  const source = getFontSource(textdraw.font);
  const outline = toSignedByte(textdraw.outline);

  if (isNil(source)) {
    return null;
  }

  return {
    screen,
    data,
    keyNames,
    source,
    scale: toGlyphScale(textdraw.letterSize, screen),
    color: textdraw.color,
    alignment: textdraw.alignment,
    wrapEdge: toTextWidth(textdraw.textSize.x, screen),
    centerSize: toTextWidth(textdraw.textSize.y, screen),
    useBox: textdraw.useBox,
    boxColor: textdraw.boxColor,
    proportional: textdraw.proportional,
    backgroundColor: textdraw.backgroundColor,
    shadow: outline === 0 ? toSignedByte(textdraw.shadow) : 0,
    outline,
  };
}

/**
 * @description
 * Tell how far the pen moves for one byte of text, in pixels.
 * It is the width of the byte's glyph, or the one fixed width when proportional is off,
 * plus the outline, times the scale across. A blank and a space move the pen like any glyph, and a shadow adds nothing.
 * The sum and the product are each rounded to 32 bits, as the game computes them.
 * See "The advance" in docs/rendering/text.md.
 *
 * @param state - The state of the font code
 * @param byte - The byte, from 0 to 255
 * @returns The advance of the byte, in pixels
 */
export function getAdvance(state: IFontState, byte: number): number {
  const glyph = getGlyph(state.source, byte);
  const width = getGlyphWidth(state.data, state.source, glyph, state.proportional) ?? UNKNOWN_WIDTH;

  return Math.fround(Math.fround(width + state.outline) * state.scale.x);
}
