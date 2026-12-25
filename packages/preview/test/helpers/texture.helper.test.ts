import type { TRgba } from "../builders/texture.builder.ts";

import { EAddressMode, EFilterMode, EPixelFormat, ETextureFormat } from "@satd/assets";
import { describe, expect, it } from "vitest";

import { findModelTexture, hasTextureAlpha, sampleTexture, toModelTexture, toModelTextures, usesTextureLevels } from "../../src/helpers/texture.helper.ts";
import { buildFlatImage, buildImage, buildStoredTexture, buildTexture } from "../builders/texture.builder.ts";



const BLACK: TRgba = [0, 0, 0, 255];
const RED: TRgba = [255, 0, 0, 255];
const GREEN: TRgba = [0, 255, 0, 255];
const BLUE: TRgba = [0, 0, 255, 255];
const WHITE: TRgba = [255, 255, 255, 255];

/**
 * @description
 * Two texels by two: black and red in the top row, green and blue in the bottom one
 */
const QUAD = buildImage(2, [BLACK, RED, GREEN, BLUE]);

/**
 * @description
 * A texture with three levels, each of one color: red at 4 by 4, green at 2 by 2, blue at 1 by 1
 */
const LEVELS = [buildFlatImage(4, RED), buildFlatImage(2, GREEN), buildFlatImage(1, BLUE)];

describe("hasTextureAlpha", () => {
  it("should go by the flag of the header for a compressed texture", () => {
    expect(hasTextureAlpha(buildStoredTexture(1, [WHITE], { isCompressed: true, hasAlpha: true, rasterFormat: EPixelFormat.RGB_565 }))).toBe(true);
    expect(hasTextureAlpha(buildStoredTexture(1, [WHITE], { isCompressed: true, hasAlpha: false, rasterFormat: EPixelFormat.RGBA_1555 }))).toBe(false);
  });

  it("should go by the pixel format for a texture that is not compressed", () => {
    expect(hasTextureAlpha(buildStoredTexture(1, [WHITE], { hasAlpha: false, rasterFormat: EPixelFormat.RGBA_8888 }))).toBe(true);
    expect(hasTextureAlpha(buildStoredTexture(1, [WHITE], { hasAlpha: false, rasterFormat: EPixelFormat.RGBA_1555 }))).toBe(true);
    expect(hasTextureAlpha(buildStoredTexture(1, [WHITE], { hasAlpha: false, rasterFormat: EPixelFormat.RGBA_4444 | 0x8000 }))).toBe(true);
    expect(hasTextureAlpha(buildStoredTexture(1, [WHITE], { hasAlpha: true, rasterFormat: EPixelFormat.RGB_888 }))).toBe(false);
    expect(hasTextureAlpha(buildStoredTexture(1, [WHITE], { hasAlpha: true, rasterFormat: EPixelFormat.RGB_565 }))).toBe(false);
  });
});

describe("toModelTexture", () => {
  it("should decode the texture and keep what its header says of how it is read", () => {
    expect(toModelTexture(buildStoredTexture(2, [RED, [1, 2, 3, 4]]))).toEqual([null, {
      name: "stored",
      filterMode: EFilterMode.NEAREST,
      addressU: EAddressMode.WRAP,
      addressV: EAddressMode.CLAMP,
      hasAlpha: true,
      levels: [{ width: 2, height: 1, pixels: new Uint8Array([255, 0, 0, 255, 1, 2, 3, 4]) }],
    }]);
  });

  it("should decode every level the texture holds", () => {
    const stored = buildStoredTexture(2, [RED, RED, RED, RED]);
    const [, texture] = toModelTexture({ ...stored, levels: [...stored.levels, { width: 1, height: 1, data: new Uint8Array([255, 0, 0, 255]) }] });

    expect(texture?.levels).toEqual([buildFlatImage(2, RED), buildFlatImage(1, BLUE)]);
  });

  it("should end the levels at one that cannot be decoded", () => {
    const stored = buildStoredTexture(2, [RED, RED, RED, RED]);
    const [, texture] = toModelTexture({ ...stored, levels: [...stored.levels, { width: 1, height: 1, data: new Uint8Array(1) }, { width: 1, height: 1, data: new Uint8Array(4) }] });

    expect(texture?.levels).toEqual([buildFlatImage(2, RED)]);
  });

  it("should give the error of a texture whose full size cannot be decoded", () => {
    const [error, texture] = toModelTexture(buildStoredTexture(1, [RED], { format: null }));

    expect(texture).toBeNull();
    expect(error?.message).toContain("stored");
  });

  it("should give an error for a texture with no level", () => {
    const [error, texture] = toModelTexture(buildStoredTexture(1, [RED], { levels: [] }));

    expect(texture).toBeNull();
    expect(error).not.toBeNull();
  });
});

