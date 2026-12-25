import type { IRenderer } from "../../src/types/renderer.type.ts";
import type { IContextDouble } from "../doubles/context.double.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { EButton } from "@satd/layout";
import { describe, expect, it } from "vitest";

import { ERendererErrorCode } from "../../src/enums/renderer-error-code.enum.ts";
import { createRenderer, disposeRenderer } from "../../src/helpers/renderer.helper.ts";
import { dropButton, dropPreview, dropSheet, dropSprite, uploadButton, uploadPreview, uploadSheet, uploadSprite } from "../../src/helpers/texture.helper.ts";
import { pictureOf, sheetOf } from "../builders/texture.builder.ts";
import { callsOf, createContextDouble } from "../doubles/context.double.ts";



/**
 * @description
 * A font sheet of 2 by 2, white throughout
 */
const SHEET = sheetOf(2, 2, [0, 85, 170, 255]);

/**
 * @description
 * A picture of 2 by 1
 */
const PICTURE = pictureOf(2, 1, [1, 2, 3, 4, 5, 6, 7, 8]);

/**
 * @description
 * Make a renderer on a context that stands in for a real one, and forget the calls that made it
 *
 * @returns The context and the renderer
 */
function setUp(): { double: IContextDouble; renderer: IRenderer } {
  const double = createContextDouble();
  const [error, renderer] = createRenderer(double.gl);

  invariant(isDefined(renderer), `the renderer is created: ${error?.message}`);

  double.calls.length = 0;

  return { double, renderer };
}

