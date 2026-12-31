import type { IDisplayList } from "@satd/layout";
import type { TTextDrawInit } from "@satd/model";

import type { IPainting } from "../../src/types/painting.type.ts";
import type { ISurface } from "../../src/types/surface.type.ts";
import type { ISheet, ITextures } from "../../src/types/texture.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { buildDisplayList, ECommandKind } from "@satd/layout";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { DEFAULT_FRAME_STATE } from "../../src/consts/frame-state.const.ts";
import { EMPTY_TEXTURES } from "../../src/consts/texture.const.ts";
import { ERasterErrorCode } from "../../src/enums/raster-error-code.enum.ts";
import { ESkipReason } from "../../src/enums/skip-reason.enum.ts";
import { paintDisplayList } from "../../src/helpers/paint.helper.ts";
import { createSurface } from "../../src/helpers/surface.helper.ts";
import { toSpriteKey } from "../../src/helpers/texture.helper.ts";



const SCREEN = { width: 320, height: 224 };

/**
 * @description
 * How large the part of the screen is these tests paint: what a magnifier shows
 */
const PART = { width: 11, height: 9 };

/**
 * @description
 * A sheet of made-up letters, with an alpha that differs from one texel to the next
 */
const SHEET: ISheet = { width: 64, height: 64, alpha: Uint8Array.from({ length: 64 * 64 }, (_, index) => (index * 37 + (index >> 6) * 11) % 256), pixels: null };

/**
 * @description
 * A screen with each thing the game paints one way or another by what it painted before: a sprite whose texture has no alpha, alone,
 * after a box and after text that was emptied, buttons, outlines and shadows, a preview, and text that is left for the end
 */
const TEXTDRAWS: ReadonlyArray<Partial<TTextDrawInit>> = [
  { font: EFont.SPRITE, text: "test:plain", position: { x: 20, y: 20 }, textSize: { x: 90, y: 60 }, color: 0xFFFFFF80 },
  { text: "_", useBox: true, boxColor: 0x10141FE0, letterSize: { x: 0.5, y: 12 }, position: { x: 100, y: 60 }, textSize: { x: 500, y: 0 } },
  { font: EFont.SPRITE, text: "test:plain", position: { x: 80, y: 90 }, textSize: { x: 120, y: 70 }, color: 0xF2C14E60 },
  { text: "Weapon ~r~shop ~k~~GO_FORWARD~ ~w~open", font: EFont.PRICEDOWN, position: { x: 120, y: 80 }, letterSize: { x: 0.5, y: 2 }, shadow: 2, color: 0xF2C14EFF },
  { text: "Desert Eagle", font: EFont.SUBTITLES, position: { x: 300, y: 130 }, alignment: EAlignment.CENTER, outline: 1, backgroundColor: 0x20406080 },
  { font: EFont.PREVIEW, position: { x: 350, y: 180 }, textSize: { x: 100, y: 100 }, color: 0xFFFFFFC0 },
  { font: EFont.SPRITE, text: "test:clear", position: { x: 560, y: 300 }, textSize: { x: -120, y: 90 }, color: 0xFFFFFFFF },
  { font: EFont.SPRITE, text: "test:plain", position: { x: 40, y: 260 }, textSize: { x: 200, y: 120 }, color: 0x80FF8040 },
  { text: "The last of it ~k~~GO_BACK~ is emptied once the frame ends", font: EFont.MENU, position: { x: 30, y: 300 }, letterSize: { x: 0.6, y: 2.5 }, shadow: 1 },
];

/**
 * @description
 * Lay such a screen out
 *
 * @param textdraws - What stands on it
 * @returns Its display list
 */
function layOut(textdraws: ReadonlyArray<Partial<TTextDrawInit>> = TEXTDRAWS): IDisplayList {
  return buildDisplayList(textdraws.map((init, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, ...init })), APPROXIMATE_FONT_DATA, SCREEN);
}

/**
 * @description
 * Make a texture with texels that all differ
 *
 * @param alpha - The alpha of each texel, by its place in the texture
 * @returns The texture, 8 by 8 texels large
 */
function toPicture(alpha: (index: number) => number): { width: number; height: number; pixels: Uint8Array } {
  return { width: 8, height: 8, pixels: Uint8Array.from({ length: 8 * 8 * 4 }, (_, index) => index % 4 === 3 ? alpha(index >> 2) : (index * 53) % 256) };
}

/**
 * @description
 * Hand in what a screen is painted with
 *
 * @param list - Its display list
 * @returns The textures
 */
function toTextures(list: IDisplayList): ITextures {
  const plain = { ...toPicture(index => index * 4), hasAlpha: false };
  const names = list.commands.flatMap(command => command.kind === ECommandKind.SPRITE ? [toSpriteKey(command.name)] : []);
  const previews = list.commands.flatMap(command => command.kind === ECommandKind.PREVIEW ? [command.textdrawId] : []);

  return {
    ...EMPTY_TEXTURES,
    sheets: new Map([[EFontSheet.FONT1, SHEET], [EFontSheet.FONT2, SHEET]]),
    sprites: new Map(names.map(name => [name, name.includes("clear") ? { ...plain, hasAlpha: true } : plain])),
    previews: new Map(previews.map(id => [id, toPicture(index => 255 - index * 2)])),
  };
}

