import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { IPreview, ITextDraw } from "@satd/model";

import type {
  IFontBuffer,
  IFontState,
  IPreviewLayout,
  IRectangle,
  IScreen,
  ISpriteLayout,
  ITextLayout,
  TKeyNames,
  TLayout,
} from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { encodeText } from "@satd/fonts";
import { isSpriteFont, MAX_TEXT_LENGTH } from "@satd/model";

import { EMPTY_FONT_BUFFER } from "../consts/index.ts";
import { ELayoutKind } from "../enums/index.ts";
import { getBoxRectangle } from "./box.helper.ts";
import { getClickArea } from "./click.helper.ts";
import { toFontState } from "./font-state.helper.ts";
import { insertKeyNames } from "./key.helper.ts";
import { breakLines } from "./line.helper.ts";
import { printLine, toFontBuffer } from "./print.helper.ts";
import { toTextPosition } from "./screen.helper.ts";
import { parseSpriteName, toSpriteRectangle } from "./sprite.helper.ts";
import { checkText } from "./text.helper.ts";



/**
 * @description
 * The byte of the asterisk. The game draws nothing of a text that starts with one.
 */
const ASTERISK_BYTE = 42;

/**
 * @description
 * Read a number the way the client reads the model and the vehicle colors of a preview:
 * each travels as 16 bits, and the client takes them for a signed number
 *
 * @param value - The number a script sets
 * @returns The number the client reads, from -32768 to 32767
 */
function toSignedWord(value: number): number {
  return (value << 16) >> 16;
}

/**
 * @description
 * Turn a rectangle the right way around: its left edge left of its right one, and its top above its bottom
 *
 * @param rectangle - The rectangle, whichever way it is turned
 * @returns The same place on the screen, the right way around
 */
function normalize(rectangle: IRectangle): IRectangle {
  return {
    left: Math.min(rectangle.left, rectangle.right),
    top: Math.min(rectangle.top, rectangle.bottom),
    right: Math.max(rectangle.left, rectangle.right),
    bottom: Math.max(rectangle.top, rectangle.bottom),
  };
}

/**
 * @description
 * Find the smallest rectangle that holds every one of a list of rectangles, whichever way each is turned
 *
 * @param rectangles - The rectangles
 * @returns The rectangle around them all, or null if there are none
 */
function toBounds(rectangles: ReadonlyArray<IRectangle>): TNullable<IRectangle> {
  const [first, ...others] = rectangles.map(normalize);

  return isDefined(first)
    ? others.reduce((bounds, rectangle) => ({
        left: Math.min(bounds.left, rectangle.left),
        top: Math.min(bounds.top, rectangle.top),
        right: Math.max(bounds.right, rectangle.right),
        bottom: Math.max(bounds.bottom, rectangle.bottom),
      }), first)
    : null;
}

/**
 * @description
 * Read the values of a model preview the way the client receives them
 *
 * @param preview - What the TextDraw shows as a model preview
 * @returns The same values, as the client reads them
 */
function toPreview(preview: IPreview): IPreview {
  const [primary, secondary] = preview.vehicleColors;

  return {
    model: toSignedWord(preview.model),
    rotation: { x: Math.fround(preview.rotation.x), y: Math.fround(preview.rotation.y), z: Math.fround(preview.rotation.z) },
    zoom: Math.fround(preview.zoom),
    vehicleColors: [toSignedWord(primary), toSignedWord(secondary)],
  };
}

/**
 * @description
 * Lay out a TextDraw that draws text, the way the client has the game print it.
 * The client checks the text and has the game put the names of keys in it when it found a key token.
 * The game then draws nothing of a text that is empty or starts with an asterisk: no line and no box.
 * Otherwise it draws the box first, sized by the number of lines, then prints the lines, which go to its font buffer.
 * See "Text that draws nothing" in docs/rendering/text.md and "When there is a box" in docs/rendering/box.md.
 *
 * @param textdraw - The TextDraw
 * @param state - The state of the font code for it
 * @param bytes - The bytes of its text, as the client receives them
 * @param clickArea - Where a click on it lands
 * @param buffer - The game's font buffer, as the TextDraw finds it
 * @returns The layout of the text
 */
