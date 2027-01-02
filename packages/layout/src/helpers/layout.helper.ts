import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { IPreview, ITextDraw } from "@satd/model";

import type {
  IBox,
  IFontBuffer,
  ILine,
  IPreviewLayout,
  IPrint,
  IReadText,
  IRectangle,
  IScreen,
  ISpriteLayout,
  ITextExtent,
  ITextLayout,
  ITextPlace,
  TKeyNames,
  TLayout,
} from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { encodeText } from "@satd/fonts";
import { isSpriteFont, MAX_TEXT_LENGTH } from "@satd/model";

import { DEFAULT_KEY_NAMES, EMPTY_FONT_BUFFER } from "../consts/index.ts";
import { ELayoutKind } from "../enums/index.ts";
import { getBoxRectangle } from "./box.helper.ts";
import { getClickArea } from "./click.helper.ts";
import { toFontState } from "./font-state.helper.ts";
import { breakLines } from "./line.helper.ts";
import { getTextBounds, getTextExtent, listPrints } from "./place.helper.ts";
import { toFontBuffer } from "./print.helper.ts";
import { normalizeRectangle } from "./rectangle.helper.ts";
import { toTextPosition, toTextWidth } from "./screen.helper.ts";
import { parseSpriteName, toSpriteRectangle } from "./sprite.helper.ts";
import { isTextPrinted, toPrintedText } from "./text.helper.ts";
import { readText, readWalks } from "./walk.helper.ts";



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
 * Put the layout of a text together. What is made of its glyphs is worked out once somebody reads it:
 * what is drawn in outline, framed and measured has no use for the prints, and a display list takes the glyphs in runs.
 *
 * @param place - Where the text stands
 * @param lines - Its lines, each with the font buffer as it finds it
 * @param box - Its box, or null when it has none
 * @param clickArea - Where a click on it lands
 * @param buffer - The game's font buffer once the text is printed
 * @returns The layout of the text
 */
export function toTextLayout(place: ITextPlace, lines: ReadonlyArray<ILine>, box: TNullable<IBox>, clickArea: TNullable<IRectangle>, buffer: IFontBuffer): ITextLayout {
  let prints: TNullable<ReadonlyArray<IPrint>> = null;
  let extent: TNullable<ITextExtent> = null;
  let bounds: TNullable<IRectangle> | undefined;

  return {
    kind: ELayoutKind.TEXT,
    sheet: place.state.sheet,
    lines,
    get prints(): ReadonlyArray<IPrint> {
      prints ??= listPrints(place, lines);

      return prints;
    },
    box,
    clickArea,
    get bounds(): TNullable<IRectangle> {
      bounds = bounds === undefined ? getTextBounds(place, box) : bounds;

      return bounds;
    },
    get extent(): ITextExtent {
      extent ??= getTextExtent(place, box);

      return extent;
    },
    buffer,
  };
}

/**
 * @description
 * Lay out a TextDraw the client draws as text, the way it has the game print it, from what was read of the text.
 * The game draws nothing of a text that is empty or starts with an asterisk: no line and no box.
 * Otherwise it draws the box first, sized by the number of lines, then prints the lines, which go to its font buffer.
 * See "Text that draws nothing" in docs/rendering/text.md and "When there is a box" in docs/rendering/box.md.
 *
 * @param read - What was read of the text, which is the same wherever it stands
 * @param textdraw - The TextDraw, where it stands
 * @param clickArea - Where a click on it lands
 * @param buffer - The game's font buffer, as the TextDraw finds it
 * @returns The layout of the text, with where it stands
 */