describe("toModelTextures", () => {
  it("should decode the textures of a dictionary in the order of the file", () => {
    const textures = toModelTextures({ textures: [buildStoredTexture(1, [RED], { name: "first" }), buildStoredTexture(1, [BLUE], { name: "second" })] });

    expect(textures.map(texture => texture.name)).toEqual(["first", "second"]);
  });

  it("should leave out a texture that cannot be decoded", () => {
    const textures = toModelTextures({ textures: [buildStoredTexture(1, [RED], { name: "first", format: ETextureFormat.DXT1 }), buildStoredTexture(1, [BLUE], { name: "second" })] });

    expect(textures.map(texture => texture.name)).toEqual(["second"]);
  });
});

describe("findModelTexture", () => {
  it("should find a texture by its name, without regard to the case of its letters", () => {
    const body = buildTexture([QUAD], { name: "Body256" });

    expect(findModelTexture([[buildTexture([QUAD], { name: "other" }), body]], "bODY256")).toBe(body);
  });

  it("should find the texture of the first dictionary that has one of the name", () => {
    const shared = buildTexture([QUAD], { name: "lights" });
    const own = buildTexture([QUAD], { name: "lights" });

    expect(findModelTexture([[shared], [own]], "lights")).toBe(shared);
    expect(findModelTexture([[], [own]], "lights")).toBe(own);
  });

  it("should find the last of several textures of one name in a dictionary", () => {
    const first = buildTexture([QUAD], { name: "lights" });
    const last = buildTexture([QUAD], { name: "LIGHTS" });

    expect(findModelTexture([[first, last]], "lights")).toBe(last);
  });

  it("should find nothing when no dictionary has the texture", () => {
    expect(findModelTexture([[buildTexture([QUAD])], []], "glass")).toBeNull();
    expect(findModelTexture([], "glass")).toBeNull();
  });
});

describe("usesTextureLevels", () => {
  it("should hold for a texture with smaller copies whose filter asks for them", () => {
    expect(usesTextureLevels(buildTexture(LEVELS, { filterMode: EFilterMode.MIP_NEAREST }))).toBe(true);
    expect(usesTextureLevels(buildTexture(LEVELS, { filterMode: EFilterMode.MIP_LINEAR }))).toBe(true);
    expect(usesTextureLevels(buildTexture(LEVELS, { filterMode: EFilterMode.LINEAR_MIP_NEAREST }))).toBe(true);
    expect(usesTextureLevels(buildTexture(LEVELS, { filterMode: EFilterMode.LINEAR_MIP_LINEAR }))).toBe(true);
  });

  it("should not hold for a filter that reads the full size alone", () => {
    expect(usesTextureLevels(buildTexture(LEVELS, { filterMode: EFilterMode.NEAREST }))).toBe(false);
    expect(usesTextureLevels(buildTexture(LEVELS, { filterMode: EFilterMode.LINEAR }))).toBe(false);
    expect(usesTextureLevels(buildTexture(LEVELS, { filterMode: 0 }))).toBe(false);
  });

  it("should not hold for a texture with one level", () => {
    expect(usesTextureLevels(buildTexture([QUAD], { filterMode: EFilterMode.LINEAR_MIP_LINEAR }))).toBe(false);
  });
});

