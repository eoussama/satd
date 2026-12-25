import type { TNullable } from "@eoussama/core";
import type { IVector2, TColor } from "@satd/model";

import type { TButton, TPrintKind } from "../enums/index.ts";
import type { IFontBuffer, IFontState, ILine, IPlacedButton, IPlacedGlyph, IPrint } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { CELL_WIDTH, getCellHeight, getGlyph, getGlyphQuad, TILDE_BYTE } from "@satd/fonts";
import { toChannels, withAlpha } from "@satd/model";

import { BUTTON_BOTTOM, BUTTON_TOP, BUTTON_WIDTH, OUTLINE_DIRECTIONS, SHADOW_DIRECTIONS } from "../consts/index.ts";
import { EPrintKind } from "../enums/index.ts";
import { isFontBufferEmptied, writeFontBuffer } from "./buffer.helper.ts";
import { getAdvance } from "./font-state.helper.ts";
import { getPixelsPerUnit, isOnScreen } from "./screen.helper.ts";
import { applyToken, parseToken } from "./token.helper.ts";



// Every sum and product here is rounded to 32 bits with Math.fround, at the step the game rounds it at.
// The pen is tested against the edges of the screen for every glyph, so its last digit decides what is drawn.

/**
 * @description
 * The byte the game finds where a line ends, and prints as a glyph when a token stands right before it
 */
const END_OF_TEXT = 0;

/**
 * @description
 * The color the picture of a button is drawn in, before it takes the alpha of the text
 */
const WHITE: TColor = 0xFFFFFFFF;

/**
 * @description
 * Place the rectangle of a glyph at the pen, and find the part of the sheet it shows.
 * It is 32 times the scale wide whatever the glyph's own width, and half the height of the glyph's cell times the scale high.
 * See "The glyph rectangle" in docs/rendering/text.md.
 *
 * @param cell - The cell of the sheet the glyph is drawn from
 * @param x - Where the pen is, across
 * @param y - Where the pen is, down
 * @param scale - The scale of the glyphs
 * @param color - The color the glyph is drawn in
 * @returns The glyph, as it is drawn
 */
function placeGlyph(cell: number, x: number, y: number, scale: IVector2, color: TColor): IPlacedGlyph {
  const width = Math.fround(scale.x * CELL_WIDTH);
  const height = Math.fround(Math.fround(scale.y * getCellHeight(cell)) / 2);

  return {
    rectangle: { left: x, top: y, right: Math.fround(x + width), bottom: Math.fround(y + height) },
    cell,
    texture: getGlyphQuad(cell),
    color,
  };
}

/**
 * @description
 * Place the picture of a button at the pen. It is a square of 17 times the scale down,
 * a little below the top of the line, in white with the alpha of the text.
 * See "Buttons" in docs/rendering/tokens.md.
 *
 * @param button - The button
 * @param x - Where the pen is, across
 * @param y - Where the pen is, down
 * @param scale - The scale of the glyphs
 * @param color - The color the text has at that point
 * @param glyphsBefore - How many glyphs its print draws before it
 * @returns The button, as it is drawn
 */
function placeButton(button: TButton, x: number, y: number, scale: IVector2, color: TColor, glyphsBefore: number): IPlacedButton {
  return {
    rectangle: {
      left: x,
      top: Math.fround(y + Math.fround(scale.y * BUTTON_TOP)),
      right: Math.fround(x + Math.fround(scale.y * BUTTON_WIDTH)),
      bottom: Math.fround(y + Math.fround(scale.y * BUTTON_BOTTOM)),
    },
    button,
    color: withAlpha(WHITE, toChannels(color).alpha),
    glyphsBefore,
  };
}

/**
 * @description
 * Tell which way each copy of a line is shifted, in the order the game prints them before the line itself.
 * A shadow is one copy, to the right and down. An outline is eight copies, around the line, and there is no shadow then.
 * See "The copies" in docs/rendering/outline-shadow.md.
 *
 * @param state - The state of the font code
 * @returns The directions, one for each copy, or none for a text with neither
 */
export function getCopyDirections(state: IFontState): ReadonlyArray<readonly [across: number, down: number]> {
  if (state.shadow !== 0) {
    return SHADOW_DIRECTIONS;
  }

  return state.outline === 0 ? [] : OUTLINE_DIRECTIONS;
}

/**
 * @description
 * List the prints of a line in the order the game writes them, each with where its pen starts:
 * the shifted copies first, by the size of the shadow or of the outline in units, then the line itself.
 * See "The copies" in docs/rendering/outline-shadow.md.
 *
 * @param state - The state of the font code
 * @param line - The line
 * @returns The kind of each print, with where its pen starts across and down
 */
export function toOrigins(state: IFontState, line: ILine): Array<readonly [kind: TPrintKind, x: number, y: number]> {
  const unit = getPixelsPerUnit(state.screen);
  const size = state.shadow === 0 ? state.outline : state.shadow;
  const kind = state.shadow === 0 ? EPrintKind.OUTLINE : EPrintKind.SHADOW;
  const across = Math.fround(unit.x * size);
  const down = Math.fround(unit.y * size);

  return [
    ...getCopyDirections(state).map(([right, below]) => {
      return [kind, Math.fround(line.x + right * across), Math.fround(line.y + below * down)] as const;
    }),
    [EPrintKind.LINE, line.x, line.y],
  ];
}