export function standText(read: IReadText, textdraw: ITextDraw, clickArea: TNullable<IRectangle>, buffer: IFontBuffer): readonly [layout: ITextLayout, place: ITextPlace] {
  const { screen, wrapEdge, useBox, boxColor } = read.state;
  const edge = toTextWidth(textdraw.textSize.x, screen);
  const state = edge === wrapEdge ? read.state : { ...read.state, wrapEdge: edge };
  const position = toTextPosition(textdraw.position, screen);
  const isDrawn = isTextPrinted(read.bytes);
  const lines = isDrawn ? breakLines(state, read.bytes, position, buffer, read.measures) : [];
  const walks = readWalks(read, lines);
  const box = isDrawn && useBox ? { rectangle: getBoxRectangle(state, position, lines.length), color: boxColor } : null;
  const place: ITextPlace = { read, state, lines, walks: walks.every(walk => isDefined(walk.steps)) ? walks : null, placed: null };
  const last = lines.at(-1);

  return [toTextLayout(place, lines, box, clickArea, isDefined(last) ? toFontBuffer(state, last) : buffer), place];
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
    bounds: normalizeRectangle(rectangle),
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
    bounds: normalizeRectangle(rectangle),
  };
}

/**
 * @description
 * Lay a TextDraw out from nothing but the TextDraw, and tell where its text stands, for it to be laid out from there the next time
 *
 * @param textdraw - The TextDraw to lay out
 * @param data - The widths of the glyphs
 * @param screen - The screen to lay it out on
 * @param keyNames - The name of the key to show for each action a key token can name
 * @param buffer - The game's font buffer, as the TextDraw finds it
 * @param hasSlot - Whether the client holds a texture slot for it
 * @returns The layout, or null for a TextDraw the client does not create, with where its text stands, or null for one that is not drawn as text
 */
export function layoutWhole(textdraw: ITextDraw, data: IFontData, screen: IScreen, keyNames: TKeyNames, buffer: IFontBuffer, hasSlot: boolean): readonly [layout: TNullable<TLayout>, place: TNullable<ITextPlace>] {
  const { bytes } = encodeText(textdraw.text);

  if (bytes.length > MAX_TEXT_LENGTH) {
    return [null, null];
  }

  const state = toFontState(textdraw, data, screen, keyNames, hasSlot);
  const clickArea = textdraw.selectable ? getClickArea(textdraw, screen, hasSlot) : null;

  if (isDefined(state)) {
    return standText(readText(state, toPrintedText(bytes, keyNames)), textdraw, clickArea, buffer);
  }

  return [isSpriteFont(textdraw.font) ? layoutSprite(textdraw, screen, clickArea) : layoutPreview(textdraw, screen, clickArea), null];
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
 * the layout of the text before it left. What the game draws over what is not worked out here:
 * the display list of a screen does both.
 * A sprite and a model preview are laid out as the picture the client draws from their texture slot,
 * and leave the buffer alone. One that holds no slot is laid out as what the client draws in its place:
 * its text, in its own font. The game has neither a sheet nor widths for font 4 and font 5. It reads both
 * in the memory after those of its own fonts, where every width is 0 until a window has broken in the game.
 * Such a text is laid out as that leaves it: its glyphs are 0 wide and none is placed, its lines break
 * as glyphs with no width break them, its box is as high as those lines, each of its buttons stands where the pen is,
 * and its prints go through the font buffer like any other, as text of a sheet of its own.
 * Once a window has broken, what the game reads there cannot be told, and neither can what it then draws.
 * See docs/rendering.md for the rules, part by part, and "Which kind it is" in docs/rendering/properties.md.
 *
 * @param textdraw - The TextDraw to lay out
 * @param data - The widths of the glyphs, as a fonts.dat gives them
 * @param screen - The screen to lay it out on
 * @param keyNames - The name of the key to show for each action a key token can name
 * @param buffer - The game's font buffer, as the TextDraw finds it
 * @param hasSlot - Whether the client holds a texture slot for it, which only a sprite or a model preview can lack
 * @returns The layout of the TextDraw, or null if its text is 800 bytes or more, which the client creates nothing for
 */
export function layoutTextDraw(textdraw: ITextDraw, data: IFontData, screen: IScreen, keyNames: TKeyNames = DEFAULT_KEY_NAMES, buffer: IFontBuffer = EMPTY_FONT_BUFFER, hasSlot: boolean = true): TNullable<TLayout> {
  return layoutWhole(textdraw, data, screen, keyNames, buffer, hasSlot)[0];
}
