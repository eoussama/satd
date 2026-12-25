import type { IGlyphQuad } from "@satd/fonts";
import type { IDisplayList, IFlush, IRectangle, TButton, TCommand } from "@satd/layout";
import type { ITextDraw, TColor, TTextDrawInit } from "@satd/model";
import type { IFrameState, ISpritePicture, ITextures } from "@satd/raster";

import { invariant, isDefined } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { buildDisplayList, EButton, EFlushCause } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { DEFAULT_FRAME_STATE, ETextureAddress, toSpriteKey } from "@satd/raster";

import { boxOf, buttonOf, flushOf, glyphOf, listOf, previewOf, rectangleOf, spriteOf } from "./command.builder.ts";



/**
 * @description
 * A screen to paint: a display list with everything a paint of it takes
 */
export interface IScene {

  /**
   * @description
   * How many pixels wide the screen is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall the screen is
   */
  readonly height: number;

  /**
   * @description
   * The color the screen starts from, alpha included
   */
  readonly clear: TColor;

  /**
   * @description
   * What the game's own drawing leaves set when the TextDraws start
   */
  readonly state: IFrameState;

  /**
   * @description
   * The textures the commands of the list name
   */
  readonly textures: ITextures;

  /**
   * @description
   * The display list of the screen
   */
  readonly list: IDisplayList;
}

/**
 * @description
 * The alpha levels the game's own sheets use, from "The sheets have few alpha levels" in docs/rendering/sampling.md
 */
const SHEET_LEVELS = [0, 0, 0, 34, 51, 102, 136, 153, 170, 187, 221, 238, 255, 255, 255];

/**
 * @description
 * The alphas a random color takes more often than any other: none, all, and the ones around a half
 */
const TELLING_ALPHAS = [0, 1, 127, 128, 254, 255, 255, 255];

/**
 * @description
 * The buttons a random scene draws: the four the game has a picture of, and two it has none of
 */
const BUTTONS: ReadonlyArray<TButton> = [EButton.UP, EButton.DOWN, EButton.LEFT, EButton.RIGHT, EButton.CROSS, EButton.L1];

/**
 * @description
 * Make a source of numbers that look random and are the same each time, from a seed.
 * It is the generator known as mulberry32.
 *
 * @param seed - The seed, a whole number
 * @returns A function that gives the next number, from 0 up to 1 and never 1
 */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6D2B79F5) >>> 0;

    let mixed = Math.imul(state ^ (state >>> 15), state | 1);

    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 0x100000000;
  };
}

/**
 * @description
 * Pick one of the items of a list
 *
 * @param random - The source of random numbers
 * @param items - The list, which holds at least one item
 * @returns The item
 */
export function pick<T>(random: () => number, items: ReadonlyArray<T>): T {
  const item = items[Math.floor(random() * items.length)];

  invariant(isDefined(item), "the list holds an item");

  return item;
}

/**
 * @description
 * Make a color at random, whose alpha is often none, all or around a half
 *
 * @param random - The source of random numbers
 * @returns The color
 */
export function randomColor(random: () => number): TColor {
  const alpha = random() < 0.5 ? pick(random, TELLING_ALPHAS) : Math.floor(random() * 256);

  return ((Math.floor(random() * 0x1000000) << 8) | alpha) >>> 0;
}

/**
 * @description
 * Make the texels of a picture at random
 *
 * @param random - The source of random numbers
 * @param width - How many texels wide it is
 * @param height - How many texels tall it is
 * @param hasAlpha - Whether the game flags it as having alpha
 * @returns The picture
 */
export function randomPicture(random: () => number, width: number, height: number, hasAlpha: boolean): ISpritePicture {
  const pixels = new Uint8Array(width * height * 4);

  for (let offset = 0; offset < pixels.length; offset++) {
    pixels[offset] = offset % 4 === 3 && random() < 0.3 ? pick(random, TELLING_ALPHAS) : Math.floor(random() * 256);
  }

  return { width, height, pixels, hasAlpha };
}

/**
 * @description
 * Make the alpha of a font sheet at random, from the few levels the game's own sheets use
 *
 * @param random - The source of random numbers
 * @param width - How many texels wide it is
 * @param height - How many texels tall it is
 * @returns The alpha of its texels, row by row from the top left
 */
export function randomAlpha(random: () => number, width: number, height: number): Uint8Array {
  return Uint8Array.from({ length: width * height }, () => pick(random, SHEET_LEVELS));
}

/**
 * @description
 * Make a rectangle at random on a screen and a little around it, with edges between pixels.
 * Now and then it is turned around, lies on whole pixels, or is very thin.
 *
 * @param random - The source of random numbers
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param reach - The longest it gets along an axis, in pixels
 * @returns The rectangle
 */