describe("uploadSheet", () => {
  it("should hand the graphics card a sheet that is white throughout as its alpha alone, one byte a texel", () => {
    const { double, renderer } = setUp();
    const { gl } = double;

    expect(uploadSheet(renderer, EFontSheet.FONT1, SHEET)).toBeNull();
    expect(callsOf(double, "texImage2D")).toEqual([[gl.TEXTURE_2D, 0, gl.R8, 2, 2, 0, gl.RED, gl.UNSIGNED_BYTE, SHEET.alpha]]);
    expect(callsOf(double, "pixelStorei")).toContainEqual([gl.UNPACK_ALIGNMENT, 1]);
  });

  it("should hold it under its name, as an alpha map", () => {
    const { renderer } = setUp();

    uploadSheet(renderer, EFontSheet.FONT2, SHEET);

    expect(renderer.textures.sheets.get(EFontSheet.FONT2)).toMatchObject({ width: 2, height: 2, isAlphaMap: true });
    expect(renderer.textures.sheets.has(EFontSheet.FONT1)).toBe(false);
  });

  it("should hand it a sheet that is not white with its colors, 4 bytes a texel", () => {
    const { double, renderer } = setUp();
    const { gl } = double;
    const pixels = new Uint8Array(16).fill(200);

    expect(uploadSheet(renderer, EFontSheet.FONT1, { ...SHEET, pixels })).toBeNull();
    expect(callsOf(double, "texImage2D")).toEqual([[gl.TEXTURE_2D, 0, gl.RGBA8, 2, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels]]);
    expect(renderer.textures.sheets.get(EFontSheet.FONT1)?.isAlphaMap).toBe(false);
  });

  it("should have the texture read one texel at a time", () => {
    const { double, renderer } = setUp();

    uploadSheet(renderer, EFontSheet.FONT1, SHEET);

    expect(callsOf(double, "texParameteri")).toHaveLength(4);
  });

  it("should write over a sheet of the same size and kind in place, and keep its texture", () => {
    const { double, renderer } = setUp();
    const { gl } = double;
    const next = sheetOf(2, 2, [9, 9, 9, 9]);

    uploadSheet(renderer, EFontSheet.FONT1, SHEET);

    const held = renderer.textures.sheets.get(EFontSheet.FONT1);

    expect(uploadSheet(renderer, EFontSheet.FONT1, next)).toBeNull();
    expect(renderer.textures.sheets.get(EFontSheet.FONT1)?.handle).toBe(held?.handle);
    expect(callsOf(double, "texSubImage2D")).toEqual([[gl.TEXTURE_2D, 0, 0, 0, 2, 2, gl.RED, gl.UNSIGNED_BYTE, next.alpha]]);
    expect(callsOf(double, "texImage2D")).toHaveLength(1);
    expect(callsOf(double, "deleteTexture")).toEqual([]);
  });

  it("should replace a sheet of another size by a new texture, and take the old one off the graphics card", () => {
    const { double, renderer } = setUp();

    uploadSheet(renderer, EFontSheet.FONT1, SHEET);

    const held = renderer.textures.sheets.get(EFontSheet.FONT1);

    expect(uploadSheet(renderer, EFontSheet.FONT1, sheetOf(4, 1, [1, 2, 3, 4]))).toBeNull();
    expect(renderer.textures.sheets.get(EFontSheet.FONT1)).toMatchObject({ width: 4, height: 1 });
    expect(renderer.textures.sheets.get(EFontSheet.FONT1)?.handle).not.toBe(held?.handle);
    expect(callsOf(double, "deleteTexture")).toEqual([[held?.handle]]);
  });

  it("should replace a white sheet by one that is not with a new texture, though the size is the same", () => {
    const { double, renderer } = setUp();

    uploadSheet(renderer, EFontSheet.FONT1, SHEET);
    uploadSheet(renderer, EFontSheet.FONT1, { ...SHEET, pixels: new Uint8Array(16) });

    expect(callsOf(double, "texImage2D")).toHaveLength(2);
    expect(callsOf(double, "texSubImage2D")).toEqual([]);
    expect(renderer.textures.sheets.get(EFontSheet.FONT1)?.isAlphaMap).toBe(false);
  });

  it("should refuse a sheet that cannot be read, and hold none under the name any more", () => {
    const { double, renderer } = setUp();

    uploadSheet(renderer, EFontSheet.FONT1, SHEET);

    const held = renderer.textures.sheets.get(EFontSheet.FONT1);
    const error = uploadSheet(renderer, EFontSheet.FONT1, { width: 2, height: 2, alpha: new Uint8Array(3), pixels: null });

    expect(error?.code).toBe(ERendererErrorCode.INVALID_TEXTURE);
    expect(error?.message).toBe("A texture of 2 by 2 takes 4 bytes, and 3 are there");
    expect(renderer.textures.sheets.has(EFontSheet.FONT1)).toBe(false);
    expect(callsOf(double, "deleteTexture")).toEqual([[held?.handle]]);
  });

  it("should refuse a sheet that is larger than the context holds", () => {
    const { double, renderer } = setUp();
    const error = uploadSheet(renderer, EFontSheet.FONT1, { width: 8193, height: 1, alpha: new Uint8Array(8193), pixels: null });

    expect(error?.code).toBe(ERendererErrorCode.TEXTURE_TOO_LARGE);
    expect(callsOf(double, "texImage2D")).toEqual([]);
  });

  it("should refuse while the context is lost, and after the renderer is disposed of", () => {
    const { double, renderer } = setUp();

    double.isLost = true;

    expect(uploadSheet(renderer, EFontSheet.FONT1, SHEET)?.code).toBe(ERendererErrorCode.CONTEXT_LOST);

    disposeRenderer(renderer);

    expect(uploadSheet(renderer, EFontSheet.FONT1, SHEET)?.code).toBe(ERendererErrorCode.DISPOSED);
    expect(callsOf(double, "texImage2D")).toEqual([]);
  });

  it("should not say a sheet is held when the context is lost while it is handed over, new or written over in place", () => {
    for (const last of ["texImage2D", "texSubImage2D"]) {
      const { double, renderer } = setUp();

      uploadSheet(renderer, EFontSheet.FONT2, SHEET);
      double.onCall = ({ name }) => {
        double.isLost ||= name === last;
      };

      expect(uploadSheet(renderer, last === "texImage2D" ? EFontSheet.FONT1 : EFontSheet.FONT2, SHEET)?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
      expect(renderer.textures.sheets.size).toBe(0);
      expect(renderer.resources).toBeNull();
    }
  });
});

describe("uploadSprite", () => {
  it("should hold a picture under its key, with whether the game takes it to have alpha", () => {
    const { double, renderer } = setUp();
    const { gl } = double;

    expect(uploadSprite(renderer, "hud:radar", PICTURE)).toBeNull();
    expect(uploadSprite(renderer, "LD_SPAC:white", { ...PICTURE, hasAlpha: false })).toBeNull();
    expect(callsOf(double, "texImage2D").at(0)).toEqual([gl.TEXTURE_2D, 0, gl.RGBA8, 2, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, PICTURE.pixels]);
    expect(renderer.textures.sprites.get("hud:radar")).toMatchObject({ width: 2, height: 1, isAlphaMap: false, hasAlpha: true });
    expect(renderer.textures.sprites.get("LD_SPAC:white")?.hasAlpha).toBe(false);
  });

  it("should take the new flag when a picture is written over in place", () => {
    const { renderer } = setUp();

    uploadSprite(renderer, "hud:radar", PICTURE);
    uploadSprite(renderer, "hud:radar", { ...PICTURE, hasAlpha: false });

    expect(renderer.textures.sprites.get("hud:radar")?.hasAlpha).toBe(false);
  });

  it("should take a picture that holds more bytes than its size takes", () => {
    const { renderer } = setUp();

    expect(uploadSprite(renderer, "hud:radar", { ...PICTURE, pixels: new Uint8Array(100) })).toBeNull();
  });

  it("should refuse a picture with a side that is not a whole number from 1 up", () => {
    const { renderer } = setUp();

    expect(uploadSprite(renderer, "hud:radar", { ...PICTURE, width: 0 })?.code).toBe(ERendererErrorCode.INVALID_TEXTURE);
    expect(renderer.textures.sprites.size).toBe(0);
  });
});

describe("uploadPreview and uploadButton", () => {
  it("should hold a render for its TextDraw and a picture for its button", () => {
    const { renderer } = setUp();

    expect(uploadPreview(renderer, "car", PICTURE)).toBeNull();
    expect(uploadButton(renderer, EButton.UP, PICTURE)).toBeNull();
    expect(renderer.textures.previews.get("car")).toMatchObject({ width: 2, height: 1, isAlphaMap: false, hasAlpha: true });
    expect(renderer.textures.buttons.get(EButton.UP)).toMatchObject({ width: 2, height: 1, isAlphaMap: false, hasAlpha: true });
  });

  it("should keep each kind apart: a name of one kind is not a name of another", () => {
    const { renderer } = setUp();

    uploadPreview(renderer, "font1", PICTURE);
    uploadSprite(renderer, "font1", PICTURE);

    expect(renderer.textures.sheets.size).toBe(0);
    expect(renderer.textures.previews.get("font1")?.handle).not.toBe(renderer.textures.sprites.get("font1")?.handle);
  });
});

describe("the drops", () => {
  it("should take a texture off the graphics card and hold none under its name any more", () => {
    const { double, renderer } = setUp();

    uploadSheet(renderer, EFontSheet.FONT1, SHEET);
    uploadSprite(renderer, "hud:radar", PICTURE);
    uploadPreview(renderer, "car", PICTURE);
    uploadButton(renderer, EButton.UP, PICTURE);

    const live = double.live.size;

    expect(dropSheet(renderer, EFontSheet.FONT1)).toBeNull();
    expect(dropSprite(renderer, "hud:radar")).toBeNull();
    expect(dropPreview(renderer, "car")).toBeNull();
    expect(dropButton(renderer, EButton.UP)).toBeNull();
    expect(double.live.size).toBe(live - 4);
    expect([renderer.textures.sheets.size, renderer.textures.sprites.size, renderer.textures.previews.size, renderer.textures.buttons.size]).toEqual([0, 0, 0, 0]);
  });

  it("should leave the other textures of the kind alone", () => {
    const { renderer } = setUp();

    uploadSprite(renderer, "hud:radar", PICTURE);
    uploadSprite(renderer, "hud:other", PICTURE);
    dropSprite(renderer, "hud:radar");

    expect([...renderer.textures.sprites.keys()]).toEqual(["hud:other"]);
  });

  it("should do nothing for a name no texture is held under", () => {
    const { double, renderer } = setUp();

    expect(dropSprite(renderer, "hud:nothing")).toBeNull();
    expect(callsOf(double, "deleteTexture")).toEqual([]);
  });

  it("should refuse while the context is lost, and after the renderer is disposed of", () => {
    const { double, renderer } = setUp();

    uploadSprite(renderer, "hud:radar", PICTURE);
    double.isLost = true;

    expect(dropSprite(renderer, "hud:radar")?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
    expect(callsOf(double, "deleteTexture")).toEqual([]);

    disposeRenderer(renderer);

    expect(dropSheet(renderer, EFontSheet.FONT1)?.code).toBe(ERendererErrorCode.DISPOSED);
  });
});
