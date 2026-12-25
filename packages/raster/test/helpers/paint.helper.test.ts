import type { IGlyphQuad, TFontSheet } from "@satd/fonts";
import type { IButtonCommand, IFlush, IGlyphCommand, IPreviewCommand, IRectangle, IRectangleCommand, ISpriteCommand, TButton, TCommand, TFlushCause } from "@satd/layout";
import type { TColor, TTextDrawInit } from "@satd/model";

import type { IFrameState } from "../../src/types/frame-state.type.ts";
import type { IPainting } from "../../src/types/painting.type.ts";
import type { ISurface } from "../../src/types/surface.type.ts";
import type { IPicture, ISheet, ISpritePicture, ITextures } from "../../src/types/texture.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA, EFontSheet, getGlyphQuad } from "@satd/fonts";
import { buildDisplayList, EButton, ECommandKind, EFlushCause, ESpriteSource } from "@satd/layout";
import { createTextDraw, DEFAULT_TEXTDRAW, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { DEFAULT_FRAME_STATE } from "../../src/consts/frame-state.const.ts";
import { EMPTY_TEXTURES } from "../../src/consts/texture.const.ts";
import { ERasterErrorCode } from "../../src/enums/raster-error-code.enum.ts";
import { ESkipReason } from "../../src/enums/skip-reason.enum.ts";
import { ETextureAddress } from "../../src/enums/texture-address.enum.ts";
import { paintDisplayList } from "../../src/helpers/paint.helper.ts";
import { createSurface } from "../../src/helpers/surface.helper.ts";
import { toSpriteKey } from "../../src/helpers/texture.helper.ts";



/**
 * @description
 * Opaque white, the color that leaves a texture as it is
 */
const WHITE: TColor = 0xFFFFFFFF;

/**
 * @description
 * A part of a texture that is all of it, with no shift: from one edge to the other, across and down
 */
const WHOLE: IGlyphQuad = { left: 0, right: 1, top: 0, bottomLeft: 1, bottomRight: 1 };

/**
 * @description
 * A frame on which the game does not blend by the alpha of a color when the TextDraws start
 */
const UNBLENDED: IFrameState = { ...DEFAULT_FRAME_STATE, blending: false };

/**
 * @description
 * A frame on which a texture is read around to its other side past its edge
 */
const WRAPPED: IFrameState = { ...DEFAULT_FRAME_STATE, address: ETextureAddress.WRAP };

/**
 * @description
 * Make a surface of one color
 *
 * @param width - How many pixels wide it is
 * @param height - How many pixels tall it is
 * @param color - The color of every pixel, which is nothing at all if not given
 * @returns The surface
 */
function surfaceOf(width: number, height: number, color?: TColor): ISurface {
  const [error, surface] = createSurface(width, height, color);

  invariant(isDefined(surface), `the surface is created: ${error?.message}`);

  return surface;
}

/**
 * @description
 * Make a rectangle from its four edges
 *
 * @param left - Where its left edge is
 * @param top - Where its top edge is
 * @param right - Where its right edge is
 * @param bottom - Where its bottom edge is
 * @returns The rectangle
 */
function rectangleOf(left: number, top: number, right: number, bottom: number): IRectangle {
  return { left, top, right, bottom };
}

/**
 * @description
 * Make the command that paints a box
 *
 * @param rectangle - The rectangle of the box
 * @param color - Its color
 * @returns The command
 */
function boxOf(rectangle: IRectangle, color: TColor): IRectangleCommand {
  return { kind: ECommandKind.RECTANGLE, textdrawId: "box", rectangle, color };
}

/**
 * @description
 * Make the command that paints a glyph
 *
 * @param rectangle - The rectangle of the glyph
 * @param texture - The part of the sheet it is cut from, which is the whole sheet if not given
 * @param color - The color of the text, which is opaque white if not given
 * @param sheet - The sheet, which is font1 if not given
 * @returns The command
 */
function glyphOf(rectangle: IRectangle, texture: IGlyphQuad = WHOLE, color: TColor = WHITE, sheet: TFontSheet = EFontSheet.FONT1): IGlyphCommand {
  return { kind: ECommandKind.GLYPH, textdrawId: "text", rectangle, sheet, texture, color };
}

/**
 * @description
 * Make the command that paints a sprite of the library test
 *
 * @param rectangle - The rectangle of the sprite
 * @param color - The color it is tinted with, which is opaque white if not given
 * @param texture - The name of its texture, which is picture if not given
 * @returns The command
 */
function spriteOf(rectangle: IRectangle, color: TColor = WHITE, texture: string = "picture"): ISpriteCommand {
  return { kind: ECommandKind.SPRITE, textdrawId: "sprite", rectangle, name: { library: "test", texture, dictionary: "test", source: ESpriteSource.FILE }, color };
}

/**
 * @description
 * Make the command that paints a model preview
 *
 * @param rectangle - The rectangle of the preview
 * @param color - The color it is tinted with, which is opaque white if not given
 * @param textdrawId - The id of its TextDraw, which is preview if not given
 * @returns The command
 */
function previewOf(rectangle: IRectangle, color: TColor = WHITE, textdrawId: string = "preview"): IPreviewCommand {
  return { kind: ECommandKind.PREVIEW, textdrawId, rectangle, preview: DEFAULT_TEXTDRAW.preview, backgroundColor: 0x00000000, color };
}

/**
 * @description
 * Make the command that paints a button
 *
 * @param rectangle - The rectangle of the button
 * @param button - The button
 * @param color - Its color, which is opaque white if not given
 * @returns The command
 */
function buttonOf(rectangle: IRectangle, button: TButton, color: TColor = WHITE): IButtonCommand {
  return { kind: ECommandKind.BUTTON, textdrawId: "text", rectangle, button, color };
}

/**
 * @description
 * Make a font sheet that is white throughout from the alpha of its texels
 *
 * @param width - How many texels wide it is
 * @param height - How many texels tall it is
 * @param alpha - The alpha of its texels, row by row
 * @returns The sheet
 */
function sheetOf(width: number, height: number, alpha: ReadonlyArray<number>): ISheet {
  return { width, height, alpha: Uint8Array.from(alpha), pixels: null };
}

/**
 * @description
 * Make a picture from its texels
 *
 * @param width - How many texels wide it is
 * @param height - How many texels tall it is
 * @param pixels - Its texels row by row, 4 numbers each
 * @returns The picture
 */
function pictureOf(width: number, height: number, pixels: ReadonlyArray<number>): IPicture {
  return { width, height, pixels: Uint8Array.from(pixels) };
}

/**
 * @description
 * Hand in textures: font1 as the sheet, and the sprite test:picture, the preview of the TextDraw preview
 * and the up button as the picture
 *
 * @param sheet - The font sheet, if there is one
 * @param picture - The picture, if there is one
 * @param hasAlpha - Whether the game flags the texture of the sprite as having alpha
 * @returns The textures
 */
function texturesOf(sheet?: ISheet, picture?: IPicture, hasAlpha: boolean = false): ITextures {
  return {
    sheets: new Map(isDefined(sheet) ? [[EFontSheet.FONT1, sheet]] : []),
    sprites: new Map(isDefined(picture) ? [["test:picture", { ...picture, hasAlpha }]] : []),
    previews: new Map(isDefined(picture) ? [["preview", picture]] : []),
    buttons: new Map(isDefined(picture) ? [[EButton.UP, picture]] : []),
  };
}

/**
 * @description
 * Paint commands on a surface, which has to work
 *
 * @param surface - The surface to paint on
 * @param commands - The commands, in order
 * @param textures - The textures they name, which are none if not given
 * @param state - What the game's own drawing leaves set, which is a frame that shows the HUD if not given
 * @param flushes - The places in the list at which the game empties its font buffer
 * @returns What the paint gives
 */
function paint(surface: ISurface, commands: ReadonlyArray<TCommand>, textures: ITextures = EMPTY_TEXTURES, state?: IFrameState, flushes: ReadonlyArray<number> = []): IPainting {
  const list = { commands, flushes: flushes.map((start): IFlush => ({ cause: EFlushCause.FULL, start, end: start })), textdraws: [] };
  const [error, painting] = paintDisplayList(surface, list, textures, state);

  invariant(isDefined(painting), `the list is painted: ${error?.message}`);

  return painting;
}

/**
 * @description
 * Paint commands on a surface, the last of which the game paints in one go when it empties its font buffer
 *
 * @param surface - The surface to paint on
 * @param commands - The commands, in order
 * @param textures - The textures they name
 * @param flushes - Each time the game empties its font buffer: what makes it, and the place in the list of the first command it then paints
 * @param state - What the game's own drawing leaves set, which is a frame that shows the HUD if not given
 * @returns What the paint gives
 */
function paintEmptied(surface: ISurface, commands: ReadonlyArray<TCommand>, textures: ITextures, flushes: ReadonlyArray<readonly [TFlushCause, number]>, state?: IFrameState): IPainting {
  const starts = [...flushes.map(([, start]) => start), commands.length];
  const list = { commands, flushes: flushes.map(([cause, start], index): IFlush => ({ cause, start, end: starts.at(index + 1) ?? start })), textdraws: [] };
  const [error, painting] = paintDisplayList(surface, list, textures, state);

  invariant(isDefined(painting), `the list is painted: ${error?.message}`);

  return painting;
}

/**
 * @description
 * Read a pixel of a surface
 *
 * @param surface - The surface
 * @param x - The column of the pixel
 * @param y - The row of the pixel
 * @returns Its red, green, blue and alpha
 */
function pixelAt(surface: ISurface, x: number, y: number): Array<number> {
  const offset = (y * surface.width + x) * 4;

  return [...surface.pixels.subarray(offset, offset + 4)];
}

/**
 * @description
 * Read one channel of every pixel of a surface
 *
 * @param surface - The surface
 * @param channel - The channel: 0 for red, 1 for green, 2 for blue and 3 for alpha
 * @returns The channel of its pixels, row by row
 */
function channelOf(surface: ISurface, channel: number): Array<Array<number>> {
  return Array.from({ length: surface.height }, (_, y) => Array.from({ length: surface.width }, (__, x) => pixelAt(surface, x, y).at(channel) ?? 0));
}

/**
 * @description
 * Draw which pixels of a surface hold anything
 *
 * @param surface - The surface
 * @returns A line for each row, with a hash where a pixel hides anything of what lies behind it and a dot where it does not
 */
function maskOf(surface: ISurface): Array<string> {
  return channelOf(surface, 3).map(row => row.map(alpha => (alpha > 0 ? "#" : ".")).join(""));
}

/**
 * @description
 * Lay a TextDraw that shows a box, a sprite or a preview out on a screen, paint it, and find the pixels it covers.
 * Its picture, if it has one, is a single white texel, and the text of a box draws nothing.
 *
 * @param init - What the TextDraw sets
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @returns The first and the last column it covers, then the first and the last row
 */
function coverOf(init: Partial<TTextDrawInit>, width: number, height: number): ReadonlyArray<number> {
  const white = pictureOf(1, 1, [255, 255, 255, 255]);
  const list = buildDisplayList([createTextDraw({ id: "shown", name: "shown", ...init })], APPROXIMATE_FONT_DATA, { width, height });
  const names = list.commands.filter(command => command.kind === ECommandKind.SPRITE).map(command => toSpriteKey(command.name));
  const textures: ITextures = { ...EMPTY_TEXTURES, sprites: new Map(names.map(name => [name, { ...white, hasAlpha: false }])), previews: new Map([["shown", white]]) };
  const [error, painting] = paintDisplayList(surfaceOf(width, height), list, textures);

  invariant(isDefined(painting), `the list is painted: ${error?.message}`);

  // The alphas of the screen, one for each pixel. It has two million of them at 1920 by 1080.
  const alphas = painting.surface.pixels.filter((_, index) => index % 4 === 3);
  const first = alphas.findIndex(alpha => alpha !== 0);
  const last = alphas.findLastIndex(alpha => alpha !== 0);
  const top = Math.floor(first / width);

  return [first % width, alphas.subarray(top * width, (top + 1) * width).findLastIndex(alpha => alpha !== 0), top, Math.floor(last / width)];
}

describe("paintDisplayList", () => {
  describe("for an empty list", () => {
    it("should give the surface back as it was, and skip nothing", () => {
      const surface = surfaceOf(3, 2, 0x3A506BFF);
      const painting = paint(surface, []);

      expect(painting.surface).toEqual(surface);
      expect(painting.skipped).toEqual([]);
    });

    it("should give a new surface, not the one it was given", () => {
      const surface = surfaceOf(3, 2);
      const painting = paint(surface, []);

      expect(painting.surface).not.toBe(surface);
      expect(painting.surface.pixels).not.toBe(surface.pixels);
    });
  });

  describe("for a surface that is not one", () => {
    it("should refuse a surface whose pixels do not match its size", () => {
      const [error, painting] = paintDisplayList({ width: 2, height: 2, pixels: new Uint8Array(12) }, { commands: [], flushes: [], textdraws: [] }, EMPTY_TEXTURES);

      expect(error?.code).toBe(ERasterErrorCode.INVALID_PIXELS);
      expect(painting).toBeNull();
    });

    it("should refuse a surface whose size is not one a surface can have", () => {
      const [error] = paintDisplayList({ width: 0, height: 2, pixels: new Uint8Array(0) }, { commands: [], flushes: [], textdraws: [] }, EMPTY_TEXTURES);

      expect(error?.code).toBe(ERasterErrorCode.INVALID_SIZE);
    });
  });

  describe("for where the edges of a rectangle fall", () => {
    it("should paint the pixels whose centers lie inside a rectangle with whole edges: the first column and row, not the last", () => {
      const painting = paint(surfaceOf(5, 4), [boxOf(rectangleOf(1, 1, 3, 2), 0x112233FF)]);

      expect(maskOf(painting.surface)).toEqual([
        ".....",
        ".##..",
        ".....",
        ".....",
      ]);
      expect(pixelAt(painting.surface, 1, 1)).toEqual([0x11, 0x22, 0x33, 255]);
    });

    it("should paint the pixels whose centers lie inside a rectangle with fractional edges", () => {
      const painting = paint(surfaceOf(6, 5), [boxOf(rectangleOf(0.5, 1.5, 3.5, 3.5), WHITE)]);

      expect(maskOf(painting.surface)).toEqual([
        "......",
        "......",
        ".###..",
        ".###..",
        "......",
      ]);
    });

    it("should take in a pixel whose center lies exactly on the left or the top edge", () => {
      expect(maskOf(paint(surfaceOf(4, 3), [boxOf(rectangleOf(1, 1, 2.5, 1.5), WHITE)]).surface)).toEqual(["....", ".##.", "...."]);
      expect(maskOf(paint(surfaceOf(4, 3), [boxOf(rectangleOf(1.01, 1.01, 2.5, 2.5), WHITE)]).surface)).toEqual(["....", "....", "..#."]);
    });

    it("should leave out a pixel whose center lies exactly on the right or the bottom edge", () => {
      expect(maskOf(paint(surfaceOf(4, 3), [boxOf(rectangleOf(0.5, 0.5, 3, 2), WHITE)]).surface)).toEqual(["....", ".##.", "...."]);
      expect(maskOf(paint(surfaceOf(4, 3), [boxOf(rectangleOf(0.5, 0.5, 3.01, 2.01), WHITE)]).surface)).toEqual(["....", ".###", ".###"]);
    });

    it("should paint columns 301 to 330 for the sprite the reference draws from 300.3 to 330.3", () => {
      const painting = paint(surfaceOf(340, 1), [boxOf(rectangleOf(300.3, 0, 330.3, 1), WHITE)]);
      const alphas = channelOf(painting.surface, 3).at(0) ?? [];

      expect(alphas.indexOf(255)).toBe(301);
      expect(alphas.lastIndexOf(255)).toBe(330);
      expect(alphas.filter(alpha => alpha === 255)).toHaveLength(30);
    });

    it("should paint the same pixels for a rectangle that is turned around", () => {
      const upright = paint(surfaceOf(6, 5), [boxOf(rectangleOf(0.5, 1.5, 3.5, 3.5), WHITE)]);

      expect(paint(surfaceOf(6, 5), [boxOf(rectangleOf(3.5, 1.5, 0.5, 3.5), WHITE)]).surface).toEqual(upright.surface);
      expect(paint(surfaceOf(6, 5), [boxOf(rectangleOf(0.5, 3.5, 3.5, 1.5), WHITE)]).surface).toEqual(upright.surface);
      expect(paint(surfaceOf(6, 5), [boxOf(rectangleOf(3.5, 3.5, 0.5, 1.5), WHITE)]).surface).toEqual(upright.surface);
    });

    it("should paint nothing for a rectangle with no width or no height, or too thin to hold a center", () => {
      const empty = surfaceOf(5, 5);

      for (const rectangle of [rectangleOf(2, 1, 2, 4), rectangleOf(1, 2, 4, 2), rectangleOf(1.2, 1, 1.8, 4), rectangleOf(1, 1.2, 4, 1.8)]) {
        expect(paint(empty, [boxOf(rectangle, WHITE)]).surface).toEqual(empty);
      }
    });

    it("should cut a rectangle off at the edges of the surface", () => {
      expect(maskOf(paint(surfaceOf(4, 3), [boxOf(rectangleOf(-2.5, -1, 1.5, 1.2), WHITE)]).surface)).toEqual(["##..", "##..", "...."]);
      expect(maskOf(paint(surfaceOf(4, 3), [boxOf(rectangleOf(2.5, 1.5, 100, 100), WHITE)]).surface)).toEqual(["....", "....", "...#"]);
      expect(maskOf(paint(surfaceOf(4, 3), [boxOf(rectangleOf(-50, -50, 50, 50), WHITE)]).surface)).toEqual(["####", "####", "####"]);
    });

    it("should paint nothing for a rectangle that lies off the surface", () => {
      const empty = surfaceOf(4, 3);

      for (const rectangle of [rectangleOf(-10, -10, -1, -1), rectangleOf(4, 0, 9, 3), rectangleOf(0, 3, 4, 9), rectangleOf(-5, 0, 0, 3), rectangleOf(0, -5, 4, 0)]) {
        expect(paint(empty, [boxOf(rectangle, WHITE)]).surface).toEqual(empty);
      }
    });

    it("should paint nothing for a rectangle with an edge that is not a finite number", () => {
      const empty = surfaceOf(4, 3);

      for (const edge of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
        expect(paint(empty, [boxOf(rectangleOf(edge, 0, 3, 3), WHITE)]).surface).toEqual(empty);
        expect(paint(empty, [boxOf(rectangleOf(0, 0, 3, edge), WHITE)]).surface).toEqual(empty);
      }
    });

    it("should paint no pixel twice and leave none out where two rectangles share a fractional edge", () => {
      const painting = paint(surfaceOf(5, 1), [boxOf(rectangleOf(0, 0, 2.5, 1), 0xFFFFFF80), boxOf(rectangleOf(2.5, 0, 5, 1), 0xFFFFFF80)]);

      expect(channelOf(painting.surface, 3)).toEqual([[128, 128, 128, 128, 128]]);
    });
  });

  // "The pictures" in docs/rendering/pictures.md names each picture. With the centers of pixels at halves,
  // each of these would start or end a row or a column earlier.
  describe("for the pixels that pictures of the running game show covered", () => {
    it("should cover the box, the sprite and the preview of a picture 1600 pixels wide as the game does", () => {
      const box = { text: "_", position: { x: 340, y: 265 }, letterSize: { x: 0.3, y: 1.5 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 200 }, useBox: true };
      const sprite = { text: "LD_SPAC:white", font: EFont.SPRITE, position: { x: 80, y: 285 }, textSize: { x: 35, y: 40 } };
      const preview = { font: EFont.PREVIEW, position: { x: 150, y: 160 }, textSize: { x: 65, y: 80 } };

      expect(coverOf(box, 1600, 900)).toEqual([596, 1103, 529, 563]);
      expect(coverOf(sprite, 1600, 900)).toEqual([200, 287, 573, 652]);
      expect(coverOf(preview, 1600, 900)).toEqual([375, 537, 322, 482]);
    });

    it("should cover the bars of a picture 1920 pixels wide as the game does", () => {
      const bar = { text: "LD_SPAC:white", font: EFont.SPRITE };

      expect(coverOf({ ...bar, position: { x: 280, y: 115 }, textSize: { x: 80, y: 9 } }, 1920, 1080)).toEqual([840, 1079, 278, 298]);
      expect(coverOf({ ...bar, position: { x: 280, y: 140.5 }, textSize: { x: 80, y: 9 } }, 1920, 1080)).toEqual([840, 1079, 339, 360]);
      expect(coverOf({ ...bar, position: { x: 226, y: 216.5 }, textSize: { x: 9.5, y: 80 } }, 1920, 1080)).toEqual([678, 706, 522, 714]);
      expect(coverOf({ ...bar, position: { x: 399, y: 216.5 }, textSize: { x: 9.5, y: 80 } }, 1920, 1080)).toEqual([1197, 1225, 522, 714]);
    });

    it("should cover the box and the sprite of a picture 1280 pixels wide as the game does", () => {
      const box = { text: "_", position: { x: 100, y: 150 }, letterSize: { x: 0.4, y: 1.6 }, textSize: { x: 300, y: 20 }, useBox: true };
      const sprite = { text: "LD_SPAC:white", font: EFont.SPRITE, position: { x: 500, y: 20 }, textSize: { x: 100, y: 60 } };

      expect(coverOf(box, 1280, 720)).toEqual([196, 603, 238, 268]);
      expect(coverOf(sprite, 1280, 720)).toEqual([1000, 1199, 33, 128]);
    });
  });

  describe("for the color of a box", () => {
    it("should replace what lies behind a box with an alpha of 255", () => {
      const painting = paint(surfaceOf(1, 1, 0x00FF00FF), [boxOf(rectangleOf(0, 0, 1, 1), 0x112233FF)]);

      expect(pixelAt(painting.surface, 0, 0)).toEqual([0x11, 0x22, 0x33, 255]);
    });

    it("should blend a box with any other alpha over what lies behind it", () => {
      const painting = paint(surfaceOf(1, 1, 0x0000FFFF), [boxOf(rectangleOf(0, 0, 1, 1), 0xFF000080)]);

      // Red: 255 * 128 / 255 = 128. Blue: 255 * 127 / 255 = 127.
      expect(pixelAt(painting.surface, 0, 0)).toEqual([128, 0, 127, 255]);
    });

    it("should keep how much a half see-through box hides when there is nothing behind it", () => {
      const painting = paint(surfaceOf(1, 1), [boxOf(rectangleOf(0, 0, 1, 1), 0xFF000080)]);

      expect(pixelAt(painting.surface, 0, 0)).toEqual([128, 0, 0, 128]);
    });

    it("should add up how much two half see-through boxes hide", () => {
      const painting = paint(surfaceOf(1, 1), [boxOf(rectangleOf(0, 0, 1, 1), 0xFF000080), boxOf(rectangleOf(0, 0, 1, 1), 0x0000FF80)]);

      // Red: 128 * 127 / 255 = 63.7. Blue: 255 * 128 / 255 = 128. Alpha: (255 * 128 + 128 * 127) / 255 = 191.7.
      expect(pixelAt(painting.surface, 0, 0)).toEqual([64, 0, 128, 192]);
    });

    it("should change nothing for a box with no alpha", () => {
      const surface = surfaceOf(2, 2, 0x12345678);

      expect(paint(surface, [boxOf(rectangleOf(0, 0, 2, 2), 0xFFFFFF00)]).surface).toEqual(surface);
    });

    it("should round a blend to the nearest whole number just under and just over a half", () => {
      // 127 / 255 = 0.498 and 128 / 255 = 0.502, by an alpha of 1
      expect(pixelAt(paint(surfaceOf(1, 1), [boxOf(rectangleOf(0, 0, 1, 1), 0x7F000001)]).surface, 0, 0)).toEqual([0, 0, 0, 1]);
      expect(pixelAt(paint(surfaceOf(1, 1), [boxOf(rectangleOf(0, 0, 1, 1), 0x80000001)]).surface, 0, 0)).toEqual([1, 0, 0, 1]);

      // (100 * 254 + 228) / 255 = 100.502 and (100 * 254 + 227) / 255 = 100.498, by an alpha of 254
      expect(pixelAt(paint(surfaceOf(1, 1, 0xE4E3E2FF), [boxOf(rectangleOf(0, 0, 1, 1), 0x646464FE)]).surface, 0, 0)).toEqual([101, 100, 100, 255]);
    });

    it("should paint commands in the order of the list, each over the ones before it", () => {
      const red = boxOf(rectangleOf(0, 0, 2, 1), 0xFF0000FF);
      const blue = boxOf(rectangleOf(1, 0, 3, 1), 0x0000FF80);

      expect(channelOf(paint(surfaceOf(3, 1), [red, blue]).surface, 0)).toEqual([[255, 127, 0]]);
      expect(channelOf(paint(surfaceOf(3, 1), [red, blue]).surface, 2)).toEqual([[0, 128, 128]]);
      expect(channelOf(paint(surfaceOf(3, 1), [blue, red]).surface, 0)).toEqual([[255, 255, 0]]);
      expect(channelOf(paint(surfaceOf(3, 1), [blue, red]).surface, 2)).toEqual([[0, 0, 128]]);
    });
  });

  describe("for how a texture is read", () => {
    /**
     * @description
     * A sheet of 2 by 2 texels with four different alphas
     */
    const FOUR = sheetOf(2, 2, [0, 100, 200, 40]);

    it("should weigh the four nearest texels of a texture that is magnified, and hold the read at its edge", () => {
      const painting = paint(surfaceOf(4, 4), [glyphOf(rectangleOf(0, 0, 4, 4))], texturesOf(FOUR));

      // A pixel reads the sheet at half its own column and row less a half, counted from the center of the first texel:
      // at -0.5, 0, 0.5 and 1. So the first two read the first texel, the third lies halfway, and the last reads the second.
      expect(channelOf(painting.surface, 3)).toEqual([
        [0, 0, 50, 100],
        [0, 0, 50, 100],
        [100, 100, 85, 70],
        [200, 200, 120, 40],
      ]);
    });

    it("should give a white sheet the color of the text, by the alpha that was read", () => {
      const painting = paint(surfaceOf(4, 4), [glyphOf(rectangleOf(0, 0, 4, 4))], texturesOf(FOUR));

      expect(channelOf(painting.surface, 0)).toEqual(channelOf(painting.surface, 3));
      expect(pixelAt(painting.surface, 2, 2)).toEqual([85, 85, 85, 85]);
    });

    it("should read around to the other side of a texture when the frame leaves that set", () => {
      const painting = paint(surfaceOf(4, 4), [glyphOf(rectangleOf(0, 0, 4, 4))], texturesOf(FOUR), WRAPPED);

      // The first column and the first row now lie halfway between the last texel and the first.
      expect(channelOf(painting.surface, 3)).toEqual([
        [85, 100, 85, 70],
        [50, 0, 50, 100],
        [85, 100, 85, 70],
        [120, 200, 120, 40],
      ]);
    });

    it("should read a texture of 2 by 2 that is squeezed into one pixel where the center of that pixel falls", () => {
      const sheet = sheetOf(2, 2, [10, 100, 200, 40]);

      // At a whole position the center of the pixel lies on the corner of the rectangle: only the first texel is read.
      expect(pixelAt(paint(surfaceOf(3, 3), [glyphOf(rectangleOf(1, 1, 2, 2))], texturesOf(sheet)).surface, 1, 1)).toEqual([10, 10, 10, 10]);

      // Half a pixel up and to the left, the center lies in the middle of the rectangle: the mean of the four, 87.5.
      expect(pixelAt(paint(surfaceOf(3, 3), [glyphOf(rectangleOf(0.5, 0.5, 1.5, 1.5))], texturesOf(sheet)).surface, 1, 1)).toEqual([88, 88, 88, 88]);
    });

    it("should skip texels of a texture that is squeezed, since no smaller copy of it is read", () => {
      const sheet = sheetOf(4, 4, [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160]);
      const painting = paint(surfaceOf(2, 2), [glyphOf(rectangleOf(0, 0, 2, 2))], texturesOf(sheet));

      // The second pixel reads halfway between the second and the third texel. The fourth is never read.
      expect(channelOf(painting.surface, 3)).toEqual([
        [10, 25],
        [70, 85],
      ]);
    });

    it("should read a texture where the center of a pixel falls in a rectangle at a fractional position", () => {
      const sheet = sheetOf(2, 1, [100, 200]);

      // Centers at 1 and 2 lie a quarter and three quarters of the way across the rectangle: at the two texels.
      expect(channelOf(paint(surfaceOf(3, 1), [glyphOf(rectangleOf(0.5, 0, 2.5, 1))], texturesOf(sheet)).surface, 3)).toEqual([[0, 100, 200]]);

      // A quarter of a pixel to the left, each center reads a quarter of a texel further: 125, and past the last texel.
      expect(channelOf(paint(surfaceOf(3, 1), [glyphOf(rectangleOf(0.25, 0, 2.25, 1))], texturesOf(sheet)).surface, 3)).toEqual([[0, 125, 200]]);
    });

    it("should read a texture by the whole rectangle when the surface cuts a part of it off", () => {
      const painting = paint(surfaceOf(2, 1), [glyphOf(rectangleOf(-2, 0, 2, 1))], texturesOf(sheetOf(2, 1, [100, 200])));

      // The two pixels in view lie a half and three quarters of the way across.
      expect(channelOf(painting.surface, 3)).toEqual([[150, 200]]);
    });

    it("should leave out the columns and the rows that read no texel with any alpha, and paint the rest the same", () => {
      const alpha = [0, 0, 0, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      const white = sheetOf(4, 4, alpha);
      const colored: ISheet = { ...white, pixels: Uint8Array.from(alpha.flatMap(value => [255, 255, 255, value])) };
      const expected = [
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 64, 128, 64, 0, 0, 0],
        [0, 0, 128, 255, 128, 0, 0, 0],
        [0, 0, 64, 128, 64, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
      ];

      // The one texel with alpha has its center at the fourth pixel. A pixel beside it reads half of it, a corner a quarter.
      expect(channelOf(paint(surfaceOf(8, 8), [glyphOf(rectangleOf(0, 0, 8, 8))], texturesOf(white)).surface, 3)).toEqual(expected);
      expect(channelOf(paint(surfaceOf(8, 8), [glyphOf(rectangleOf(0, 0, 8, 8))], texturesOf(colored)).surface, 3)).toEqual(expected);
      expect(channelOf(paint(surfaceOf(8, 8), [glyphOf(rectangleOf(0, 0, 8, 8))], texturesOf(white), WRAPPED).surface, 3)).toEqual(expected);
    });

    it("should paint nothing from a part of a texture that has no alpha anywhere", () => {
      const surface = surfaceOf(4, 4, 0x3A506BFF);

      expect(paint(surface, [glyphOf(rectangleOf(0, 0, 4, 4))], texturesOf(sheetOf(2, 2, [0, 0, 0, 0]))).surface).toEqual(surface);
    });

    it("should paint nothing where a rectangle reads only the part of a texture that has no alpha", () => {
      const sheet = sheetOf(4, 1, [0, 0, 0, 255]);

      // The surface shows the left half of the rectangle, which reads the first two texels.
      expect(channelOf(paint(surfaceOf(2, 1), [glyphOf(rectangleOf(0, 0, 4, 1))], texturesOf(sheet)).surface, 3)).toEqual([[0, 0]]);

      // Shown whole, its last pixel reads halfway between the third texel and the last.
      expect(channelOf(paint(surfaceOf(4, 1), [glyphOf(rectangleOf(0, 0, 4, 1))], texturesOf(sheet)).surface, 3)).toEqual([[0, 0, 0, 128]]);
    });

    it("should not leave out the last texel a part can be read from, which only its last pixels read a little of", () => {
      const sheet = sheetOf(4, 1, [0, 0, 0, 255]);
      const most: IGlyphQuad = { left: 0, right: 0.75, top: 0, bottomLeft: 1, bottomRight: 1 };
      const painting = paint(surfaceOf(8, 1), [glyphOf(rectangleOf(0, 0, 8, 1), most)], texturesOf(sheet));

      // The part ends between the third texel and the last. The last pixel reads an eighth of the way to the last: 31.9.
      expect(channelOf(painting.surface, 3)).toEqual([[0, 0, 0, 0, 0, 0, 0, 32]]);
    });

    it("should look through each part of a texture on its own, however much of its edges it shares with another", () => {
      const last = sheetOf(4, 4, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255]);
      const first = sheetOf(4, 4, [255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
      const textures: ITextures = { ...EMPTY_TEXTURES, sheets: new Map([[EFontSheet.FONT1, last], [EFontSheet.FONT2, first]]) };
      const rectangle = rectangleOf(0, 0, 8, 8);
      const parts: ReadonlyArray<readonly [IGlyphQuad, TFontSheet, number]> = [
        [{ ...WHOLE, right: 0.5 }, EFontSheet.FONT1, 7],
        [{ ...WHOLE, bottomLeft: 0.5, bottomRight: 0.5 }, EFontSheet.FONT1, 7],
        [{ ...WHOLE, left: 0.5 }, EFontSheet.FONT2, 1],
        [{ ...WHOLE, top: 0.5 }, EFontSheet.FONT2, 1],
      ];

      // Each part holds no texel with alpha and differs from the whole sheet by one edge. Painted before the whole sheet,
      // it does not keep the sheet's one opaque texel from being found, which a pixel in the corner reads whole.
      for (const [part, sheet, corner] of parts) {
        const painting = paint(surfaceOf(8, 8), [glyphOf(rectangle, part, WHITE, sheet), glyphOf(rectangle, WHOLE, WHITE, sheet)], textures);

        expect(pixelAt(painting.surface, corner, corner)).toEqual([255, 255, 255, 255]);
        expect(channelOf(paint(surfaceOf(8, 8), [glyphOf(rectangle, part, WHITE, sheet)], textures).surface, 3).flat().every(alpha => alpha === 0)).toBe(true);
      }
    });

    it("should read a part that is longer than the texture itself", () => {
      const sheet = sheetOf(2, 1, [0, 200]);
      const twice: IGlyphQuad = { left: 0, right: 2, top: 0, bottomLeft: 1, bottomRight: 1 };

      // Centers read at -0.5, 0.5, 1.5 and 2.5 texels: held at the edge, everything past the second texel is that texel.
      expect(channelOf(paint(surfaceOf(4, 1), [glyphOf(rectangleOf(0, 0, 4, 1), twice)], texturesOf(sheet)).surface, 3)).toEqual([[0, 100, 200, 200]]);

      // Read around, the part shows the texture twice.
      expect(channelOf(paint(surfaceOf(4, 1), [glyphOf(rectangleOf(0, 0, 4, 1), twice)], texturesOf(sheet), WRAPPED).surface, 3)).toEqual([[100, 100, 100, 100]]);
    });

    it("should read a part that is a billion times longer than the texture without going through it that many times", () => {
      const sheet = sheetOf(2, 1, [0, 200]);
      const endless: IGlyphQuad = { left: 0, right: 1e9, top: 0, bottomLeft: 1, bottomRight: 1 };

      // Held at the edge, every pixel but the first reads far past the last texel.
      expect(channelOf(paint(surfaceOf(4, 1), [glyphOf(rectangleOf(0, 0, 4, 1), endless)], texturesOf(sheet)).surface, 3)).toEqual([[0, 200, 200, 200]]);
    });
  });

  describe("for a glyph", () => {
    /**
     * @description
     * A sheet of one texel that is fully opaque
     */
    const SOLID = sheetOf(1, 1, [255]);

    it("should tint a glyph with the color of the text, and blend it by the alpha of the text", () => {
      const glyph = glyphOf(rectangleOf(0, 0, 1, 1), WHOLE, 0x80FF4080);

      // Over nothing: 128 * 128 / 255 = 64.25, 255 * 128 / 255 = 128, and 64 * 128 / 255 = 32.1
      expect(pixelAt(paint(surfaceOf(1, 1), [glyph], texturesOf(SOLID)).surface, 0, 0)).toEqual([64, 128, 32, 128]);

      // Over opaque white: (128 * 128 + 255 * 127) / 255 = 191.25, 255, and (64 * 128 + 255 * 127) / 255 = 159.1
      expect(pixelAt(paint(surfaceOf(1, 1, WHITE), [glyph], texturesOf(SOLID)).surface, 0, 0)).toEqual([191, 255, 159, 255]);
    });

    it("should multiply the alpha of the texel by the alpha of the text", () => {
      const glyph = glyphOf(rectangleOf(0, 0, 1, 1), WHOLE, 0xFFFFFF80);

      // 128 * 128 / 255 = 64.25
      expect(pixelAt(paint(surfaceOf(1, 1), [glyph], texturesOf(sheetOf(1, 1, [128]))).surface, 0, 0)).toEqual([64, 64, 64, 64]);
    });

    it("should draw the inside of a glyph at 221 of 255 from a sheet that never reaches full alpha", () => {
      const painting = paint(surfaceOf(1, 1, 0x000000FF), [glyphOf(rectangleOf(0, 0, 1, 1))], texturesOf(sheetOf(1, 1, [221])));

      expect(pixelAt(painting.surface, 0, 0)).toEqual([221, 221, 221, 255]);
    });

    it("should round a faint glyph to the nearest whole number just under and just over a half", () => {
      const glyph = glyphOf(rectangleOf(0, 0, 1, 1), WHOLE, 0xFFFFFF01);

      // 127 / 255 = 0.498 and 128 / 255 = 0.502
      expect(pixelAt(paint(surfaceOf(1, 1), [glyph], texturesOf(sheetOf(1, 1, [127]))).surface, 0, 0)).toEqual([0, 0, 0, 0]);
      expect(pixelAt(paint(surfaceOf(1, 1), [glyph], texturesOf(sheetOf(1, 1, [128]))).surface, 0, 0)).toEqual([1, 1, 1, 1]);
    });

    it("should go up when a blend lands exactly halfway between two whole numbers", () => {
      // Halfway between a texel of 0 and one of 255, the alpha is 127.5.
      const painting = paint(surfaceOf(4, 1), [glyphOf(rectangleOf(0, 0, 4, 1))], texturesOf(sheetOf(2, 1, [0, 255])));

      expect(pixelAt(painting.surface, 2, 0)).toEqual([128, 128, 128, 128]);
    });

    it("should always blend a glyph, also after a box and on a frame that starts without blending", () => {
      const box = boxOf(rectangleOf(1, 0, 2, 1), 0x000000FF);
      const glyph = glyphOf(rectangleOf(0, 0, 1, 1), WHOLE, 0xFFFFFF80);

      expect(pixelAt(paint(surfaceOf(2, 1, 0x000000FF), [box, glyph], texturesOf(SOLID), UNBLENDED).surface, 0, 0)).toEqual([128, 128, 128, 255]);
    });

    it("should take the color of a sheet that is not white times the color of the text, and its alpha from its pixels", () => {
      const sheet: ISheet = { width: 1, height: 1, alpha: Uint8Array.from([255]), pixels: Uint8Array.from([200, 100, 50, 128]) };
      const painting = paint(surfaceOf(1, 1), [glyphOf(rectangleOf(0, 0, 1, 1), WHOLE, 0x80FF40FF)], texturesOf(sheet));

      // The texel times the text is 100.4, 100 and 12.5, each blended by an alpha of 128: 50.4, 50.2 and 6.3.
      expect(pixelAt(painting.surface, 0, 0)).toEqual([50, 50, 6, 128]);
    });

    it("should read the two triangles of a short glyph differently, whose bottom edge slants", () => {
      // Four rows of texels with alphas 0, 80, 160 and 240. The part starts at the center of the first row,
      // and ends at the center of the last row on the left and of the second row on the right.
      const sheet = sheetOf(1, 4, [0, 80, 160, 240]);
      const slanted: IGlyphQuad = { left: 0, right: 1, top: 0.125, bottomLeft: 0.875, bottomRight: 0.375 };
      const painting = paint(surfaceOf(4, 4), [glyphOf(rectangleOf(0, 0, 4, 4), slanted)], texturesOf(sheet));

      // On and above the line from the top left corner to the bottom right one, a row reads the same all along:
      // 20 more for each row. Below it, it reads 60 more for each row and 40 less for each column.
      expect(channelOf(painting.surface, 3)).toEqual([
        [0, 0, 0, 0],
        [60, 20, 20, 20],
        [120, 80, 40, 40],
        [180, 140, 100, 60],
      ]);
    });

    it("should keep the two triangles of a short glyph tied to its corners when the rectangle is turned around", () => {
      const sheet = sheetOf(1, 4, [0, 80, 160, 240]);
      const slanted: IGlyphQuad = { left: 0, right: 1, top: 0.125, bottomLeft: 0.875, bottomRight: 0.375 };
      const painting = paint(surfaceOf(5, 5), [glyphOf(rectangleOf(4, 0, 0, 4), slanted)], texturesOf(sheet));

      // The rectangle covers the same pixels, whose centers now lie 1, 0.75, 0.5 and 0.25 of the way across.
      expect(channelOf(painting.surface, 3)).toEqual([
        [0, 0, 0, 0, 0],
        [20, 20, 20, 20, 0],
        [40, 40, 40, 80, 0],
        [60, 60, 100, 140, 0],
        [0, 0, 0, 0, 0],
      ]);
    });

    it("should paint a short glyph of a stock sheet lower at its right corner than at its left one", () => {
      // A sheet as tall as a stock one, whose last 32 rows grow more opaque by 8 for each row down.
      const sheet = sheetOf(1, 512, Array.from({ length: 512 }, (_, row) => Math.max(row - 480, 0) * 8));
      const painting = paint(surfaceOf(64, 64), [glyphOf(rectangleOf(0, 0, 64, 64), getGlyphQuad(192))], texturesOf(sheet));
      const alphas = channelOf(painting.surface, 3);

      // The top edge is level, 1.0752 texels into the row: every pixel of the first row reads 0.5752 of the way to 8.
      expect(alphas.at(0)).toEqual(Array.from<number>({ length: 64 }).fill(5));

      // The last row of pixels reads row 510.83 of the sheet at its left end, and past the last row at its right end.
      expect(alphas.at(-1)?.at(0)).toBe(247);
      expect(alphas.at(-1)?.at(-1)).toBe(248);
    });

    it("should read a sheet of any size by the same fractions", () => {
      const small = sheetOf(2, 2, [50, 50, 50, 50]);
      const large = sheetOf(64, 64, Array.from<number>({ length: 4096 }).fill(50));
      const glyph = glyphOf(rectangleOf(0.3, 0.6, 5.2, 4.9), getGlyphQuad(33));

      expect(paint(surfaceOf(6, 6), [glyph], texturesOf(small)).surface).toEqual(paint(surfaceOf(6, 6), [glyph], texturesOf(large)).surface);
    });

    it("should take a glyph from the sheet its command names", () => {
      const textures: ITextures = { ...EMPTY_TEXTURES, sheets: new Map([[EFontSheet.FONT1, sheetOf(1, 1, [100])], [EFontSheet.FONT2, sheetOf(1, 1, [200])]]) };
      const commands = [glyphOf(rectangleOf(0, 0, 1, 1), WHOLE, WHITE, EFontSheet.FONT1), glyphOf(rectangleOf(1, 0, 2, 1), WHOLE, WHITE, EFontSheet.FONT2)];

      expect(channelOf(paint(surfaceOf(2, 1), commands, textures).surface, 3)).toEqual([[100, 200]]);
    });
  });

  describe("for a sprite", () => {
    /**
     * @description
     * A picture of 4 by 1 texels whose red goes 0, 200, 0, 200, with full alpha
     */
    const STRIPES = pictureOf(4, 1, [0, 0, 0, 255, 200, 0, 0, 255, 0, 0, 0, 255, 200, 0, 0, 255]);

    /**
     * @description
     * A picture of 2 by 1 texels: an opaque red one and an opaque green one
     */
    const PAIR = pictureOf(2, 1, [255, 0, 0, 255, 0, 255, 0, 255]);

    it("should read the whole picture shifted by 1/1024 of its size", () => {
      const painting = paint(surfaceOf(4, 1), [spriteOf(rectangleOf(0, 0, 4, 1))], texturesOf(undefined, STRIPES));

      // At its own size a picture of 4 texels is read 4/1024 of a texel off the middle between two texels:
      // 200 * 0.50390625 = 100.8, and 200 * 0.49609375 = 99.2. With no shift all three would be 100.
      expect(channelOf(painting.surface, 0)).toEqual([[0, 101, 99, 101]]);
    });

    it("should read past the right edge of a picture around to its left when the frame leaves that set", () => {
      const painting = paint(surfaceOf(4, 1), [spriteOf(rectangleOf(0, 0, 4, 1))], texturesOf(undefined, STRIPES), WRAPPED);

      // The first pixel now lies between the last texel and the first: 200 * 0.49609375 = 99.2.
      expect(channelOf(painting.surface, 0)).toEqual([[99, 101, 99, 101]]);
    });

    it("should multiply every texel by the color of the sprite, alpha included", () => {
      const picture = pictureOf(1, 1, [200, 100, 50, 255]);
      const painting = paint(surfaceOf(1, 1), [spriteOf(rectangleOf(0, 0, 1, 1), 0x80FF4080)], texturesOf(undefined, picture, true));

      // The texel times the color is 100.4, 100 and 12.5 at an alpha of 128, which blends them to 50.4, 50.2 and 6.3.
      expect(pixelAt(painting.surface, 0, 0)).toEqual([50, 50, 6, 128]);
    });

    it("should multiply the alpha of a texel by the alpha of the color", () => {
      const picture = pictureOf(1, 1, [255, 255, 255, 128]);
      const painting = paint(surfaceOf(1, 1), [spriteOf(rectangleOf(0, 0, 1, 1), 0xFFFFFF80)], texturesOf(undefined, picture, true));

      expect(pixelAt(painting.surface, 0, 0)).toEqual([64, 64, 64, 64]);
    });

    it("should draw a sprite slightly dim in the default text color", () => {
      const picture = pictureOf(1, 1, [255, 255, 255, 255]);
      const painting = paint(surfaceOf(1, 1), [spriteOf(rectangleOf(0, 0, 1, 1), DEFAULT_TEXTDRAW.color)], texturesOf(undefined, picture));

      expect(pixelAt(painting.surface, 0, 0)).toEqual([0xE1, 0xE1, 0xE1, 255]);
    });

    it("should stretch a picture over its rectangle, between its texels", () => {
      const painting = paint(surfaceOf(4, 1), [spriteOf(rectangleOf(0, 0, 4, 1))], texturesOf(undefined, PAIR));

      // Twice its size, the pixels read at -0.498, 0.002, 0.502 and 1.002 texels.
      expect(channelOf(painting.surface, 0)).toEqual([[255, 255, 127, 0]]);
      expect(channelOf(painting.surface, 1)).toEqual([[0, 0, 128, 255]]);
    });

    it("should show a picture mirrored in a rectangle whose right edge lies left of its left one", () => {
      const painting = paint(surfaceOf(4, 1), [spriteOf(rectangleOf(4, 0, 0, 1))], texturesOf(undefined, PAIR));

      // The same four pixels now lie 1, 0.75, 0.5 and 0.25 of the way across: they read at 1.502, 1.002, 0.502 and 0.002.
      expect(channelOf(painting.surface, 0)).toEqual([[0, 0, 127, 255]]);
      expect(channelOf(painting.surface, 1)).toEqual([[255, 255, 128, 0]]);
    });

    it("should show a picture upside down in a rectangle whose bottom edge lies above its top one", () => {
      const picture = pictureOf(1, 2, [255, 0, 0, 255, 0, 255, 0, 255]);
      const painting = paint(surfaceOf(1, 4), [spriteOf(rectangleOf(0, 4, 1, 0))], texturesOf(undefined, picture));

      expect(channelOf(painting.surface, 0)).toEqual([[0], [0], [127], [255]]);
      expect(channelOf(painting.surface, 1)).toEqual([[255], [255], [128], [0]]);
    });

    it("should find the texture of a sprite under its library, a colon and its texture", () => {
      const textures: ITextures = {
        ...EMPTY_TEXTURES,
        sprites: new Map<string, ISpritePicture>([
          ["test:red", { ...pictureOf(1, 1, [255, 0, 0, 255]), hasAlpha: false }],
          ["test:green", { ...pictureOf(1, 1, [0, 255, 0, 255]), hasAlpha: false }],
        ]),
      };
      const commands = [spriteOf(rectangleOf(0, 0, 1, 1), WHITE, "red"), spriteOf(rectangleOf(1, 0, 2, 1), WHITE, "green")];

      expect(channelOf(paint(surfaceOf(2, 1), commands, textures).surface, 0)).toEqual([[255, 0]]);
      expect(channelOf(paint(surfaceOf(2, 1), commands, textures).surface, 1)).toEqual([[0, 255]]);
    });

    it("should cover everything to the right of and below its position with the default text size", () => {
      const picture = pictureOf(1, 1, [9, 9, 9, 255]);
      const painting = paint(surfaceOf(3, 3), [spriteOf(rectangleOf(1, 1, 3841, 3087))], texturesOf(undefined, picture));

      expect(maskOf(painting.surface)).toEqual(["...", ".##", ".##"]);
    });
  });

  describe("for when the alpha of a sprite counts", () => {
    /**
     * @description
     * A picture of one white texel, like the plain white texture scripts make flat rectangles from
     */
    const PLAIN = pictureOf(1, 1, [255, 255, 255, 255]);

    /**
     * @description
     * A half see-through red sprite over the first pixel
     */
    const SPRITE = spriteOf(rectangleOf(0, 0, 1, 1), 0xFF000080);

    /**
     * @description
     * A box over the second pixel, which does not touch the sprite
     */
    const BOX = boxOf(rectangleOf(1, 0, 2, 1), 0x00000080);

    /**
     * @description
     * A glyph over the second pixel, which does not touch the sprite
     */
    const GLYPH = glyphOf(rectangleOf(1, 0, 2, 1));

    /**
     * @description
     * Paint commands over opaque blue with the plain texture, and read the first pixel
     *
     * @param commands - The commands, in order
     * @param hasAlpha - Whether the game flags the texture as having alpha
     * @param state - What the game's own drawing leaves set
     * @param flushes - The places in the list at which the game empties its font buffer
     * @returns The red, green, blue and alpha of the first pixel
     */
    function first(commands: ReadonlyArray<TCommand>, hasAlpha: boolean = false, state?: IFrameState, flushes: ReadonlyArray<number> = []): Array<number> {
      return pixelAt(paint(surfaceOf(2, 1, 0x0000FFFF), commands, texturesOf(sheetOf(1, 1, [255]), PLAIN, hasAlpha), state, flushes).surface, 0, 0);
    }

    /**
     * @description
     * The first pixel when the sprite is blended over the blue behind it
     */
    const BLENDED = [128, 0, 127, 255];

    /**
     * @description
     * The first pixel when the sprite is painted solid: its texel times its color, with no regard for the alpha
     */
    const SOLID = [255, 0, 0, 255];

    it("should blend a sprite whose texture is not flagged on a frame that shows the HUD", () => {
      expect(first([SPRITE])).toEqual(BLENDED);
    });

    it("should paint such a sprite solid after a box, whatever the alpha of the box", () => {
      expect(first([BOX, SPRITE])).toEqual(SOLID);
      expect(first([boxOf(rectangleOf(1, 0, 2, 1), 0x000000FF), SPRITE])).toEqual(SOLID);
      expect(first([boxOf(rectangleOf(1, 0, 2, 1), 0x00000000), SPRITE])).toEqual(SOLID);
    });

    it("should paint every sprite after a box solid until text reaches the screen", () => {
      const second = spriteOf(rectangleOf(0, 0, 1, 1), 0x00FF0080);

      expect(first([BOX, SPRITE, second])).toEqual([0, 255, 0, 255]);
    });

    it("should blend such a sprite again once the font buffer was emptied of text after the box", () => {
      expect(first([BOX, GLYPH, SPRITE], false, DEFAULT_FRAME_STATE, [1])).toEqual(BLENDED);
    });

    it("should blend such a sprite again when the text the buffer was emptied of drew nothing", () => {
      expect(first([BOX, SPRITE], false, DEFAULT_FRAME_STATE, [1])).toEqual(BLENDED);
    });

    it("should paint such a sprite solid when the buffer was emptied before the box, not after it", () => {
      expect(first([BOX, SPRITE], false, DEFAULT_FRAME_STATE, [0])).toEqual(SOLID);
      expect(first([GLYPH, BOX, SPRITE], false, DEFAULT_FRAME_STATE, [0])).toEqual(SOLID);
    });

    it("should not be changed by the buffer being emptied after everything is painted", () => {
      expect(first([BOX, SPRITE], false, DEFAULT_FRAME_STATE, [2])).toEqual(SOLID);
    });

    it("should always blend a sprite whose texture is flagged as having alpha", () => {
      expect(first([SPRITE], true)).toEqual(BLENDED);
      expect(first([BOX, SPRITE], true)).toEqual(BLENDED);
      expect(first([SPRITE], true, UNBLENDED)).toEqual(BLENDED);
    });

    it("should paint a sprite whose texture is not flagged solid on a frame that starts without blending", () => {
      expect(first([SPRITE], false, UNBLENDED)).toEqual(SOLID);
      expect(first([SPRITE], false, UNBLENDED, [0])).toEqual(BLENDED);
    });

    it("should hide everything behind a solid sprite, also where its texels have no alpha", () => {
      const picture = pictureOf(1, 1, [10, 20, 30, 0]);
      const painting = paint(surfaceOf(1, 1), [boxOf(rectangleOf(5, 5, 6, 6), WHITE), spriteOf(rectangleOf(0, 0, 1, 1))], texturesOf(undefined, picture));

      expect(pixelAt(painting.surface, 0, 0)).toEqual([10, 20, 30, 255]);
    });
  });

  describe("for a model preview", () => {
    it("should paint the render that is handed in for the TextDraw of the preview", () => {
      const textures: ITextures = {
        ...EMPTY_TEXTURES,
        previews: new Map([["car", pictureOf(1, 1, [255, 0, 0, 255])], ["skin", pictureOf(1, 1, [0, 255, 0, 255])]]),
      };
      const commands = [previewOf(rectangleOf(0, 0, 1, 1), WHITE, "car"), previewOf(rectangleOf(1, 0, 2, 1), WHITE, "skin")];

      expect(channelOf(paint(surfaceOf(2, 1), commands, textures).surface, 0)).toEqual([[255, 0]]);
      expect(channelOf(paint(surfaceOf(2, 1), commands, textures).surface, 1)).toEqual([[0, 255]]);
    });

    it("should tint the render by the text color, alpha included", () => {
      const picture = pictureOf(1, 1, [100, 200, 50, 128]);
      const painting = paint(surfaceOf(1, 1), [previewOf(rectangleOf(0, 0, 1, 1), 0xFFFFFF80)], texturesOf(undefined, picture));

      // The alpha is 128 * 128 / 255 = 64.25, which blends 100, 200 and 50 to 25.2, 50.4 and 12.6.
      expect(pixelAt(painting.surface, 0, 0)).toEqual([25, 50, 13, 64]);
    });

    it("should always blend the render, which the client keeps in a texture with alpha", () => {
      const picture = pictureOf(1, 1, [100, 200, 50, 128]);
      const commands = [boxOf(rectangleOf(1, 0, 2, 1), 0x000000FF), previewOf(rectangleOf(0, 0, 1, 1))];
      const painting = paint(surfaceOf(2, 1, 0x000000FF), commands, texturesOf(undefined, picture), UNBLENDED);

      // 100 * 128 / 255 = 50.2, 200 * 128 / 255 = 100.4, and 50 * 128 / 255 = 25.1
      expect(pixelAt(painting.surface, 0, 0)).toEqual([50, 100, 25, 255]);
    });

    it("should leave only the model of a render that was cleared to a color with no alpha", () => {
      const picture = pictureOf(2, 1, [0, 0, 0, 0, 10, 20, 30, 255]);
      const painting = paint(surfaceOf(4, 1, 0x3A506BFF), [previewOf(rectangleOf(0, 0, 4, 1))], texturesOf(undefined, picture));

      expect(pixelAt(painting.surface, 0, 0)).toEqual([0x3A, 0x50, 0x6B, 255]);
      expect(pixelAt(painting.surface, 3, 0)).toEqual([10, 20, 30, 255]);
    });

    it("should read a render of 256 by 256 a quarter of a texel off", () => {
      // Each texel is as red as its column is far across, so a pixel at its own size reads the mean of two columns less a quarter step.
      const picture = pictureOf(256, 256, Array.from({ length: 256 * 256 }, (_, index) => [index % 256, 0, 0, 255]).flat());
      const painting = paint(surfaceOf(256, 1), [previewOf(rectangleOf(0, 0, 256, 256))], texturesOf(undefined, picture));

      // The pixel of column 100 reads at 99.75 texels: 99.75.
      expect(pixelAt(painting.surface, 100, 0)).toEqual([100, 0, 0, 255]);
      expect(pixelAt(painting.surface, 0, 0)).toEqual([0, 0, 0, 255]);
    });
  });

  describe("for a button", () => {
    /**
     * @description
     * A picture of one red texel that is half see-through
     */
    const RED = pictureOf(1, 1, [255, 0, 0, 128]);

    it("should paint the picture of a button the game has one of, tinted by the color of the button", () => {
      const painting = paint(surfaceOf(1, 1), [buttonOf(rectangleOf(0, 0, 1, 1), EButton.UP, 0xFFFFFF80)], texturesOf(undefined, RED));

      // The alpha is 128 * 128 / 255 = 64.25.
      expect(pixelAt(painting.surface, 0, 0)).toEqual([64, 0, 0, 64]);
    });

    it("should always blend a button, which is drawn while the font buffer is emptied", () => {
      const commands = [boxOf(rectangleOf(1, 0, 2, 1), 0x000000FF), buttonOf(rectangleOf(0, 0, 1, 1), EButton.UP)];
      const painting = paint(surfaceOf(2, 1, 0x0000FFFF), commands, texturesOf(undefined, RED), UNBLENDED);

      expect(pixelAt(painting.surface, 0, 0)).toEqual([128, 0, 127, 255]);
    });

    it("should always blend a button the game has no picture of too", () => {
      const commands = [boxOf(rectangleOf(1, 0, 2, 1), 0x000000FF), buttonOf(rectangleOf(0, 0, 1, 1), EButton.CROSS, 0xFF000080)];

      expect(pixelAt(paint(surfaceOf(2, 1, 0x0000FFFF), commands, EMPTY_TEXTURES, UNBLENDED).surface, 0, 0)).toEqual([128, 0, 127, 255]);
    });

    it("should paint a button the game has no picture of as a plain rectangle in its color", () => {
      for (const button of [EButton.CROSS, EButton.CIRCLE, EButton.SQUARE, EButton.TRIANGLE, EButton.L1, EButton.L2, EButton.L3, EButton.R1, EButton.R2, EButton.R3]) {
        const painting = paint(surfaceOf(3, 3, 0x000000FF), [buttonOf(rectangleOf(0.5, 0.5, 2.5, 2.5), button, 0xFFFFFF80)]);

        expect(channelOf(painting.surface, 0)).toEqual([[0, 0, 0], [0, 128, 128], [0, 128, 128]]);
        expect(painting.skipped).toEqual([]);
      }
    });

    it("should not use a picture that is handed in for a button the game has none of", () => {
      const textures: ITextures = { ...EMPTY_TEXTURES, buttons: new Map([[EButton.CROSS, RED]]) };
      const painting = paint(surfaceOf(1, 1), [buttonOf(rectangleOf(0, 0, 1, 1), EButton.CROSS)], textures);

      expect(pixelAt(painting.surface, 0, 0)).toEqual([255, 255, 255, 255]);
    });

    it("should take each of the four pictures from under its own button", () => {
      const shades = [EButton.UP, EButton.DOWN, EButton.LEFT, EButton.RIGHT].map((button, index) => [button, pictureOf(1, 1, [50 * (index + 1), 0, 0, 255])] as const);
      const commands = shades.map(([button], index) => buttonOf(rectangleOf(index, 0, index + 1, 1), button));

      expect(channelOf(paint(surfaceOf(4, 1), commands, { ...EMPTY_TEXTURES, buttons: new Map(shades) }).surface, 0)).toEqual([[50, 100, 150, 200]]);
    });
  });

  describe("for the text that is left when the last TextDraw is drawn", () => {
    /**
     * @description
     * A sheet of 2 by 2 texels with four different alphas
     */
    const FOUR = sheetOf(2, 2, [0, 100, 200, 40]);

    /**
     * @description
     * The alphas of that sheet over 4 by 4 pixels when the read is held at its edge
     */
    const HELD = [
      [0, 0, 50, 100],
      [0, 0, 50, 100],
      [100, 100, 85, 70],
      [200, 200, 120, 40],
    ];

    /**
     * @description
     * The alphas of that sheet over 4 by 4 pixels when the read goes around to its other side
     */
    const AROUND = [
      [85, 100, 85, 70],
      [50, 0, 50, 100],
      [85, 100, 85, 70],
      [120, 200, 120, 40],
    ];

    it("should hold the read of a texture at its edge for that text, also on a frame that leaves it going around", () => {
      const painting = paintEmptied(surfaceOf(4, 4), [glyphOf(rectangleOf(0, 0, 4, 4))], texturesOf(FOUR), [[EFlushCause.END, 0]], WRAPPED);

      // The game empties that text after its screen fade, and the pass it runs right after the fade holds the read.
      expect(channelOf(painting.surface, 3)).toEqual(HELD);
    });

    it("should still read around for the text the game empties while it draws the TextDraws", () => {
      for (const cause of [EFlushCause.SHEET, EFlushCause.FULL]) {
        const painting = paintEmptied(surfaceOf(4, 4), [glyphOf(rectangleOf(0, 0, 4, 4))], texturesOf(FOUR), [[cause, 0]], WRAPPED);

        expect(channelOf(painting.surface, 3)).toEqual(AROUND);
      }
    });

    it("should read around up to that text, and hold the read from its first command on", () => {
      const commands = [glyphOf(rectangleOf(0, 0, 4, 4)), glyphOf(rectangleOf(4, 0, 8, 4))];
      const painting = paintEmptied(surfaceOf(8, 4), commands, texturesOf(FOUR), [[EFlushCause.FULL, 0], [EFlushCause.END, 1]], WRAPPED);

      expect(channelOf(painting.surface, 3)).toEqual(AROUND.map((row, index) => [...row, ...HELD.at(index) ?? []]));
    });

    it("should look a part through again for that text, which reads other texels of it than the text before did", () => {
      // A sheet of 8 by 8 with alpha in its third row and in its last one, and a part that lies below its bottom edge:
      // read around, the part shows the third row, and held at the edge it shows the last one.
      const eight = (alpha: number): Array<number> => Array.from<number>({ length: 8 }).fill(alpha);
      const sheet = sheetOf(8, 8, [0, 0, 200, 0, 0, 0, 0, 255].flatMap(eight));
      const below: IGlyphQuad = { left: 0, right: 1, top: 1.2, bottomLeft: 1.6, bottomRight: 1.6 };
      const commands = [glyphOf(rectangleOf(0, 0, 8, 8), below), glyphOf(rectangleOf(12, 0, 20, 8), below)];
      const painting = paintEmptied(surfaceOf(24, 8), commands, texturesOf(sheet), [[EFlushCause.FULL, 0], [EFlushCause.END, 1]], WRAPPED);
      const alone = paintEmptied(surfaceOf(24, 8), commands.slice(1), texturesOf(sheet), [[EFlushCause.END, 0]], WRAPPED);

      // Read around, the first glyph takes a tenth of the third row, then half of it, and so on down past it.
      expect(channelOf(painting.surface, 3)).toEqual([20, 100, 180, 140, 60, 0, 0, 0].map(alpha => [...eight(alpha), 0, 0, 0, 0, ...eight(255), 0, 0, 0, 0]));
      expect(channelOf(painting.surface, 3).map(row => row.slice(12))).toEqual(channelOf(alone.surface, 3).map(row => row.slice(12)));
    });

    it("should leave a sprite that is painted before that text read around", () => {
      const stripes = pictureOf(4, 1, [0, 0, 0, 255, 200, 0, 0, 255, 0, 0, 0, 255, 200, 0, 0, 255]);
      const commands = [spriteOf(rectangleOf(0, 0, 4, 1)), glyphOf(rectangleOf(0, 1, 4, 5))];
      const painting = paintEmptied(surfaceOf(4, 5), commands, texturesOf(FOUR, stripes), [[EFlushCause.END, 1]], WRAPPED);

      // The first pixel of the sprite lies between the last texel and the first: 200 * 0.49609375 = 99.2.
      expect(channelOf(painting.surface, 0).at(0)).toEqual([99, 101, 99, 101]);
      expect(channelOf(painting.surface, 3).slice(1)).toEqual(HELD);
    });

    it("should change nothing on a frame that holds the read already", () => {
      const glyph = glyphOf(rectangleOf(0, 0, 4, 4));

      expect(paintEmptied(surfaceOf(4, 4), [glyph], texturesOf(FOUR), [[EFlushCause.END, 0]]).surface).toEqual(paint(surfaceOf(4, 4), [glyph], texturesOf(FOUR)).surface);
    });

    /**
     * @description
     * A picture of 2 by 1 texels: an opaque red one and an opaque green one
     */
    const PAIR = pictureOf(2, 1, [255, 0, 0, 255, 0, 255, 0, 255]);

    /**
     * @description
     * The up button over the four pixels of the first row
     */
    const BUTTON = buttonOf(rectangleOf(0, 0, 4, 1), EButton.UP);

    /**
     * @description
     * A glyph over the second row, which does not touch the button
     */
    const GLYPH = glyphOf(rectangleOf(0, 1, 4, 2));

    it("should read the picture of a button from the nearest texel when it is painted before any glyph of that text", () => {
      const painting = paintEmptied(surfaceOf(4, 1), [BUTTON], texturesOf(undefined, PAIR), [[EFlushCause.END, 0]]);

      // Twice its size, the pixels read at 0.002, 0.502, 1.002 and 1.502 texels from the left edge:
      // two fall in the first texel and two in the second, and none is weighed with the other.
      expect(channelOf(painting.surface, 0)).toEqual([[255, 255, 0, 0]]);
      expect(channelOf(painting.surface, 1)).toEqual([[0, 0, 255, 255]]);
    });

    it("should read it between its texels once a glyph of that text was painted", () => {
      const painting = paintEmptied(surfaceOf(4, 2), [GLYPH, BUTTON], texturesOf(sheetOf(1, 1, [255]), PAIR), [[EFlushCause.END, 0]]);

      expect(channelOf(painting.surface, 0).at(0)).toEqual([255, 255, 127, 0]);
      expect(channelOf(painting.surface, 1).at(0)).toEqual([0, 0, 128, 255]);
    });

    it("should read it between its texels after a glyph whose sheet was not handed in, which the game draws all the same", () => {
      const painting = paintEmptied(surfaceOf(4, 2), [GLYPH, BUTTON], texturesOf(undefined, PAIR), [[EFlushCause.END, 0]]);

      expect(painting.skipped).toEqual([{ index: 0, reason: ESkipReason.MISSING_TEXTURE }]);
      expect(channelOf(painting.surface, 0).at(0)).toEqual([255, 255, 127, 0]);
    });

    it("should read every button of that text from the nearest texel up to its first glyph, and none after it", () => {
      const lower = buttonOf(rectangleOf(0, 2, 4, 3), EButton.UP);
      const painting = paintEmptied(surfaceOf(4, 3), [BUTTON, lower, GLYPH, BUTTON], texturesOf(sheetOf(1, 1, [0]), PAIR), [[EFlushCause.END, 0]]);

      // The button of the first row is painted twice, the second time between its texels and over itself.
      expect(channelOf(painting.surface, 0)).toEqual([[255, 255, 127, 0], [0, 0, 0, 0], [255, 255, 0, 0]]);
    });

    it("should read the picture of a button between its texels when the buffer is emptied while the TextDraws are drawn", () => {
      for (const cause of [EFlushCause.SHEET, EFlushCause.FULL]) {
        const painting = paintEmptied(surfaceOf(4, 1), [BUTTON], texturesOf(undefined, PAIR), [[cause, 0]]);

        expect(channelOf(painting.surface, 0)).toEqual([[255, 255, 127, 0]]);
      }
    });

    it("should read it from the nearest texel only from where that text starts in the list", () => {
      const lower = buttonOf(rectangleOf(0, 1, 4, 2), EButton.UP);
      const painting = paintEmptied(surfaceOf(4, 2), [BUTTON, lower], texturesOf(undefined, PAIR), [[EFlushCause.FULL, 0], [EFlushCause.END, 1]]);

      expect(channelOf(painting.surface, 0)).toEqual([[255, 255, 127, 0], [255, 255, 0, 0]]);
    });

    it("should paint nothing where the nearest texel has no alpha, and all of it where it has", () => {
      const picture = pictureOf(4, 1, [255, 255, 255, 0, 255, 255, 255, 0, 255, 255, 255, 0, 255, 255, 255, 255]);
      const button = buttonOf(rectangleOf(0, 0, 8, 1), EButton.UP);

      // Each texel is read by two pixels. Between its texels, the sixth pixel reads a little of the last texel
      // and the seventh half of it.
      expect(channelOf(paintEmptied(surfaceOf(8, 1), [button], texturesOf(undefined, picture), [[EFlushCause.END, 0]]).surface, 3)).toEqual([[0, 0, 0, 0, 0, 0, 255, 255]]);
      expect(channelOf(paintEmptied(surfaceOf(8, 1), [button], texturesOf(undefined, picture), [[EFlushCause.FULL, 0]]).surface, 3)).toEqual([[0, 0, 0, 0, 0, 1, 128, 255]]);
    });

    it("should tint and blend a picture that is read from the nearest texel like any other", () => {
      const picture = pictureOf(1, 1, [255, 0, 0, 128]);
      const button = buttonOf(rectangleOf(0, 0, 1, 1), EButton.UP, 0xFFFFFF80);

      // The alpha is 128 * 128 / 255 = 64.25.
      expect(pixelAt(paintEmptied(surfaceOf(1, 1), [button], texturesOf(undefined, picture), [[EFlushCause.END, 0]]).surface, 0, 0)).toEqual([64, 0, 0, 64]);
    });

    it("should leave a button the game has no picture of as it is", () => {
      const button = buttonOf(rectangleOf(0.5, 0, 2.5, 1), EButton.CROSS, 0xFFFFFF80);

      expect(channelOf(paintEmptied(surfaceOf(3, 1, 0x000000FF), [button], EMPTY_TEXTURES, [[EFlushCause.END, 0]]).surface, 0)).toEqual([[0, 128, 128]]);
    });
  });

  describe("for what it skips", () => {
    it("should skip a command whose texture was not handed in, and paint the rest", () => {
      const commands = [
        boxOf(rectangleOf(0, 0, 1, 1), 0xFF0000FF),
        glyphOf(rectangleOf(0, 0, 4, 1)),
        spriteOf(rectangleOf(0, 0, 4, 1)),
        previewOf(rectangleOf(0, 0, 4, 1)),
        buttonOf(rectangleOf(0, 0, 4, 1), EButton.LEFT),
        boxOf(rectangleOf(3, 0, 4, 1), 0x00FF00FF),
      ];
      const painting = paint(surfaceOf(4, 1), commands);

      expect(painting.skipped).toEqual([
        { index: 1, reason: ESkipReason.MISSING_TEXTURE },
        { index: 2, reason: ESkipReason.MISSING_TEXTURE },
        { index: 3, reason: ESkipReason.MISSING_TEXTURE },
        { index: 4, reason: ESkipReason.MISSING_TEXTURE },
      ]);
      expect(maskOf(painting.surface)).toEqual(["#..#"]);
    });

    it("should skip a glyph of a sheet that was not handed in, and paint one of the sheet that was", () => {
      const commands = [glyphOf(rectangleOf(0, 0, 1, 1), WHOLE, WHITE, EFontSheet.FONT2), glyphOf(rectangleOf(1, 0, 2, 1), WHOLE, WHITE, EFontSheet.FONT1)];
      const painting = paint(surfaceOf(2, 1), commands, texturesOf(sheetOf(1, 1, [255])));

      expect(painting.skipped).toEqual([{ index: 0, reason: ESkipReason.MISSING_TEXTURE }]);
      expect(maskOf(painting.surface)).toEqual([".#"]);
    });

    it("should skip a command whose texture has a side that is not a whole number from 1 up", () => {
      for (const [width, height] of [[0, 1], [1, 0], [1.5, 1], [1, 1.5], [-1, 1], [1, -1], [Number.NaN, 1], [1, Number.NaN]] as const) {
        const sheet: ISheet = { width, height, alpha: new Uint8Array(4), pixels: null };
        const picture: IPicture = { width, height, pixels: new Uint8Array(16) };
        const painting = paint(surfaceOf(1, 1), [glyphOf(rectangleOf(0, 0, 1, 1)), spriteOf(rectangleOf(0, 0, 1, 1))], texturesOf(sheet, picture));

        expect(painting.skipped).toEqual([
          { index: 0, reason: ESkipReason.UNREADABLE_TEXTURE },
          { index: 1, reason: ESkipReason.UNREADABLE_TEXTURE },
        ]);
      }
    });

    it("should skip a command whose texture holds fewer bytes than its size takes", () => {
      const sheet: ISheet = { width: 2, height: 2, alpha: new Uint8Array(3), pixels: null };
      const colored: ISheet = { width: 2, height: 2, alpha: new Uint8Array(4), pixels: new Uint8Array(15) };
      const picture: IPicture = { width: 2, height: 2, pixels: new Uint8Array(15) };

      expect(paint(surfaceOf(1, 1), [glyphOf(rectangleOf(0, 0, 1, 1))], texturesOf(sheet)).skipped).toEqual([{ index: 0, reason: ESkipReason.UNREADABLE_TEXTURE }]);
      expect(paint(surfaceOf(1, 1), [glyphOf(rectangleOf(0, 0, 1, 1))], texturesOf(colored)).skipped).toEqual([{ index: 0, reason: ESkipReason.UNREADABLE_TEXTURE }]);
      expect(paint(surfaceOf(1, 1), [previewOf(rectangleOf(0, 0, 1, 1))], texturesOf(undefined, picture)).skipped).toEqual([{ index: 0, reason: ESkipReason.UNREADABLE_TEXTURE }]);
    });

    it("should read a texture that holds more bytes than its size takes, and a view into a larger buffer", () => {
      const bytes = Uint8Array.from([9, 9, 9, 9, 200, 100, 50, 255, 7, 7, 7, 7]);
      const picture: IPicture = { width: 1, height: 1, pixels: bytes.subarray(4) };
      const painting = paint(surfaceOf(1, 1), [spriteOf(rectangleOf(0, 0, 1, 1))], texturesOf(undefined, picture));

      expect(painting.skipped).toEqual([]);
      expect(pixelAt(painting.surface, 0, 0)).toEqual([200, 100, 50, 255]);
    });

    it("should report every command that needs a texture it cannot read, each time it is needed", () => {
      const sheet: ISheet = { width: 2, height: 2, alpha: new Uint8Array(3), pixels: null };
      const commands = [glyphOf(rectangleOf(0, 0, 1, 1)), glyphOf(rectangleOf(0, 0, 1, 1)), glyphOf(rectangleOf(0, 0, 1, 1))];

      expect(paint(surfaceOf(1, 1), commands, texturesOf(sheet)).skipped.map(skip => skip.index)).toEqual([0, 1, 2]);
    });

    it("should still switch the blending off for a box and on for text when it skips what lies between", () => {
      const plain = pictureOf(1, 1, [255, 255, 255, 255]);
      const textures: ITextures = { ...EMPTY_TEXTURES, sprites: new Map([["test:picture", { ...plain, hasAlpha: false }]]) };
      const commands = [boxOf(rectangleOf(1, 0, 2, 1), WHITE), glyphOf(rectangleOf(1, 0, 2, 1)), spriteOf(rectangleOf(0, 0, 1, 1), 0xFF000080)];

      expect(pixelAt(paint(surfaceOf(2, 1), commands, textures, DEFAULT_FRAME_STATE, [1]).surface, 0, 0)).toEqual([128, 0, 0, 128]);
    });
  });

  describe("for what it is given", () => {
    it("should change neither the surface nor the textures", () => {
      const surface = surfaceOf(2, 2, 0x3A506BFF);
      const sheet = sheetOf(2, 2, [0, 100, 200, 40]);
      const picture = pictureOf(1, 1, [200, 100, 50, 128]);
      const before = [[...surface.pixels], [...sheet.alpha], [...picture.pixels]];
      const commands = [boxOf(rectangleOf(0, 0, 2, 2), 0xFF000080), glyphOf(rectangleOf(0, 0, 2, 2)), spriteOf(rectangleOf(0, 0, 2, 2)), previewOf(rectangleOf(0, 0, 2, 2))];
      const painting = paint(surface, commands, texturesOf(sheet, picture, true));

      expect([[...surface.pixels], [...sheet.alpha], [...picture.pixels]]).toEqual(before);
      expect([...painting.surface.pixels]).not.toEqual([...surface.pixels]);
    });

    it("should give the same picture each time it paints the same list", () => {
      const surface = surfaceOf(6, 6, 0x3A506BFF);
      const textures = texturesOf(sheetOf(2, 2, [0, 100, 200, 40]), pictureOf(1, 1, [200, 100, 50, 128]), true);
      const commands = [glyphOf(rectangleOf(0.3, 0.6, 5.2, 4.9)), spriteOf(rectangleOf(1.5, 1.5, 4.5, 4.5), 0xFF8040C0), glyphOf(rectangleOf(2.1, 0.2, 5.9, 3.3), WHOLE, 0x10F080E0)];

      expect(paint(surface, commands, textures)).toEqual(paint(surface, commands, textures));
    });
  });
});
