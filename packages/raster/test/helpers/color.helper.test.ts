import type { TNullable } from "@eoussama/core";
import type { IDisplayList, IRectangle } from "@satd/layout";
import type { TColor, TTextDrawInit } from "@satd/model";

import type { IFoundColor } from "../../src/types/found-color.type.ts";
import type { ISheet, ISpritePicture, ITextures } from "../../src/types/texture.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { buildDisplayList, ECommandKind, ELayoutKind, EPrintKind, layoutTextDraw } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EMPTY_TEXTURES } from "../../src/consts/texture.const.ts";
import { findColorAt } from "../../src/helpers/color.helper.ts";
import { toSpriteKey } from "../../src/helpers/texture.helper.ts";



/**
 * @description
 * A screen where a canvas unit is a pixel
 */
const SCREEN = { width: 640, height: 448 };

/**
 * @description
 * A sheet that is one opaque texel, so that a letter is a full block, as where the game's own is not there
 */
const BLOCK: ISheet = { width: 1, height: 1, alpha: Uint8Array.of(255), pixels: null };

/**
 * @description
 * A sheet on which the left half of each letter is as opaque as the game's letters get in two of its fonts, and the right half is see-through.
 * Sixteen letters stand beside one another.
 */
const HALF: ISheet = { width: 128, height: 1, alpha: Uint8Array.from({ length: 128 }, (_, index) => index % 8 < 4 ? 221 : 0), pixels: null };

/**
 * @description
 * Lay TextDraws out
 *
 * @param textdraws - What stands on the screen, from the first the game draws to the last, each under its place as its id
 * @returns The display list
 */
function layOut(...textdraws: ReadonlyArray<Partial<TTextDrawInit>>): IDisplayList {
  return buildDisplayList(textdraws.map((init, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, shadow: 0, ...init })), APPROXIMATE_FONT_DATA, SCREEN);
}

/**
 * @description
 * Make a texture of one texel
 *
 * @param color - Its color
 * @param hasAlpha - Whether the game takes it to have alpha
 * @returns The texture
 */
function texelOf(color: TColor, hasAlpha: boolean = true): ISpritePicture {
  return { width: 1, height: 1, pixels: Uint8Array.of(color >>> 24, (color >>> 16) & 255, (color >>> 8) & 255, color & 255), hasAlpha };
}

/**
 * @description
 * Hand in one texture for all sprites and previews of a list, and one sheet for its letters
 *
 * @param list - The display list
 * @param sheet - The sheet
 * @param texture - The texture, or null for none
 * @returns The textures
 */
function toTextures(list: IDisplayList, sheet: ISheet = BLOCK, texture: TNullable<ISpritePicture> = null): ITextures {
  const names = texture === null ? [] : list.commands.flatMap(command => command.kind === ECommandKind.SPRITE ? [toSpriteKey(command.name)] : []);

  return {
    ...EMPTY_TEXTURES,
    sheets: new Map([[EFontSheet.FONT1, sheet], [EFontSheet.FONT2, sheet]]),
    sprites: new Map(names.map(name => [name, texture!])),
    previews: new Map(texture === null ? [] : list.commands.map(command => [command.textdrawId, texture])),
  };
}

/**
 * @description
 * Find the rectangle of a glyph of a TextDraw by its place among them
 *
 * @param list - The display list
 * @param glyph - Which glyph
 * @returns Its rectangle
 */
function glyphAt(list: IDisplayList, glyph: number): IRectangle {
  const command = list.commands.filter(({ kind }) => kind === ECommandKind.GLYPH)[glyph];

  invariant(isDefined(command), "the text has that glyph");

  return command.rectangle;
}

/**
 * @description
 * Read the color at a share of a rectangle
 *
 * @param list - The display list
 * @param textures - The textures
 * @param rectangle - The rectangle
 * @param share - How far across it, from 0 to 1
 * @returns What is found in the middle of its height there
 */
function readIn(list: IDisplayList, textures: ITextures, rectangle: IRectangle, share: number = 0.5): TNullable<IFoundColor> {
  const { left, top, right, bottom } = rectangle;

  return findColorAt(list, textures, { x: Math.floor(left + (right - left) * share), y: Math.floor((top + bottom) / 2) });
}

const TEXT: Partial<TTextDrawInit> = { text: "Buy", font: EFont.PRICEDOWN, position: { x: 200, y: 200 }, letterSize: { x: 1, y: 4 }, color: 0xF2C14EFF };
const PANEL: Partial<TTextDrawInit> = { text: "_", useBox: true, boxColor: 0x10141FE0, position: { x: 100, y: 100 }, letterSize: { x: 0, y: 30 }, textSize: { x: 500, y: 0 } };