describe("sampleTexture", () => {
  it("should read a texel as it is at its center, which lies half a texel in", () => {
    expect(sampleTexture(buildTexture([QUAD]), 0.25, 0.25, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(buildTexture([QUAD]), 0.75, 0.25, 1)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(buildTexture([QUAD]), 0.25, 0.75, 1)).toEqual({ red: 0, green: 255, blue: 0, alpha: 255 });
    expect(sampleTexture(buildTexture([QUAD]), 0.75, 0.75, 1)).toEqual({ red: 0, green: 0, blue: 255, alpha: 255 });
  });

  it("should weigh the four texels around a place by how near each is", () => {
    expect(sampleTexture(buildTexture([QUAD]), 0.5, 0.5, 1)).toEqual({ red: 63.75, green: 63.75, blue: 63.75, alpha: 255 });
    expect(sampleTexture(buildTexture([QUAD]), 0.375, 0.25, 1)).toEqual({ red: 63.75, green: 0, blue: 0, alpha: 255 });
  });

  it("should read a texture that is stored as nearest between its texels, as the game does", () => {
    expect(sampleTexture(buildTexture([QUAD], { filterMode: EFilterMode.NEAREST }), 0.5, 0.25, 1)).toEqual({ red: 127.5, green: 0, blue: 0, alpha: 255 });
  });

  it("should read the nearest texel alone for the mode that blends levels of nearest texels", () => {
    const texture = buildTexture([QUAD], { filterMode: EFilterMode.LINEAR_MIP_NEAREST });

    expect(sampleTexture(texture, 0.49, 0.25, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 0.5, 0.25, 1)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
  });

  it("should read the nearest texel of the full size for a mode the engine does not know", () => {
    expect(sampleTexture(buildTexture(LEVELS, { filterMode: 0 }), 0.3, 0.3, 64)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(buildTexture([QUAD], { filterMode: 9 }), 0.6, 0.1, 1)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
  });

  it("should go around to the other side of a texture that wraps", () => {
    const texture = buildTexture([QUAD]);

    expect(sampleTexture(texture, 0, 0.25, 1)).toEqual({ red: 127.5, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 1.25, 0.25, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, -0.25, 1.75, 1)).toEqual({ red: 0, green: 0, blue: 255, alpha: 255 });
  });

  it("should hold the read at the edge of a texture that is clamped", () => {
    const texture = buildTexture([QUAD], { addressU: EAddressMode.CLAMP, addressV: EAddressMode.CLAMP });

    expect(sampleTexture(texture, 0, 0.25, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 3, 0.25, 1)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 0.75, -2, 1)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 0.75, 5, 1)).toEqual({ red: 0, green: 0, blue: 255, alpha: 255 });
  });

  it("should read a mirrored texture back and forth", () => {
    const texture = buildTexture([QUAD], { addressU: EAddressMode.MIRROR, addressV: EAddressMode.MIRROR });

    expect(sampleTexture(texture, 0, 0.25, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 1.25, 0.25, 1)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 1.75, 0.25, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, -0.25, 0.25, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, -0.75, -0.75, 1)).toEqual({ red: 0, green: 0, blue: 255, alpha: 255 });
  });

  it("should read opaque black past the edge of a texture with a border", () => {
    const texture = buildTexture([buildFlatImage(2, [255, 255, 255, 0])], { addressU: EAddressMode.BORDER, addressV: EAddressMode.BORDER });

    expect(sampleTexture(texture, 0.5, 0.5, 1)).toEqual({ red: 255, green: 255, blue: 255, alpha: 0 });
    expect(sampleTexture(texture, 0, 0.5, 1)).toEqual({ red: 127.5, green: 127.5, blue: 127.5, alpha: 127.5 });
    expect(sampleTexture(texture, 0.5, 1, 1)).toEqual({ red: 127.5, green: 127.5, blue: 127.5, alpha: 127.5 });
    expect(sampleTexture(texture, 2, 2, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
  });

  it("should read a border from the nearest texel too", () => {
    const texture = buildTexture([buildFlatImage(2, [255, 255, 255, 0])], { filterMode: EFilterMode.LINEAR_MIP_NEAREST, addressU: EAddressMode.BORDER });

    expect(sampleTexture(texture, -0.1, 0.5, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 0.1, 0.5, 1)).toEqual({ red: 255, green: 255, blue: 255, alpha: 0 });
  });

  it("should wrap a texture whose address mode is none of the four", () => {
    expect(sampleTexture(buildTexture([QUAD], { addressU: 0, addressV: 9 }), 1.25, 1.25, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
  });

  it("should read the full size alone for a filter without levels, however much the texture is shrunk", () => {
    expect(sampleTexture(buildTexture(LEVELS), 0.5, 0.5, 64)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
  });

  it("should read the level whose texels are nearest to the size of a pixel", () => {
    const texture = buildTexture(LEVELS, { filterMode: EFilterMode.MIP_LINEAR });

    expect(sampleTexture(texture, 0.5, 0.5, 0.25)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 0.5, 0.5, 1)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 0.5, 0.5, 1.4)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 0.5, 0.5, 1.5)).toEqual({ red: 0, green: 255, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 0.5, 0.5, 2)).toEqual({ red: 0, green: 255, blue: 0, alpha: 255 });
    expect(sampleTexture(texture, 0.5, 0.5, 3)).toEqual({ red: 0, green: 0, blue: 255, alpha: 255 });
  });

  it("should read the smallest level when a pixel covers more than the texture has levels for", () => {
    const texture = buildTexture(LEVELS, { filterMode: EFilterMode.MIP_NEAREST });

    expect(sampleTexture(texture, 0.5, 0.5, 1000)).toEqual({ red: 0, green: 0, blue: 255, alpha: 255 });
    expect(sampleTexture(texture, 0.5, 0.5, Number.POSITIVE_INFINITY)).toEqual({ red: 0, green: 0, blue: 255, alpha: 255 });
  });

  it("should blend the two levels around the size of a pixel for the modes that blend levels", () => {
    expect(sampleTexture(buildTexture(LEVELS, { filterMode: EFilterMode.LINEAR_MIP_LINEAR }), 0.5, 0.5, 2 ** 0.5)).toEqual({ red: 127.5, green: 127.5, blue: 0, alpha: 255 });
    expect(sampleTexture(buildTexture(LEVELS, { filterMode: EFilterMode.LINEAR_MIP_NEAREST }), 0.5, 0.5, 2 ** 1.25)).toEqual({ red: 0, green: 191.25, blue: 63.75, alpha: 255 });
    expect(sampleTexture(buildTexture(LEVELS, { filterMode: EFilterMode.LINEAR_MIP_LINEAR }), 0.5, 0.5, 2)).toEqual({ red: 0, green: 255, blue: 0, alpha: 255 });
    expect(sampleTexture(buildTexture(LEVELS, { filterMode: EFilterMode.LINEAR_MIP_LINEAR }), 0.5, 0.5, 64)).toEqual({ red: 0, green: 0, blue: 255, alpha: 255 });
  });

  it("should read the full size when what a pixel covers is not a number", () => {
    expect(sampleTexture(buildTexture(LEVELS, { filterMode: EFilterMode.LINEAR_MIP_LINEAR }), 0.5, 0.5, Number.NaN)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
  });

  it("should give opaque white for a texture with no level", () => {
    expect(sampleTexture(buildTexture([]), 0.5, 0.5, 1)).toEqual({ red: 255, green: 255, blue: 255, alpha: 255 });
  });

  it("should give opaque white for a coordinate that is not a number", () => {
    expect(sampleTexture(buildTexture([QUAD]), Number.NaN, 0.5, 1)).toEqual({ red: 255, green: 255, blue: 255, alpha: 255 });
    expect(sampleTexture(buildTexture([QUAD]), 0.5, Number.POSITIVE_INFINITY, 1)).toEqual({ red: 255, green: 255, blue: 255, alpha: 255 });
  });

  it("should read nothing from a level that holds fewer bytes than its size takes", () => {
    expect(sampleTexture(buildTexture([{ width: 2, height: 2, pixels: new Uint8Array(4).fill(200) }]), 0.75, 0.75, 1)).toEqual({ red: 0, green: 0, blue: 0, alpha: 0 });
  });
});
