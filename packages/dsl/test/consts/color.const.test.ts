import { describe, expect, it } from "vitest";

import { COLOR_NAMES } from "../../src/consts/color.const.ts";



describe("the color names", () => {
  it("should be the 148 named colors of CSS and transparent", () => {
    expect(Object.keys(COLOR_NAMES)).toHaveLength(149);
  });

  it("should be written in lower case letters only", () => {
    for (const name of Object.keys(COLOR_NAMES)) {
      expect(name).toMatch(/^[a-z]+$/);
    }
  });

  it("should give every color but transparent an alpha of FF", () => {
    for (const [name, color] of Object.entries(COLOR_NAMES)) {
      expect(color & 0xFF, name).toBe(name === "transparent" ? 0 : 0xFF);
      expect(Number.isInteger(color) && color >= 0 && color <= 0xFFFFFFFF, name).toBe(true);
    }
  });

  it("should hold the colors of CSS, not the game's", () => {
    expect(COLOR_NAMES.red).toBe(0xFF0000FF);
    expect(COLOR_NAMES.white).toBe(0xFFFFFFFF);
    expect(COLOR_NAMES.black).toBe(0x000000FF);
    expect(COLOR_NAMES.gold).toBe(0xFFD700FF);
    expect(COLOR_NAMES.rebeccapurple).toBe(0x663399FF);
    expect(COLOR_NAMES.transparent).toBe(0x00000000);
  });

  it("should have both spellings of gray", () => {
    expect(COLOR_NAMES.gray).toBe(0x808080FF);
    expect(COLOR_NAMES.grey).toBe(COLOR_NAMES.gray);
    expect(COLOR_NAMES.darkslategrey).toBe(COLOR_NAMES.darkslategray);
    expect(COLOR_NAMES.lightgrey).toBe(COLOR_NAMES.lightgray);
  });

  it("should give two names to aqua and to fuchsia, as CSS does", () => {
    expect(COLOR_NAMES.cyan).toBe(COLOR_NAMES.aqua);
    expect(COLOR_NAMES.magenta).toBe(COLOR_NAMES.fuchsia);
  });
});