describe("the color on top at a pixel", () => {
  it("should be the very one a letter was given, though its sheet never shows it whole", () => {
    const list = layOut(TEXT);

    expect(readIn(list, toTextures(list, HALF), glyphAt(list, 0), 0.2)).toEqual({ textdrawId: "t0", kind: ECommandKind.GLYPH, glyph: 0, color: 0xF2C14EFF });
  });

  it("should be the box behind between the strokes of a letter, and nothing where there is none", () => {
    const list = layOut(PANEL, TEXT);
    const alone = layOut(TEXT);

    expect(readIn(list, toTextures(list, HALF), glyphAt(list, 2), 0.98)).toEqual({ textdrawId: "t0", kind: ECommandKind.RECTANGLE, glyph: null, color: 0x10141FE0 });
    expect(readIn(alone, toTextures(alone, HALF), glyphAt(alone, 2), 0.98)).toBeNull();
  });

  it("should be the one a token before the letter gave it", () => {
    const list = layOut({ ...TEXT, text: "A~r~B" });
    const textures = toTextures(list);
    // The cell of a letter reaches under the next one.
    const [first, second] = [0, 1].map(glyph => readIn(list, textures, glyphAt(list, glyph), 0.1));

    expect(first).toMatchObject({ glyph: 0, color: 0xF2C14EFF });
    expect(second?.glyph).toBe(1);
    expect(second?.color).not.toBe(0xF2C14EFF);
    expect((second?.color ?? 0) & 0xFF).toBe(0xFF);
  });

  it("should be the background color of an outline and of a shadow, which the prints of the layout tell apart from the letters", () => {
    for (const init of [{ ...TEXT, text: "i", outline: 2, backgroundColor: 0x20406080 }, { ...TEXT, text: "i", shadow: 3, backgroundColor: 0x20406080 }]) {
      const list = layOut(init);
      const { left, top } = glyphAt(list, 0);
      const line = glyphAt(list, list.commands.length - 1);
      // The first copy sticks out of the letter on one side or another.
      const found = findColorAt(list, toTextures(list), left < line.left ? { x: Math.floor(left) + 1, y: Math.floor(top) + 10 } : { x: Math.floor(line.right) + 1, y: Math.floor(line.bottom) + 1 });
      const layout = layoutTextDraw(createTextDraw({ id: "t0", name: "t0", ...init }), APPROXIMATE_FONT_DATA, SCREEN);

      expect(found).toMatchObject({ kind: ECommandKind.GLYPH, color: 0x20406080 });

      invariant(layout?.kind === ELayoutKind.TEXT, "it is laid out as text");
      // A letter is one glyph of each print, so the number of the glyph is that of the print.
      expect(layout.prints[found?.glyph ?? -1]?.kind).not.toBe(EPrintKind.LINE);
      expect(layout.prints[list.commands.length - 1]?.kind).toBe(EPrintKind.LINE);
    }
  });

  it("should be the box however faint it is, but for one with no alpha at all", () => {
    const [faint, none] = [0xFF000001, 0xFF000000].map((boxColor) => {
      const list = layOut({ ...PANEL, boxColor });

      return findColorAt(list, toTextures(list), { x: 200, y: 200 });
    });

    expect(faint?.color).toBe(0xFF000001);
    expect(none).toBeNull();
  });

  it("should be the texel times the tint of a sprite and of a model, before it is blended, and the tint itself where the texture is white", () => {
    for (const font of [EFont.SPRITE, EFont.PREVIEW]) {
      const list = layOut(PANEL, { font, text: "test:one", position: { x: 200, y: 200 }, textSize: { x: 50, y: 50 }, color: 0xF2C14E80 });
      const at = (texture: ISpritePicture): TNullable<IFoundColor> => findColorAt(list, toTextures(list, BLOCK, texture), { x: 220, y: 220 });

      expect(at(texelOf(0xFFFFFFFF))).toMatchObject({ textdrawId: "t1", glyph: null, color: 0xF2C14E80 });
      expect(at(texelOf(0x80FF40FF))?.color).toBe(0x79C11480);
      expect(at(texelOf(0xFFFFFF80))?.color).toBe(0xF2C14E40);
      // Under an eighth it is what lies behind it.
      expect(at(texelOf(0xFFFFFF1F))).toMatchObject({ textdrawId: "t0", color: 0x10141FE0 });
      expect(at(texelOf(0xFFFFFF20))?.textdrawId).toBe("t1");
    }
  });

  it("should be all of a sprite the game paints solid, as one whose texture has no alpha is after a box", () => {
    const sprite: Partial<TTextDrawInit> = { font: EFont.SPRITE, text: "test:one", position: { x: 200, y: 200 }, textSize: { x: 50, y: 50 }, color: 0xF2C14E60 };
    const [alone, after] = [[sprite], [PANEL, sprite]].map((textdraws) => {
      const list = layOut(...textdraws);

      return findColorAt(list, toTextures(list, BLOCK, texelOf(0xFFFFFF00, false)), { x: 220, y: 220 });
    });

    expect(alone).toBeNull();
    expect(after).toMatchObject({ kind: ECommandKind.SPRITE, color: 0xF2C14E60 });
  });

  it("should not be of what has no texture, nor of a text or a picture with no alpha", () => {
    const list = layOut(PANEL, { font: EFont.SPRITE, text: "test:one", position: { x: 200, y: 200 }, textSize: { x: 50, y: 50 } });
    const clear = layOut(PANEL, { ...TEXT, color: 0xF2C14E00 });

    expect(findColorAt(list, toTextures(list), { x: 220, y: 220 })?.textdrawId).toBe("t0");
    expect(readIn(clear, toTextures(clear), glyphAt(clear, 0))?.textdrawId).toBe("t0");
  });

  it("should count the letters of each TextDraw by itself", () => {
    const list = layOut({ ...TEXT, text: "abc", position: { x: 20, y: 20 } }, { ...TEXT, text: "de" });

    expect(readIn(list, toTextures(list), glyphAt(list, 4))).toMatchObject({ textdrawId: "t1", glyph: 1 });
    expect(readIn(list, toTextures(list), glyphAt(list, 2))).toMatchObject({ textdrawId: "t0", glyph: 2 });
  });
});
