import type { IGlyphCommand, IScreen, TCommand } from "@satd/layout";

import type { IHudText } from "../../src/index.ts";

import { ECommandKind } from "@satd/layout";
import { EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";
import { createClock, createMoney, createStars, formatMoney, HUD_FONT_DATA, layoutHudText } from "../../src/index.ts";
import { GAME_ROWS } from "../tables/game.table.ts";



/**
 * @description
 * Lay a text of the HUD out and give the glyphs of the text itself, without those of its outline, which are painted before
 *
 * @param text - The text
 * @param screen - The screen
 * @returns The glyphs, from left to right
 */
function layoutLetters(text: IHudText, screen: IScreen): Array<IGlyphCommand> {
  const isGlyph = (command: TCommand): command is IGlyphCommand => command.kind === ECommandKind.GLYPH;

  return layoutHudText(text, HUD_FONT_DATA, screen).filter(isGlyph).slice(-text.textdraw.text.length);
}

describe("the money", () => {
  it("should be written with eight digits, and with seven after a sign below zero", () => {
    expect(formatMoney(48000)).toBe("$00048000");
    expect(formatMoney(0)).toBe("$00000000");
    expect(formatMoney(-250)).toBe("-$0000250");
    expect(formatMoney(1234567890)).toBe("$1234567890");
  });

  it("should be printed in the game's green in font 3, and in red below zero", () => {
    const screen = { width: 1920, height: 1080 };

    expect(createMoney(screen, 5).textdraw).toMatchObject({ color: 0x36682CFF, font: EFont.PRICEDOWN, alignment: EAlignment.RIGHT, outline: 2, proportional: false });
    expect(createMoney(screen, -5).textdraw.color).toBe(0xB4191DFF);
  });

  it.each(GAME_ROWS)("should have its nine characters where the rules put them on $screen.width by $screen.height", ({ screen, money }) => {
    const letters = layoutLetters(createMoney(screen, 48000), screen);

    expect(letters).toHaveLength(9);

    letters.forEach(({ rectangle }, index) => {
      expect(rectangle.left).toBeCloseTo(money.left + index * 12.1 * screen.width / 640, 2);
      expect(rectangle.top).toBeCloseTo(money.top, 3);
      expect(rectangle.right - rectangle.left).toBeCloseTo(17.6 * screen.width / 640, 2);
    });
  });
});

describe("the clock", () => {
  it.each(GAME_ROWS)("should have its five characters where the rules put them on $screen.width by $screen.height", ({ screen, clock }) => {
    const text = createClock(screen, { hours: 9, minutes: 5 });
    const letters = layoutLetters(text, screen);

    expect(text.textdraw.text).toBe("09:05");
    expect(letters).toHaveLength(5);
    expect(letters[0]?.rectangle.left).toBeCloseTo(clock.left, 2);
    expect(letters[4]?.rectangle.left).toBeCloseTo(clock.left + 4 * 12.1 * screen.width / 640, 2);
    expect(letters[0]?.rectangle.top).toBeCloseTo(clock.top, 3);
  });
});

describe("the wanted stars", () => {
  it.each(GAME_ROWS)("should end where the rules have them end on $screen.width by $screen.height", ({ screen, stars }) => {
    const placed = createStars(screen, 2);

    stars.forEach(([right, lit, dark], index) => {
      expect(placed[index]?.anchor.x).toBeCloseTo(right, 3);
      expect(placed[index]?.anchor.y).toBeCloseTo(index < 2 ? lit : dark, 3);
    });
  });

  it("should fill from the right, with the dark ones larger, without an outline and half see-through", () => {
    const stars = createStars({ width: 1920, height: 1080 }, 2);

    expect(stars.map(({ textdraw }) => textdraw.outline)).toEqual([1, 1, 0, 0, 0, 0]);
    expect(stars[1]?.textdraw).toMatchObject({ text: "]", font: EFont.GOTHIC, color: 0x906210FF });
    expect(stars[2]?.textdraw).toMatchObject({ color: 0x000000B2, letterSize: { x: Math.fround(0.726), y: Math.fround(2.904) } });
  });

  it("should not be there at all for a player who is not wanted", () => {
    expect(createStars({ width: 1920, height: 1080 }, 0)).toEqual([]);
  });

  it("should have each copy of its outline painted before the star", () => {
    const [star] = createStars({ width: 1920, height: 1080 }, 1);
    const commands = star === undefined ? [] : layoutHudText(star, HUD_FONT_DATA, { width: 1920, height: 1080 });

    expect(commands).toHaveLength(9);
    expect(commands.map(({ color }) => color)).toEqual([...Array.from({ length: 8 }).fill(0x000000FF), 0x906210FF]);
  });
});

describe("a text of the HUD", () => {
  it("should be nothing for what is no text to the game", () => {
    const text = createMoney({ width: 1920, height: 1080 }, 5);

    expect(layoutHudText({ ...text, textdraw: { ...text.textdraw, font: EFont.SPRITE } }, HUD_FONT_DATA, { width: 1920, height: 1080 })).toEqual([]);
  });
});