export function randomRectangle(random: () => number, width: number, height: number, reach: number): IRectangle {
  const snap = (value: number): number => random() < 0.15 ? Math.round(value) : random() < 0.15 ? Math.round(value * 2) / 2 : value;
  const length = (): number => (random() < 0.1 ? random() * 1.5 : random() * reach) * (random() < 0.1 ? -1 : 1);
  const left = snap(random() * (width + 8) - 4);
  const top = snap(random() * (height + 8) - 4);

  return rectangleOf(left, top, snap(left + length()), snap(top + length()));
}

/**
 * @description
 * Make the part of a sheet a glyph is cut from at random: a cell of a grid of 4 by 4, a little less than all of it.
 * Now and then its bottom edge slants, as it does for the short glyphs of the last row,
 * and now and then it lies past the edge of the sheet.
 *
 * @param random - The source of random numbers
 * @returns The part, as fractions of the width and the height of the sheet
 */
export function randomPart(random: () => number): IGlyphQuad {
  const left = Math.floor(random() * 4) / 4 + (random() < 0.1 ? 0.9 : 0);
  const top = Math.floor(random() * 4) / 4 + 0.0021 + (random() < 0.1 ? 0.9 : 0);
  const bottom = top + 0.25 - 0.0042;

  return { left, right: left + 0.25 - 0.001, top, bottomLeft: random() < 0.25 ? bottom - 0.02 : bottom, bottomRight: bottom };
}

/**
 * @description
 * Make a scene at random that is the same each time for a seed: boxes, glyphs of two sheets, one white throughout
 * and one not, sprites of a dozen textures with and without alpha, model previews and buttons, in any order,
 * with the font buffer emptied here and there. A few commands name a texture that is not handed in.
 *
 * @param seed - The seed
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param count - How many commands the list holds
 * @param reach - The longest a rectangle gets along an axis, in pixels
 * @returns The scene
 */
export function randomScene(seed: number, width: number, height: number, count: number, reach: number): IScene {
  const random = createRandom(seed);
  const size = (): number => pick(random, [1, 2, 3, 4, 8, 16]);
  const spriteNames = Array.from({ length: 12 }, (_, index) => `picture${index}`);
  const sprites = spriteNames.map((name): [string, ISpritePicture] => [toSpriteKey(spriteOf(rectangleOf(0, 0, 1, 1), 0, name).name), randomPicture(random, size(), size(), random() < 0.5)]);
  const colored = randomPicture(random, 16, 16, true);
  const textures: ITextures = {
    sheets: new Map([
      [EFontSheet.FONT1, { width: 32, height: 32, alpha: randomAlpha(random, 32, 32), pixels: null }],
      [EFontSheet.FONT2, { width: 16, height: 16, alpha: colored.pixels.filter((_, offset) => offset % 4 === 3), pixels: colored.pixels }],
    ]),
    sprites: new Map(sprites),
    previews: new Map([["preview0", randomPicture(random, 16, 16, true)], ["preview1", randomPicture(random, 8, 8, true)]]),
    buttons: new Map([EButton.UP, EButton.DOWN, EButton.LEFT, EButton.CROSS].map(button => [button, randomPicture(random, size(), size(), true)])),
  };
  const commands: Array<TCommand> = [];
  const flushes: Array<IFlush> = [];

  for (let index = 0; index < count; index++) {
    const rectangle = randomRectangle(random, width, height, reach);
    const color = randomColor(random);
    const kind = random();

    if (random() < 0.08) {
      flushes.push(flushOf(pick(random, [EFlushCause.SHEET, EFlushCause.FULL, EFlushCause.FULL, EFlushCause.END]), index));
    }

    if (kind < 0.25) {
      commands.push(boxOf(rectangle, color));
    }
    else if (kind < 0.55) {
      commands.push(glyphOf(rectangle, randomPart(random), color, random() < 0.7 ? EFontSheet.FONT1 : EFontSheet.FONT2));
    }
    else if (kind < 0.8) {
      commands.push(spriteOf(rectangle, color, random() < 0.03 ? "nothing" : pick(random, spriteNames)));
    }
    else if (kind < 0.9) {
      commands.push(previewOf(rectangle, color, pick(random, ["preview0", "preview1", "nothing"])));
    }
    else {
      commands.push(buttonOf(rectangle, pick(random, BUTTONS), color));
    }
  }

  return {
    width,
    height,
    clear: pick(random, [0x00000000, 0x00000000, 0x3A506BFF, 0x10203080]),
    state: { blending: random() < 0.7, address: random() < 0.7 ? ETextureAddress.CLAMP : ETextureAddress.WRAP },
    textures,
    list: listOf(commands, flushes),
  };
}

/**
 * @description
 * Make a scene from its commands, on an empty screen of a frame that shows the HUD unless told otherwise
 *
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param list - The display list of the screen
 * @param textures - The textures the commands of the list name
 * @param state - What the game's own drawing leaves set when the TextDraws start. A frame that shows the HUD if not given.
 * @param clear - The color the screen starts from, which is nothing at all if not given
 * @returns The scene
 */