/**
 * @description
 * Print the bytes of a line once, from a place of the pen, the way the game goes through an entry of its buffer.
 * A token changes the color of the line itself and never that of a copy. A button is drawn by the line itself only,
 * and moves the pen in a copy all the same, by its width and the outline taken as pixels.
 * When a token is the last thing of the line, the game reads the byte that ends the line as one more character:
 * fonts 0 and 1 take it for a blank, and fonts 2 and 3 draw a rectangle for it, from below the sheet.
 * It does the same for a print that holds nothing, unless that print is the first of the buffer when it is drawn:
 * only there does the game look for the end of a print before it reads its first byte.
 * In a font the game has no sheet for, every glyph is as wide as the width the game reads for it,
 * which is taken to be 0: none is placed. The buttons are placed like any other, and the pen moves by the outline alone.
 *
 * @param state - The state of the font code
 * @param line - The line to print
 * @param index - The number of the line, counted from 0 at the top
 * @param kind - Whether the line itself is printed, or one of its copies
 * @param x - Where the pen starts
 * @param y - Where the top of the print is
 * @param buffer - The font buffer, as the print finds it
 * @returns The print, with the glyphs and the buttons it draws
 */
function print(state: IFontState, line: ILine, index: number, kind: TPrintKind, x: number, y: number, buffer: IFontBuffer): IPrint {
  const { bytes } = line;
  const isCopy = kind !== EPrintKind.LINE;
  const emptiesBuffer = isFontBufferEmptied(buffer, state.sheet, line.size);
  const isFirst = emptiesBuffer || buffer.used === 0;
  const glyphs: Array<IPlacedGlyph> = [];
  const buttons: Array<IPlacedButton> = [];
  let color = isCopy ? state.backgroundColor : line.color;
  let pen = x;
  let place = 0;
  let isDone = bytes.length === 0 && isFirst;

  while (!isDone) {
    let button: TNullable<TButton> = null;

    while (bytes[place] === TILDE_BYTE && isNil(button)) {
      const token = parseToken(bytes, place);

      color = isCopy ? color : applyToken(color, token);
      button = token.button;
      place = token.end;
    }

    if (isDefined(button)) {
      if (!isCopy && isOnScreen(pen, y, state.screen)) {
        buttons.push(placeButton(button, pen, y, state.scale, color, glyphs.length));
      }

      pen = Math.fround(pen + Math.fround(state.outline + Math.fround(state.scale.y * BUTTON_WIDTH)));
    }
    else {
      const byte = bytes[place] ?? END_OF_TEXT;
      const cell = isDefined(state.source) ? getGlyph(state.source, byte).cell : null;

      if (isDefined(cell) && isOnScreen(pen, y, state.screen)) {
        glyphs.push(placeGlyph(cell, pen, y, state.scale, color));
      }

      pen = Math.fround(pen + getAdvance(state, byte));
      place += place < bytes.length ? 1 : 0;
    }

    isDone = place >= bytes.length;
  }

  return { kind, line: index, x, y, glyphs, buttons, emptiesBuffer };
}

/**
 * @description
 * Print a line the way the game does: its shifted copies first, then the line itself on top of them.
 * The copies are in the background color from the first glyph to the last, and each copy tests its own glyphs
 * against the edges of the screen. Each print is written to the game's font buffer in its turn,
 * from the buffer the line found, which the game empties first when it has to.
 * The game prints one glyph too many for a line that ends in a token, and for a print that holds nothing
 * and is not the first of the buffer. Only fonts 2 and 3 draw something for it.
 * See "The copies" in docs/rendering/outline-shadow.md, "A line that ends in a token" in docs/rendering/tokens.md
 * and "The font buffer" in docs/rendering/order.md.
 *
 * @param state - The state of the font code
 * @param line - The line to print
 * @param index - The number of the line, counted from 0 at the top
 * @returns The prints of the line, in the order the game writes them: the copies, then the line itself
 */
export function printLine(state: IFontState, line: ILine, index: number): Array<IPrint> {
  let buffer = line.buffer;

  return toOrigins(state, line).map(([kind, x, y]) => {
    const found = buffer;

    buffer = writeFontBuffer(found, state.sheet, line.size, line.bytes.length, kind !== EPrintKind.LINE);

    return print(state, line, index, kind, x, y, found);
  });
}

/**
 * @description
 * Tell what the game's font buffer holds once a line is printed:
 * the buffer the line found, with each of its copies and the line itself written to it in turn.
 * See "The font buffer" in docs/rendering/order.md.
 *
 * @param state - The state of the font code
 * @param line - The line
 * @returns The font buffer, as what the game prints next finds it
 */
export function toFontBuffer(state: IFontState, line: ILine): IFontBuffer {
  let { buffer } = line;

  for (let copies = getCopyDirections(state).length; copies > 0; copies--) {
    buffer = writeFontBuffer(buffer, state.sheet, line.size, line.bytes.length, true);
  }

  return writeFontBuffer(buffer, state.sheet, line.size, line.bytes.length, false);
}
