import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ITextDraw, TFont, TPreviewFont, TSpriteFont } from "@satd/model";

import type { IFontState, IScreen, TKeyNames } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { getFontSource, getGlyph, getGlyphWidth } from "@satd/fonts";
import { isPreviewFont, isSpriteFont } from "@satd/model";

import { toGlyphScale, toTextWidth } from "./screen.helper.ts";



/**
 * @description
 * The width taken for a glyph whose width the game reads in memory that holds no font data:
 * the memory that follows its two tables, for some bytes of font 3, and for every byte of fonts 4 and 5,
 * which have no table. What the game finds there cannot be told. For fonts 4 and 5 it is the panes of glass
 * the game keeps falling when a window breaks, which hold nothing until one has broken.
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
 * Tell what stands for the sheet of the text of a sprite or of a model preview the client prints as text:
 * its own font, which the game has no sheet for
 *
 * @param font - The font of the TextDraw
 * @param hasSlot - Whether the client holds a texture slot for the TextDraw
 * @returns The font, or null if it is not one of the two or the client draws the picture of the TextDraw
 */
function toOwnSheet(font: TFont, hasSlot: boolean): TNullable<TSpriteFont | TPreviewFont> {
  return !hasSlot && (isSpriteFont(font) || isPreviewFont(font)) ? font : null;
}

/**
 * @description
 * Set the state of the game's font code the way the client does before it has the game print a TextDraw's text.
 * The outline takes the place of the shadow when it is not 0, and both are read as signed bytes.
 * Both values of the text size are scaled across the screen: the first is the edge lines wrap at,
 * the second the width of centered lines.
 * The client prints the text of a sprite or of a model preview too when it holds no texture slot for it,
 * and sets the same state, with font 4 or font 5 as the font: the game has neither a sheet nor widths for those.
 * See "What the client sets" in docs/rendering/text.md and "Which kind it is" in docs/rendering/properties.md.
 *
 * @param textdraw - The TextDraw whose text is printed
 * @param data - The widths of the glyphs
 * @param screen - The screen the text is printed on
 * @param keyNames - The name of the key to show for each action a key token can name
 * @param hasSlot - Whether the client holds a texture slot for it, which only a sprite or a model preview can lack
 * @returns The state of the font code, or null for a sprite or a model preview the client draws from its texture slot, and for a font that is none of the six
 */
export function toFontState(textdraw: ITextDraw, data: IFontData, screen: IScreen, keyNames: TKeyNames = {}, hasSlot: boolean = true): TNullable<IFontState> {
  const source = getFontSource(textdraw.font);
  const sheet = source?.sheet ?? toOwnSheet(textdraw.font, hasSlot);
  const outline = toSignedByte(textdraw.outline);

  if (isNil(sheet)) {
    return null;
  }

  return {
    screen,
    data,
    keyNames,
    source,
    sheet,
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
 * A font the game has no width table for moves the pen by the outline alone, whatever the byte.
 * The sum and the product are each rounded to 32 bits, as the game computes them.
 * See "The advance" in docs/rendering/text.md.
 *
 * @param state - The state of the font code
 * @param byte - The byte, from 0 to 255
 * @returns The advance of the byte, in pixels
 */
export function getAdvance(state: IFontState, byte: number): number {
  const { source } = state;
  const width = isDefined(source) ? getGlyphWidth(state.data, source, getGlyph(source, byte), state.proportional) ?? UNKNOWN_WIDTH : UNKNOWN_WIDTH;

  return Math.fround(Math.fround(width + state.outline) * state.scale.x);
}
