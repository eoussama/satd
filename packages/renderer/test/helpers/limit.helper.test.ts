import type { ILimits } from "../../src/types/limits.type.ts";

import { describe, expect, it } from "vitest";

import { ERendererErrorCode } from "../../src/enums/renderer-error-code.enum.ts";
import { checkScreenSize, checkTexture, toLimits } from "../../src/helpers/limit.helper.ts";



/**
 * @description
 * The limits of a context that holds textures of 4096 a side and draws through a viewport as large
 */
const LIMITS: ILimits = { textureSize: 4096, screenWidth: 4096, screenHeight: 4096 };

describe("toLimits", () => {
  it("should let a screen be as large as a texture when the viewport allows as much", () => {
    expect(toLimits(8192, 8192, 8192)).toEqual({ textureSize: 8192, screenWidth: 8192, screenHeight: 8192 });
  });

  it("should hold a screen to the viewport when it is the smaller, each side on its own", () => {
    expect(toLimits(8192, 4096, 2048)).toEqual({ textureSize: 8192, screenWidth: 4096, screenHeight: 2048 });
  });

  it("should hold a screen to a texture when the viewport is the larger", () => {
    expect(toLimits(2048, 32768, 32768)).toEqual({ textureSize: 2048, screenWidth: 2048, screenHeight: 2048 });
  });

  it("should hold a screen to the longest side a surface can have, since it is read back as one", () => {
    expect(toLimits(32768, 32768, 32768)).toEqual({ textureSize: 32768, screenWidth: 16384, screenHeight: 16384 });
  });
});

describe("checkScreenSize", () => {
  it("should accept a screen the context can draw, up to its limits", () => {
    expect(checkScreenSize(1920, 1080, LIMITS)).toBeNull();
    expect(checkScreenSize(1, 1, LIMITS)).toBeNull();
    expect(checkScreenSize(4096, 4096, LIMITS)).toBeNull();
  });

  it("should refuse a side that is not a whole number from 1 up", () => {
    for (const [width, height] of [[0, 448], [640, 0], [-640, 448], [640.5, 448], [640, Number.NaN], [Number.POSITIVE_INFINITY, 448]] as const) {
      expect(checkScreenSize(width, height, LIMITS)?.code).toBe(ERendererErrorCode.INVALID_SIZE);
    }
  });

  it("should refuse a screen that is wider or taller than the context draws to", () => {
    expect(checkScreenSize(4097, 1080, LIMITS)?.code).toBe(ERendererErrorCode.SCREEN_TOO_LARGE);
    expect(checkScreenSize(1920, 4097, LIMITS)?.code).toBe(ERendererErrorCode.SCREEN_TOO_LARGE);
    expect(checkScreenSize(3840, 2160, { textureSize: 4096, screenWidth: 4096, screenHeight: 2048 })?.code).toBe(ERendererErrorCode.SCREEN_TOO_LARGE);
  });

  it("should say the size that was asked for and the one the context allows", () => {
    expect(checkScreenSize(7680, 4320, LIMITS)?.message).toBe("A screen of 7680 by 4320 is larger than this context draws to, which is 4096 by 4096");
    expect(checkScreenSize(0, 448, LIMITS)?.message).toBe("A screen cannot be 0 by 448: each side is a whole number from 1 up");
  });
});

describe("checkTexture", () => {
  it("should accept a texture that holds the bytes its size takes, or more", () => {
    expect(checkTexture(512, 512, 512 * 512, 1, LIMITS)).toBeNull();
    expect(checkTexture(8, 8, 256, 4, LIMITS)).toBeNull();
    expect(checkTexture(8, 8, 300, 4, LIMITS)).toBeNull();
    expect(checkTexture(4096, 1, 4096, 1, LIMITS)).toBeNull();
  });

  it("should refuse a side that is not a whole number from 1 up", () => {
    for (const [width, height] of [[0, 8], [8, 0], [-8, 8], [8, 2.5], [Number.NaN, 8]] as const) {
      expect(checkTexture(width, height, 1024, 4, LIMITS)?.code).toBe(ERendererErrorCode.INVALID_TEXTURE);
    }
  });

  it("should refuse a texture that holds fewer bytes than its size takes", () => {
    const error = checkTexture(8, 8, 255, 4, LIMITS);

    expect(error?.code).toBe(ERendererErrorCode.INVALID_TEXTURE);
    expect(error?.message).toBe("A texture of 8 by 8 takes 256 bytes, and 255 are there");
  });

  it("should refuse a texture with a side longer than the context holds", () => {
    expect(checkTexture(4097, 8, 4097 * 8, 1, LIMITS)?.code).toBe(ERendererErrorCode.TEXTURE_TOO_LARGE);
    expect(checkTexture(8, 4097, 4097 * 8, 1, LIMITS)?.code).toBe(ERendererErrorCode.TEXTURE_TOO_LARGE);
    expect(checkTexture(8192, 8192, 8192 * 8192, 1, LIMITS)?.message).toBe("A texture of 8192 by 8192 is larger than this context holds, which is 4096 a side");
  });
});
