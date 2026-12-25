import { describe, expect, it } from "vitest";

import {
  CUBE_MAP_FACES,
  MAX_TEXTURE_SIZE,
  PALETTE_4_SIZE,
  PALETTE_8_SIZE,
  PIXEL_FORMAT_MASK,
  RASTER_FORMAT_MASK,
  TEXTURE_HEADER_SIZE,
  TEXTURE_NAME_SIZE,
  TEXTURE_PLATFORM,
} from "../../src/consts/texture.const.ts";



describe("the texture constants", () => {
  it("should give a texture a header of 88 bytes, of which each name takes 32", () => {
    expect(TEXTURE_HEADER_SIZE).toBe(88);
    expect(TEXTURE_NAME_SIZE).toBe(32);
  });

  it("should ask for the platform of the PC game, Direct3D 9", () => {
    expect(TEXTURE_PLATFORM).toBe(9);
  });

  it("should let a texture be as long on a side as a graphics card takes", () => {
    expect(MAX_TEXTURE_SIZE).toBe(16384);
  });

  it("should give a cube map six faces", () => {
    expect(CUBE_MAP_FACES).toBe(6);
  });

  it("should keep the second lowest byte of a raster format, and find the pixel format in its low half", () => {
    expect(RASTER_FORMAT_MASK).toBe(0xFF00);
    expect(PIXEL_FORMAT_MASK).toBe(0x0F00);
  });

  it("should give an 8-bit palette 256 colors of 4 bytes", () => {
    expect(PALETTE_8_SIZE).toBe(256 * 4);
  });

  it("should give a 4-bit palette the 32 colors of 4 bytes the game writes", () => {
    expect(PALETTE_4_SIZE).toBe(32 * 4);
  });
});