function layoutText(textdraw: ITextDraw, state: IFontState, bytes: ReadonlyArray<number>, clickArea: TNullable<IRectangle>, buffer: IFontBuffer): ITextLayout {
  const checked = checkText(bytes);
  const text = checked.hasKeyToken ? insertKeyNames(checked.bytes, state.keyNames) : checked.bytes;
  const position = toTextPosition(textdraw.position, state.screen);
  const isDrawn = text.length > 0 && text[0] !== ASTERISK_BYTE;
  const lines = isDrawn ? breakLines(state, text, position, buffer) : [];
  const last = lines.at(-1);
  const prints = lines.flatMap((line, index) => printLine(state, line, index));
  const box = isDrawn && state.useBox ? { rectangle: getBoxRectangle(state, position, lines.length), color: state.boxColor } : null;

  return {
    kind: ELayoutKind.TEXT,
    sheet: state.source.sheet,
    lines,
    prints,
    box,
    clickArea,
    bounds: toBounds([
      ...(isDefined(box) ? [box.rectangle] : []),
      ...prints.flatMap(print => [...print.glyphs, ...print.buttons]).map(drawn => drawn.rectangle),
    ]),
    buffer: isDefined(last) ? toFontBuffer(state, last) : buffer,
  };
}

/**
 * @description
 * Lay out a sprite: one rectangle from the position and the text size, tinted by the color of the TextDraw.
 * See "What is drawn" in docs/rendering/sprites.md.
 *
 * @param textdraw - The TextDraw
 * @param screen - The screen
 * @param clickArea - Where a click on it lands
 * @returns The layout of the sprite
 */
function layoutSprite(textdraw: ITextDraw, screen: IScreen, clickArea: TNullable<IRectangle>): ISpriteLayout {
  const rectangle = toSpriteRectangle(textdraw.position, textdraw.textSize, screen);

  return {
    kind: ELayoutKind.SPRITE,
    rectangle,
    color: textdraw.color,
    name: parseSpriteName(textdraw.text),
    clickArea,
    bounds: normalize(rectangle),
  };
}

/**
 * @description
 * Lay out a model preview: the rectangle of a sprite, tinted by the color of the TextDraw,
 * for a picture of the model drawn on the background color.
 * See "How the result is drawn" in docs/rendering/previews.md.
 *
 * @param textdraw - The TextDraw
 * @param screen - The screen
 * @param clickArea - Where a click on it lands
 * @returns The layout of the model preview
 */
function layoutPreview(textdraw: ITextDraw, screen: IScreen, clickArea: TNullable<IRectangle>): IPreviewLayout {
  const rectangle = toSpriteRectangle(textdraw.position, textdraw.textSize, screen);

  return {
    kind: ELayoutKind.PREVIEW,
    rectangle,
    color: textdraw.color,
    backgroundColor: textdraw.backgroundColor,
    preview: toPreview(textdraw.preview),
    clickArea,
    bounds: normalize(rectangle),
  };
}

/**
 * @description
 * Lay a TextDraw out on a screen the way the game draws it there: where each of its lines and glyphs goes,
 * with its shadow or outline and its box, or the rectangle of its sprite or model preview,
 * and where a click on it lands. Everything is worked out in the pixels of that screen, by the game's own rules,
 * and nothing is painted here.
 * The game holds text back in a buffer that the TextDraws it prints share, and what a TextDraw finds there
 * decides the color some of its lines start in. The buffer is taken to be empty, as the first TextDraw of a frame finds it.
 * To lay out the TextDraws of a screen as the game prints them, from the lowest id up, give each one the buffer
 * the layout of the text before it left. What the game draws over what is not worked out here.
 * A sprite and a model preview are taken to have the texture slot the client draws them from. They leave the buffer alone.
 * See docs/rendering.md for the rules, part by part.
 *
 * @param textdraw - The TextDraw to lay out
 * @param data - The widths of the glyphs, as a fonts.dat gives them
 * @param screen - The screen to lay it out on
 * @param keyNames - The name of the key to show for each action a key token can name
 * @param buffer - The game's font buffer, as the TextDraw finds it
 * @returns The layout of the TextDraw, or null if its text is 800 bytes or more, which the client creates nothing for
 */
export function layoutTextDraw(textdraw: ITextDraw, data: IFontData, screen: IScreen, keyNames: TKeyNames = {}, buffer: IFontBuffer = EMPTY_FONT_BUFFER): TNullable<TLayout> {
  const { bytes } = encodeText(textdraw.text);
  const state = toFontState(textdraw, data, screen, keyNames);
  const clickArea = textdraw.selectable ? getClickArea(textdraw, screen) : null;

  if (bytes.length > MAX_TEXT_LENGTH) {
    return null;
  }

  if (isDefined(state)) {
    return layoutText(textdraw, state, bytes, clickArea, buffer);
  }

  return isSpriteFont(textdraw.font) ? layoutSprite(textdraw, screen, clickArea) : layoutPreview(textdraw, screen, clickArea);
}
