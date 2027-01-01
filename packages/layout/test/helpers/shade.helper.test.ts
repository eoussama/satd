import type { TColor } from "@satd/model";

import type { ITextShade } from "../../src/types/text-shade.type.ts";

import { describe, expect, it } from "vitest";

import { ETextColor } from "../../src/enums/text-color.enum.ts";
import { findNearestShade, findShade, getNextShade, getShadeDistance, isSameShade, listShades, toLighter, toShadeColor, writeShade } from "../../src/helpers/shade.helper.ts";



/**
 * @description
 * Write the color of each shade of one of the game's colors as hexadecimal digits, without the alpha
 *
 * @param shades - The shades
 * @returns The colors
 */
function write(shades: ReadonlyArray<ITextShade>): string {
  return shades.map(shade => (toShadeColor(shade) >>> 8).toString(16).padStart(6, "0")).join(" ");
}

describe("the shades of the colors of a text", () => {
  it("should be the color itself and what it comes to until it is no longer told from white, or is a shade of another", () => {
    expect(write(listShades(ETextColor.RED))).toBe("b4191d ff252b ff3740 ff5260 ff7b90 ffb8d8");
    expect(write(listShades(ETextColor.GREEN))).toBe("36682c 519c42 79ea63 b5ff94");
    expect(write(listShades(ETextColor.BLUE))).toBe("323c7f 4b5abe 7087ff a8caff fcffff");
    expect(write(listShades(ETextColor.YELLOW))).toBe("e2c063 ffff94 ffffde");
    expect(write(listShades(ETextColor.PURPLE))).toBe("a86efc fca5ff fff7ff");
  });

  it("should have pure white for white, and none that is lighter for black", () => {
    expect(write(listShades(ETextColor.WHITE))).toBe("e1e1e1 ffffff");
    expect(write(listShades(ETextColor.BLACK))).toBe("000000");
  });

  it("should be written as the token of the color and one for each time it is lighter", () => {
    expect(writeShade({ color: ETextColor.YELLOW, lighter: 0 })).toBe("~y~");
    expect(writeShade({ color: ETextColor.RED, lighter: 2 })).toBe("~r~~h~~h~");
  });
});

describe("toLighter", () => {
  it("should be what the lighter token does, and leave the alpha", () => {
    expect(toLighter(0xB4191D80)).toBe(0xFF252B80);
    expect(toLighter(0x000000FF)).toBe(0x000000FF);
    expect(toLighter(0xFFFFFFFF)).toBe(0xFFFFFFFF);
  });
});

describe("isSameShade", () => {
  it("should go by red, green and blue, and not by the alpha", () => {
    expect(isSameShade(0xB4191DFF, 0xB4191D00)).toBe(true);
    expect(isSameShade(0xB4191DFF, 0xB4191EFF)).toBe(false);
  });
});

describe("findShade", () => {
  it("should find the color a token writes, whatever the alpha", () => {
    expect(findShade(0xE1E1E100)).toEqual({ color: ETextColor.WHITE, lighter: 0 });
    expect(findShade(0xFFFFFFFF)).toEqual({ color: ETextColor.WHITE, lighter: 1 });
    expect(findShade(0x000000FF)).toEqual({ color: ETextColor.BLACK, lighter: 0 });
    expect(findShade(0xFF5260FF)).toEqual({ color: ETextColor.RED, lighter: 3 });
  });

  it("should take the one with fewer tokens where two are the same color", () => {
    expect(findShade(0xFFFFDEFF)).toEqual({ color: ETextColor.YELLOW, lighter: 2 });
  });

  it("should find none for a color no token can write", () => {
    expect(findShade(0xF2C14EFF)).toBeNull();
    expect(findShade(0xE1E1E0FF)).toBeNull();
  });

  it("should find every shade again, and no other for its color", () => {
    for (const shade of Object.values(ETextColor).flatMap(listShades)) {
      expect(findShade(toShadeColor(shade))).toBe(shade);
    }
  });
});

describe("findNearestShade", () => {
  it.each<readonly [name: string, color: TColor, tokens: string]>([
    ["a gold", 0xF2C14EFF, "~y~"],
    ["an orange", 0xFF8800FF, "~y~"],
    ["a red orange", 0xFF5500FF, "~r~~h~"],
    ["a light gray", 0xC0C0C0FF, "~w~"],
    ["a gray in the middle", 0x808080FF, "~w~"],
    ["a dark gray", 0x404040FF, "~l~"],
    ["a dark navy", 0x161D2EFF, "~l~"],
    ["a cream", 0xFFFFF0FF, "~w~~h~"],
    ["a brown", 0x8B4513FF, "~r~"],
    ["a sky blue", 0x3B82F6FF, "~b~~h~~h~"],
    ["a pale blue", 0xA9C4E4FF, "~b~~h~~h~~h~"],
    ["a pink", 0xFF69B4FF, "~r~~h~~h~~h~~h~"],
    ["a grass green", 0x33AA33FF, "~g~~h~"],
    ["a magenta", 0xFF00FFFF, "~p~"],
  ])("should be for %s what somebody would call it", (_, color, tokens) => {
    expect(writeShade(findNearestShade(color))).toBe(tokens);
  });

  it("should be the very color where a token writes it", () => {
    expect(findNearestShade(0xFFB8D8FF)).toEqual({ color: ETextColor.RED, lighter: 5 });
  });
});

describe("getShadeDistance", () => {
  it("should be 0 for one color, 1 from black to white, and the same both ways", () => {
    expect(getShadeDistance(0x123456FF, 0x12345600)).toBe(0);
    expect(getShadeDistance(0x000000FF, 0xFFFFFFFF)).toBeCloseTo(1, 3);
    expect(getShadeDistance(0xB4191DFF, 0x36682CFF)).toBe(getShadeDistance(0x36682CFF, 0xB4191DFF));
  });

  it("should have another hue further off than another lightness", () => {
    expect(getShadeDistance(0x808080FF, 0x519C42FF)).toBeGreaterThan(getShadeDistance(0x808080FF, 0xE1E1E1FF));
  });
});

describe("getNextShade", () => {
  it("should be the color itself for a part that has another or several", () => {
    expect(getNextShade(ETextColor.RED, null)).toEqual({ color: ETextColor.RED, lighter: 0 });
    expect(getNextShade(ETextColor.RED, 0xE2C063FF)).toEqual({ color: ETextColor.RED, lighter: 0 });
  });

  it("should be lighter each time, and start over after the last", () => {
    let color: TColor = toShadeColor(getNextShade(ETextColor.YELLOW, null));
    const seen = [color];

    for (let count = 0; count < 3; count++) {
      color = toShadeColor(getNextShade(ETextColor.YELLOW, color));
      seen.push(color);
    }

    expect(seen).toEqual([0xE2C063FF, 0xFFFF94FF, 0xFFFFDEFF, 0xE2C063FF]);
  });

  it("should start over from the lightest green, and never come to a yellow", () => {
    expect(getNextShade(ETextColor.GREEN, 0xB5FF94FF)).toEqual({ color: ETextColor.GREEN, lighter: 0 });
  });

  it("should go from white to pure white and back, and leave black black", () => {
    expect(getNextShade(ETextColor.WHITE, 0xE1E1E1FF)).toEqual({ color: ETextColor.WHITE, lighter: 1 });
    expect(getNextShade(ETextColor.WHITE, 0xFFFFFFFF)).toEqual({ color: ETextColor.WHITE, lighter: 0 });
    expect(getNextShade(ETextColor.BLACK, 0x000000FF)).toEqual({ color: ETextColor.BLACK, lighter: 0 });
  });
});
