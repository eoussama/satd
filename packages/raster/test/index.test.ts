import type { ITextDraw, TTextDrawInit } from "@satd/model";

import type {
  ICardState,
  IFoundColor,
  IFrameState,
  IPainting,
  IPicture,
  IPixelSpan,
  IReadCommand,
  ISheet,
  ISkip,
  ISpritePicture,
  ISurface,
  ITextures,
  TRasterErrorCode,
  TSkipReason,
  TTextureAddress,
} from "../src/index.ts";

import { invariant, isDefined, isObject } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { buildDisplayList, ECommandKind } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import * as raster from "../src/index.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * Freeze a value and everything it holds, so that changing any of it throws.
 * The bytes of a typed array cannot be frozen, and are left as they are.
 *
 * @param value - The value to freeze
 * @returns The same value, frozen
 */
function freeze<T>(value: T): T {
  if (ArrayBuffer.isView(value) || value instanceof Map) {
    return value;
  }

  if (isObject(value) || Array.isArray(value)) {
    Object.values(value).forEach(freeze);
  }

  return Object.freeze(value);
}

/**
 * @description
 * A screen of TextDraws as a script makes them: a box with no text, a line of text over it, a sprite and a model preview
 */
const TEXTDRAWS = [
  createTextDraw({ id: "panel", name: "gPanel", text: "_", position: { x: 20, y: 20 }, letterSize: { x: 0.5, y: 4 }, textSize: { x: 300, y: 0 }, useBox: true, boxColor: 0x000000FF }),
  createTextDraw({ id: "title", name: "gTitle", text: "Hello", position: { x: 30, y: 24 }, color: 0xFF0000FF, shadow: 0 }),
  createTextDraw({ id: "icon", name: "gIcon", text: "hud:radar_impound", font: EFont.SPRITE, position: { x: 320, y: 20 }, textSize: { x: 16, y: 16 }, color: 0xFFFFFFFF }),
  createTextDraw({ id: "car", name: "gCar", font: EFont.PREVIEW, position: { x: 400, y: 20 }, textSize: { x: 32, y: 32 }, color: 0xFFFFFFFF }),
];