/**
 * @description
 * Make a surface with nothing on it
 *
 * @param width - How many pixels wide it is
 * @param height - How many pixels tall it is
 * @returns The surface
 */
function surfaceOf(width: number, height: number): ISurface {
  const [error, surface] = createSurface(width, height);

  invariant(isDefined(surface), `the surface is created: ${error?.message}`);

  return surface;
}

/**
 * @description
 * Take what a paint gives, which has to work
 *
 * @param result - What it gave
 * @returns The painting
 */
function take(result: ReturnType<typeof paintDisplayList>): IPainting {
  const [error, painting] = result;

  invariant(isDefined(painting), `the list is painted: ${error?.message}`);

  return painting;
}

/**
 * @description
 * Cut a part out of a painted screen
 *
 * @param surface - The screen
 * @param left - The column its left edge is on, which can be off the screen
 * @param top - The row its top edge is on
 * @returns The bytes of its pixels, those off the screen as nothing
 */
function cut(surface: ISurface, left: number, top: number): Array<number> {
  return Array.from({ length: PART.width * PART.height * 4 }, (_, index) => {
    const x = left + (index >> 2) % PART.width;
    const y = top + Math.floor((index >> 2) / PART.width);

    return x < 0 || y < 0 || x >= surface.width || y >= surface.height ? 0 : surface.pixels[(y * surface.width + x) * 4 + index % 4] ?? 0;
  });
}

describe("a part of a screen", () => {
  it("should have the very bytes the whole screen has there, wherever it lies", () => {
    const list = layOut();
    const textures = toTextures(list);
    const whole = take(paintDisplayList(surfaceOf(SCREEN.width, SCREEN.height), list, textures)).surface;
    let filled = 0;

    for (let index = 0; index < 600; index++) {
      const corner = { x: (index * 97) % (SCREEN.width - PART.width), y: (index * 61) % (SCREEN.height - PART.height) };
      const part = take(paintDisplayList(surfaceOf(PART.width, PART.height), list, textures, DEFAULT_FRAME_STATE, corner)).surface;

      filled += part.pixels.some(byte => byte > 0) ? 1 : 0;
      expect(Array.from(part.pixels), `at ${corner.x}, ${corner.y}`).toEqual(cut(whole, corner.x, corner.y));
    }

    expect(filled).toBeGreaterThan(300);
  });

  it("should go by what the game painted elsewhere: a box beside it has a sprite without alpha painted solid, and text after that has it blended", () => {
    const box: Partial<TTextDrawInit> = { text: "_", useBox: true, boxColor: 0xFF0000FF, letterSize: { x: 0.5, y: 2 }, position: { x: 400, y: 20 }, textSize: { x: 500, y: 0 } };
    const sprite: Partial<TTextDrawInit> = { font: EFont.SPRITE, text: "test:plain", position: { x: 20, y: 200 }, textSize: { x: 200, y: 200 }, color: 0xFFFFFF80 };
    const corner = { x: 40, y: 120 };

    const [alone, after] = [[sprite], [box, sprite]].map((textdraws) => {
      const list = layOut(textdraws);

      return Array.from(take(paintDisplayList(surfaceOf(1, 1), list, toTextures(list), DEFAULT_FRAME_STATE, corner)).surface.pixels)[3];
    });

    expect(alone).toBeLessThan(255);
    expect(after).toBe(255);
  });

  it("should have nothing where it lies off the screen", () => {
    const list = layOut();
    const textures = toTextures(list);
    const whole = take(paintDisplayList(surfaceOf(SCREEN.width, SCREEN.height), list, textures)).surface;
    const part = take(paintDisplayList(surfaceOf(PART.width, PART.height), layOut([TEXTDRAWS[0]!]), textures, DEFAULT_FRAME_STATE, { x: 4, y: 4 })).surface;

    expect(Array.from(part.pixels).slice(0, 8)).toEqual(cut(whole, 4, 4).slice(0, 8));
    expect(Array.from(take(paintDisplayList(surfaceOf(PART.width, PART.height), list, textures, DEFAULT_FRAME_STATE, { x: -40, y: -40 })).surface.pixels).every(byte => byte === 0)).toBe(true);
  });

  it("should report what of it was not painted, and nothing of what lies elsewhere", () => {
    const list = layOut();
    const index = list.commands.findIndex(command => command.kind === ECommandKind.PREVIEW);
    const at = (x: number, y: number): IPainting["skipped"] => take(paintDisplayList(surfaceOf(PART.width, PART.height), list, { ...toTextures(list), previews: new Map() }, DEFAULT_FRAME_STATE, { x, y })).skipped;

    expect(at(200, 100)).toEqual([{ index, reason: ESkipReason.MISSING_TEXTURE }]);
    expect(at(0, 100)).toEqual([]);
  });

  it("should not start in the middle of a pixel", () => {
    const [error] = paintDisplayList(surfaceOf(1, 1), layOut(), EMPTY_TEXTURES, DEFAULT_FRAME_STATE, { x: 0.5, y: 2 });

    expect(error?.code).toBe(ERasterErrorCode.INVALID_PLACE);
  });
});