export function sceneOf(width: number, height: number, list: IDisplayList, textures: Partial<ITextures> = {}, state: IFrameState = DEFAULT_FRAME_STATE, clear: TColor = 0x00000000): IScene {
  return {
    width,
    height,
    clear,
    state,
    textures: { sheets: new Map(), sprites: new Map(), previews: new Map(), buttons: new Map(), ...textures },
    list,
  };
}

/**
 * @description
 * Which of the plain sprites of a screen of TextDraws without a texture slot are painted solid, from the first
 * to the last. The others are blended over what lies behind them.
 */
export const SLOTLESS_SOLID: ReadonlyArray<boolean> = [false, true, false, false, false, true, true, false, true, false, true];

/**
 * @description
 * Make a screen on which the client is left without a texture slot for every model preview and for one sprite,
 * and prints their texts: 200 sprites take the slots. Between them stand boxes, a text with a button,
 * and eleven plain sprites of the texture test:plain, named probe0 to probe10 and tinted half see-through,
 * each of which shows whether the game blends by the alpha of a color when it is drawn.
 * A box switches that off, the box of a TextDraw without a slot included, and each time the font buffer is emptied
 * switches it back on: for the text of a TextDraw without a slot, of that text for the text after it,
 * between the eight copies of an outlined one, and not at all for one whose text ends in a space.
 * The last of them leaves a button in the buffer for the end of the frame.
 *
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param textures - The textures its commands name: the sprite test:plain, the sheet font1 and the up and down buttons
 * @param clear - The color the screen starts from
 * @returns The scene
 */
export function slotlessScene(width: number, height: number, textures: Partial<ITextures>, clear: TColor): IScene {
  const probes = [[8, 8], [150, 8], [220, 8], [360, 8], [500, 8], [80, 60], [220, 60], [360, 60], [500, 60], [80, 112], [220, 112]] as const;
  const shared: Partial<TTextDrawInit> = { letterSize: { x: 0.5, y: 2 }, shadow: 0 };
  const probe = (index: number): ITextDraw => {
    const [x, y] = probes[index] ?? [0, 0];

    return createTextDraw({ id: `probe${index}`, name: `probe${index}`, font: EFont.SPRITE, text: "test:plain", position: { x, y }, textSize: { x: 56, y: 36 }, color: 0xFFFFFF80 });
  };
  const boxed = (id: string, x: number, y: number): ITextDraw => {
    return createTextDraw({ ...shared, id, name: id, text: "_", useBox: true, boxColor: 0x00FF0040, position: { x, y }, textSize: { x: x + 48, y: 0 } });
  };
  const unslotted = (id: string, x: number, y: number, init: Partial<TTextDrawInit>): ITextDraw => {
    return createTextDraw({ ...shared, id, name: id, font: EFont.PREVIEW, boxColor: 0xFF00FF60, position: { x, y }, textSize: { x: x + 48, y: 0 }, ...init });
  };
  const fillers = Array.from({ length: 200 - probes.length }, (_, index) => {
    return createTextDraw({ id: `filler${index}`, name: `filler${index}`, font: EFont.SPRITE, text: "test:plain", position: { x: 8 + (index % 63) * 10, y: 300 + Math.floor(index / 63) * 10 }, textSize: { x: 8, y: 8 }, color: 0xFFFFFFC0 });
  });
  const list = buildDisplayList([
    probe(0),
    boxed("box1", 80, 8),
    probe(1),
    unslotted("late1", 150, 60, { text: "AB" }),
    probe(2),
    boxed("box2", 290, 8),
    probe(3),
    unslotted("late2", 430, 8, { text: "CD", useBox: true }),
    probe(4),
    unslotted("late3", 8, 60, { text: "EF", useBox: true }),
    probe(5),
    unslotted("late4", 150, 60, { text: "GH ", useBox: true }),
    probe(6),
    createTextDraw({ ...shared, id: "text", name: "text", text: "~u~X", position: { x: 290, y: 60 } }),
    probe(7),
    boxed("box3", 430, 60),
    probe(8),
    unslotted("late5", 8, 112, { text: "IJ" }),
    unslotted("late6", 8, 112, { text: "hud:radardisc", useBox: true, outline: 1 }),
    probe(9),
    unslotted("late7", 150, 112, { text: "KL", useBox: true }),
    probe(10),
    unslotted("late8", 290, 112, { text: "~d~" }),
    ...fillers,
    createTextDraw({ ...shared, id: "late9", name: "late9", font: EFont.SPRITE, text: "~u~M", position: { x: 360, y: 112 } }),
  ], APPROXIMATE_FONT_DATA, { width, height });

  return sceneOf(width, height, list, textures, DEFAULT_FRAME_STATE, clear);
}