describe("the raster", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(raster).sort()).toEqual([
      "BYTES_PER_PIXEL",
      "CHANNEL_MAX",
      "DEFAULT_FRAME_STATE",
      "EMPTY_TEXTURES",
      "ERasterErrorCode",
      "ESkipReason",
      "ETextureAddress",
      "LEAST_COVER",
      "MAX_SURFACE_SIZE",
      "PICTURED_BUTTONS",
      "PICTURE_SHIFT",
      "PIXEL_CENTER",
      "RasterError",
      "TEXEL_CENTER",
      "addressTexel",
      "blendChannel",
      "checkSurface",
      "compositeSurface",
      "createSurface",
      "filterTexels",
      "findColorAt",
      "getNearestTexel",
      "getPixelSpan",
      "getTexelPosition",
      "paintDisplayList",
      "readCommand",
      "roundChannel",
      "tintChannel",
      "toPlainPixels",
      "toSpriteKey",
      "walkCommands",
    ]);
  });

  it("should export its types", () => {
    expectType<ICardState>();
    expectType<IFoundColor>();
    expectType<IFrameState>();
    expectType<IPainting>();
    expectType<IPicture>();
    expectType<IPixelSpan>();
    expectType<IReadCommand>();
    expectType<ISheet>();
    expectType<ISkip>();
    expectType<ISpritePicture>();
    expectType<ISurface>();
    expectType<ITextures>();
    expectType<TRasterErrorCode>();
    expectType<TSkipReason>();
    expectType<TTextureAddress>();
  });

  it("should paint the display list the layout builds for a screen, with the textures its commands name", () => {
    const list = buildDisplayList(TEXTDRAWS, APPROXIMATE_FONT_DATA, { width: 640, height: 448 });
    const sheet: ISheet = { width: 4, height: 4, alpha: new Uint8Array(16).fill(255), pixels: null };
    const [sprite] = list.commands.filter(command => command.kind === ECommandKind.SPRITE);
    const [, surface] = raster.createSurface(640, 448);

    invariant(isDefined(sprite) && isDefined(surface), "the screen has a sprite and a surface");

    const textures: ITextures = {
      sheets: new Map([[EFontSheet.FONT1, sheet]]),
      sprites: new Map([[raster.toSpriteKey(sprite.name), { width: 1, height: 1, pixels: Uint8Array.from([0, 255, 0, 255]), hasAlpha: true }]]),
      previews: new Map([["car", { width: 1, height: 1, pixels: Uint8Array.from([0, 0, 255, 255]) }]]),
      buttons: new Map(),
    };
    const [error, painting] = raster.paintDisplayList(surface, list, textures);
    const read = (x: number, y: number): Array<number> => [...painting?.surface.pixels.subarray((y * 640 + x) * 4, (y * 640 + x) * 4 + 4) ?? []];

    expect(error).toBeNull();
    expect(painting?.skipped).toEqual([]);

    // The box, the first glyph of the text over it, the sprite and the preview, each well inside its rectangle.
    expect(read(200, 40)).toEqual([0, 0, 0, 255]);
    expect(read(34, 28)).toEqual([255, 0, 0, 255]);
    expect(read(328, 28)).toEqual([0, 255, 0, 255]);
    expect(read(416, 36)).toEqual([0, 0, 255, 255]);
    expect(read(600, 400)).toEqual([0, 0, 0, 0]);
  });

  it("should blend a plain sprite or paint it solid as a model preview without a texture slot leaves the blending, in the list the layout builds", () => {
    const probe = (index: number): ITextDraw => createTextDraw({ id: `probe${index}`, name: `probe${index}`, font: EFont.SPRITE, text: "hud:plain", position: { x: 10 + index * 50, y: 10 }, textSize: { x: 40, y: 40 }, color: 0xFFFFFF80 });
    const boxed = (id: string): ITextDraw => createTextDraw({ id, name: id, text: "_", useBox: true, position: { x: 600, y: 400 }, textSize: { x: 620, y: 0 } });
    const unslotted = (id: string, init: Partial<TTextDrawInit>): ITextDraw => createTextDraw({ id, name: id, font: EFont.PREVIEW, position: { x: 600, y: 300 }, textSize: { x: 620, y: 0 }, shadow: 0, ...init });

    // Seven sprites and 193 more of no size take the 200 texture slots, so the client prints the text of every model preview.
    const fillers = Array.from({ length: 193 }, (_, index) => createTextDraw({ id: `filler${index}`, name: `filler${index}`, font: EFont.SPRITE, text: "hud:plain", textSize: { x: 0, y: 0 } }));
    const list = buildDisplayList([
      probe(0),
      boxed("box1"),
      probe(1),
      unslotted("late1", { text: "AB" }),
      probe(2),
      boxed("box2"),
      probe(3),
      unslotted("late2", { text: "CD", useBox: true }),
      probe(4),
      unslotted("late3", { text: "EF", useBox: true }),
      probe(5),
      unslotted("late4", { text: "GH ", useBox: true }),
      probe(6),
      ...fillers,
    ], APPROXIMATE_FONT_DATA, { width: 640, height: 448 });
    const [, surface] = raster.createSurface(640, 448, 0x0000FFFF);

    invariant(isDefined(surface), "the surface is created");

    const textures: ITextures = { ...raster.EMPTY_TEXTURES, sprites: new Map([["hud:plain", { width: 1, height: 1, pixels: Uint8Array.from([255, 0, 0, 255]), hasAlpha: false }]]) };
    const [, painting] = raster.paintDisplayList(surface, list, textures);
    const read = (index: number): Array<number> => [...painting?.surface.pixels.subarray((30 * 640 + 30 + index * 50) * 4, (30 * 640 + 30 + index * 50) * 4 + 4) ?? []];
    const blended = [128, 0, 127, 255];
    const solid = [255, 0, 0, 255];

    expect(list.textdraws.filter(textdraw => textdraw.slotless).map(textdraw => textdraw.id)).toEqual(["late1", "late2", "late3", "late4"]);
    expect(painting?.skipped).toEqual([]);

    // Blended on a frame that shows the HUD, and solid after a box.
    expect([read(0), read(1)]).toEqual([blended, solid]);

    // The text of the first model preview empties the buffer of the text of the box, and the blending is back on.
    expect(read(2)).toEqual(blended);

    // The second box switches it off, and its own text then empties the buffer of the text of that model preview.
    expect(read(3)).toEqual(blended);

    // The box of the second model preview switches it off, and its text empties the buffer of the text of the box before it.
    expect(read(4)).toEqual(blended);

    // The box of the third switches it off, and its text joins that of the second in the buffer, which is not emptied.
    expect(read(5)).toEqual(solid);

    // The game prints no line of a text that ends in a space: the fourth draws its box and leaves the buffer alone.
    expect(read(6)).toEqual(solid);
  });

  it("should report what it has no texture for, and paint the rest", () => {
    const list = buildDisplayList(TEXTDRAWS, APPROXIMATE_FONT_DATA, { width: 640, height: 448 });
    const [, surface] = raster.createSurface(640, 448);

    invariant(isDefined(surface), "the surface is created");

    const [, painting] = raster.paintDisplayList(surface, list, raster.EMPTY_TEXTURES);

    // The sprite and the preview are painted in their turn, and the text when the game empties its font buffer.
    expect(painting?.skipped.map(skip => list.commands.at(skip.index)?.kind)).toEqual([
      ECommandKind.SPRITE,
      ECommandKind.PREVIEW,
      ...Array.from<number>({ length: 5 }).fill(ECommandKind.GLYPH),
    ]);
    expect(painting?.skipped.every(skip => skip.reason === raster.ESkipReason.MISSING_TEXTURE)).toBe(true);
    expect([...painting?.surface.pixels.subarray((40 * 640 + 200) * 4, (40 * 640 + 200) * 4 + 4) ?? []]).toEqual([0, 0, 0, 255]);
  });

  it("should enlarge what it painted for a picture, and give its pixels with plain colors", () => {
    const list = buildDisplayList(TEXTDRAWS, APPROXIMATE_FONT_DATA, { width: 64, height: 45 });
    const [, surface] = raster.createSurface(64, 45);
    const [, larger] = raster.createSurface(192, 135, 0x3A506BFF);

    invariant(isDefined(surface) && isDefined(larger), "the surfaces are created");

    const [, painting] = raster.paintDisplayList(surface, list, raster.EMPTY_TEXTURES);

    invariant(isDefined(painting), "the list is painted");

    const [error, picture] = raster.compositeSurface(larger, painting.surface, 3);

    invariant(isDefined(picture), `the surface is laid over the larger one: ${error?.message}`);

    // At this size the box covers columns 0 to 33 and rows 0 to 9. Its pixel of column 10 and row 4 becomes
    // a square of 3 by 3 from column 30 and row 12, and the color of the larger surface is left around it.
    expect([...picture.pixels.subarray((12 * 192 + 30) * 4, (12 * 192 + 30) * 4 + 4)]).toEqual([0, 0, 0, 255]);
    expect([...picture.pixels.subarray((120 * 192 + 180) * 4, (120 * 192 + 180) * 4 + 4)]).toEqual([0x3A, 0x50, 0x6B, 255]);
    expect(raster.toPlainPixels(picture)).toEqual([null, picture.pixels]);
  });

  it("should change nothing of what it is given", () => {
    const list = freeze(buildDisplayList(TEXTDRAWS, APPROXIMATE_FONT_DATA, { width: 64, height: 45 }));
    const textures = freeze<ITextures>({
      sheets: new Map([[EFontSheet.FONT1, freeze({ width: 4, height: 4, alpha: new Uint8Array(16).fill(255), pixels: null })]]),
      sprites: new Map(),
      previews: new Map(),
      buttons: new Map(),
    });
    const [, created] = raster.createSurface(64, 45, 0x3A506BFF);

    invariant(isDefined(created), "the surface is created");

    const surface = freeze(created);
    const before = [...surface.pixels];
    const [, painting] = raster.paintDisplayList(surface, list, textures, freeze({ ...raster.DEFAULT_FRAME_STATE }));

    invariant(isDefined(painting), "the list is painted");

    expect(raster.compositeSurface(surface, freeze(painting.surface), 1)[0]).toBeNull();
    expect(raster.toPlainPixels(surface)[0]).toBeNull();
    expect([...surface.pixels]).toEqual(before);
    expect([...painting.surface.pixels]).not.toEqual(before);
  });
});
