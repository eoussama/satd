import type { TNullable } from "@eoussama/core";

import type { TFont } from "../../src/enums/font.enum.ts";
import type { TPreviewFont, TSpriteFont, TTextFont } from "../../src/types/font.type.ts";

import { describe, expect, it } from "vitest";

import { EAlignment } from "../../src/enums/alignment.enum.ts";
import { EFont } from "../../src/enums/font.enum.ts";
import { isPreviewFont, isSpriteFont, isTextFont, isTextSizePlace } from "../../src/helpers/font.helper.ts";



/**
 * @description
 * Something only a font that draws text has, which a font of any other kind cannot be used to look up
 */
const SHEETS: Readonly<Record<TTextFont, string>> = {
  [EFont.GOTHIC]: "font2",
  [EFont.SUBTITLES]: "font1",
  [EFont.MENU]: "font2",
  [EFont.PRICEDOWN]: "font1",
};

/**
 * @description
 * Something only the sprite font has
 */
const SPRITES: Readonly<Record<TSpriteFont, string>> = { [EFont.SPRITE]: "a texture" };

/**
 * @description
 * Something only the model preview font has
 */
const PREVIEWS: Readonly<Record<TPreviewFont, string>> = { [EFont.PREVIEW]: "a model" };

/**
 * @description
 * Tell what a font draws from, which type checks only if each check narrows the font to its kind
 *
 * @param font - The font
 * @returns What only a font of its kind has
 */
function describeFont(font: TFont): string {
  if (isTextFont(font)) {
    return SHEETS[font];
  }

  return isSpriteFont(font) ? SPRITES[font] : PREVIEWS[font];
}

describe("isTextFont", () => {
  it("should return true for the four fonts that draw text", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) {
      expect(isTextFont(font)).toBe(true);
    }
  });

  it("should return false for sprites and model previews", () => {
    expect(isTextFont(EFont.SPRITE)).toBe(false);
    expect(isTextFont(EFont.PREVIEW)).toBe(false);
  });
});

describe("the three checks together", () => {
  it("should narrow a font to its kind, and leave the model preview font once the two others are ruled out", () => {
    expect(Object.values(EFont).map(describeFont)).toEqual(["font2", "font1", "font2", "font1", "a texture", "a model"]);
  });

  it("should each narrow a font on its own", () => {
    const sheet = (font: TFont): TNullable<string> => isTextFont(font) ? SHEETS[font] : null;
    const sprite = (font: TFont): TNullable<string> => isSpriteFont(font) ? SPRITES[font] : null;
    const preview = (font: TFont): TNullable<string> => isPreviewFont(font) ? PREVIEWS[font] : null;

    expect(Object.values(EFont).map(sheet)).toEqual(["font2", "font1", "font2", "font1", null, null]);
    expect(Object.values(EFont).map(sprite)).toEqual([null, null, null, null, "a texture", null]);
    expect(Object.values(EFont).map(preview)).toEqual([null, null, null, null, null, "a model"]);
  });

  it("should put every font in one kind and one only", () => {
    for (const font of Object.values(EFont)) {
      expect([isTextFont(font), isSpriteFont(font), isPreviewFont(font)].filter(Boolean)).toHaveLength(1);
    }
  });
});

describe("isSpriteFont", () => {
  it("should return true for the sprite font", () => {
    expect(isSpriteFont(EFont.SPRITE)).toBe(true);
  });

  it("should return false for every other font", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN, EFont.PREVIEW]) {
      expect(isSpriteFont(font)).toBe(false);
    }
  });
});

describe("isPreviewFont", () => {
  it("should return true for the model preview font", () => {
    expect(isPreviewFont(EFont.PREVIEW)).toBe(true);
  });

  it("should return false for every other font", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN, EFont.SPRITE]) {
      expect(isPreviewFont(font)).toBe(false);
    }
  });
});

describe("isTextSizePlace", () => {
  it("should take the x of a text size for a place when text is aligned to the left or to the right", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) {
      expect(isTextSizePlace(font, EAlignment.LEFT)).toBe(true);
      expect(isTextSizePlace(font, EAlignment.RIGHT)).toBe(true);
    }
  });

  it("should take it for a size when text is centered", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) {
      expect(isTextSizePlace(font, EAlignment.CENTER)).toBe(false);
    }
  });

  it("should take it for a size for a sprite and a model preview, whatever their alignment", () => {
    for (const alignment of Object.values(EAlignment)) {
      expect(isTextSizePlace(EFont.SPRITE, alignment)).toBe(false);
      expect(isTextSizePlace(EFont.PREVIEW, alignment)).toBe(false);
    }
  });
});
