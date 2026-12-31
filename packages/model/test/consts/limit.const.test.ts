import { describe, expect, it } from "vitest";

import {
  MAX_GLOBAL_TEXTDRAWS,
  MAX_KEY_TOKEN_TEXT_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PALETTE_COLORS,
  MAX_PALETTES,
  MAX_PLAYER_TEXTDRAWS,
  MAX_SPRITE_LIBRARY_LENGTH,
  MAX_SPRITE_TEXT_LENGTH,
  MAX_TEXT_LENGTH,
  MAX_TEXTURES,
  MAX_TILDE_CODE_LENGTH,
} from "../../src/consts/limit.const.ts";



describe("the limits", () => {
  it("should hold as many TextDraws as a server does", () => {
    expect(MAX_GLOBAL_TEXTDRAWS).toBe(2048);
    expect(MAX_PLAYER_TEXTDRAWS).toBe(256);
  });

  it("should stop a name at the 31 characters the compiler keeps of one", () => {
    expect(MAX_NAME_LENGTH).toBe(31);
  });

  it("should stop a text one byte short of the 800 the game refuses", () => {
    expect(MAX_TEXT_LENGTH).toBe(799);
  });

  it("should stop a tilde pair and a text with a key token where the game does", () => {
    expect(MAX_TILDE_CODE_LENGTH).toBe(23);
    expect(MAX_KEY_TOKEN_TEXT_LENGTH).toBe(255);
  });

  it("should stop a sprite's text one character short of the 64 the game refuses", () => {
    expect(MAX_SPRITE_TEXT_LENGTH).toBe(63);
    expect(MAX_SPRITE_LIBRARY_LENGTH).toBe(10);
  });

  it("should hold as many textures as the game does for sprites and model previews", () => {
    expect(MAX_TEXTURES).toBe(200);
  });

  it("should hold more palettes and colors than a screen needs, and no more than are looked through at once", () => {
    expect(MAX_PALETTES).toBe(64);
    expect(MAX_PALETTE_COLORS).toBe(256);
  });
});
