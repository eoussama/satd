import type { TNullable } from "@eoussama/core";

import type { IChatLine, IHudPicture, IKill } from "../../src/index.ts";

import { describe, expect, it } from "vitest";
import { EHudPart, layoutKills, paintChat, paintKills } from "../../src/index.ts";



/**
 * @description
 * The screen everything here is painted for
 */
const SCREEN = { width: 1920, height: 1080 };

/**
 * @description
 * A line of the server
 */
const LINE: IChatLine = { author: null, words: [{ text: "Welcome", color: 0xFFFFFFFF }] };

/**
 * @description
 * A kill of one player by another
 */
const KILL: IKill = { killer: { text: "First", color: 0xFF0000FF }, victim: { text: "Second", color: 0x00FF00FF } };

/**
 * @description
 * Read a pixel of the screen out of a picture
 *
 * @param picture - The picture
 * @param x - The column of the screen
 * @param y - The row of the screen
 * @returns Its red, green, blue and alpha
 */
function readPixel(picture: TNullable<IHudPicture>, x: number, y: number): Array<number> {
  const { left = 0, top = 0, surface } = picture ?? {};
  const place = ((y - top) * (surface?.width ?? 0) + x - left) * 4;

  return Array.from(surface?.pixels.slice(place, place + 4) ?? []);
}

describe("the picture of the chat", () => {
  it("should be as large as its lines with their outline", () => {
    const picture = paintChat(SCREEN, [LINE], 10, false);

    expect(picture).toMatchObject({ part: EHudPart.CHAT, left: 42, top: 188 });
    expect(picture?.surface.height).toBeLessThan(26);
    expect(picture?.surface.pixels.includes(255)).toBe(true);
  });

  it("should have the line a player types in under it, a little see-through, once they type", () => {
    const picture = paintChat(SCREEN, [LINE], 10, true);

    expect(picture).toMatchObject({ left: 10, top: 40, surface: { width: 830, height: 234 } });
    expect(readPixel(picture, 40, 252)).toEqual([242, 242, 242, 255]);
    expect(readPixel(picture, 400, 252)).toEqual([5, 5, 5, 240].map(value => Math.round(value === 240 ? 240 : value * 240 / 255)));
    expect(readPixel(picture, 50, 252)).toEqual([150, 150, 150, 255]);
    expect(readPixel(picture, 20, 155)).toEqual([185, 34, 40, 255]);
    expect(readPixel(picture, 20, 100)).toEqual([0, 0, 0, 255]);
  });

  it("should not be there without a line", () => {
    expect(paintChat(SCREEN, [], 10, false)).toBeNull();
  });
});

describe("the picture of the list of kills", () => {
  it("should have a gun on the black square of each kill", () => {
    const picture = paintKills(SCREEN, [KILL]);
    const [row] = layoutKills(SCREEN, [KILL]).rows;
    const { left, top, bottom } = row?.square ?? { left: 0, top: 0, bottom: 0 };

    expect(picture?.part).toBe(EHudPart.KILLS);
    expect(readPixel(picture, left + 11, top + 2)).toEqual([0, 0, 0, 255]);
    expect(readPixel(picture, left + 11, top + 9)).toEqual([242, 242, 242, 255]);
    expect(readPixel(picture, left, top)[3]).toBeLessThan(128);
    expect(readPixel(picture, left + 11, bottom - 1)).toEqual([0, 0, 0, 255]);
  });

  it("should not be there without a kill", () => {
    expect(paintKills(SCREEN, [])).toBeNull();
  });
});
