import { describe, expect, it } from "vitest";

import { CHAT_FONTS, getAdvanceOf, getChatFont, getKillsFont, KILLS_FONTS, LONGEST_NAME, measureText } from "../../src/index.ts";
import { CLIENT_ROWS, SAMPLE_LINE } from "../tables/client.table.ts";
import { CHAT_STEPS, PAIRS_SEEN } from "../tables/picture.table.ts";



/**
 * @description
 * The fonts of the client's interface, the largest first
 */
const [LARGE, MIDDLE, SMALL, TINY] = CHAT_FONTS.map(([, font]) => font);

describe("the fonts of the client's interface", () => {
  it.each(CLIENT_ROWS)("should have the size the rules give on $screen.width by $screen.height", ({ screen, chat, kills }) => {
    expect(getChatFont(screen).size).toBe(chat.size);
    expect(getChatFont(screen).line + 1).toBe(chat.step);
    expect(getKillsFont(screen).size).toBe(kills.size);
  });

  it.each(CHAT_STEPS)("should have lines as far apart as the pictures of the game do on %o", (screen, step) => {
    expect(getChatFont(screen).line + 1).toBe(step);
  });

  it("should go by the width of the screen and never by its height", () => {
    expect(getChatFont({ width: 1600, height: 100 }).size).toBe(17);
    expect(getChatFont({ width: 1599, height: 5000 }).size).toBe(15);
    expect(getChatFont({ width: 1399, height: 5000 }).size).toBe(13);
    expect(getChatFont({ width: 1023, height: 5000 }).size).toBe(11);
  });

  it("should be the smallest one for a screen that is narrower than any", () => {
    expect(getChatFont({ width: -1, height: 1 }).size).toBe(11);
  });
});

describe("the width of a text", () => {
  it("should end a line of 72 characters on the pixel the rules have it end on", () => {
    const ends = new Map(CLIENT_ROWS.map(({ chat }) => [chat.size, chat.end]));

    for (const font of [LARGE, MIDDLE, SMALL, TINY]) {
      expect(font === undefined ? null : 45 + measureText(SAMPLE_LINE, font).width).toBe(ends.get(font?.size ?? 0));
    }
  });

  it("should give the longest name the room the list of kills has for it", () => {
    expect(KILLS_FONTS.map(([, font]) => measureText(LONGEST_NAME, font).width)).toEqual([156, 150]);
  });

  it("should round the way each letter moves the pen to whole pixels, with what the hints of the font add", () => {
    expect(LARGE === undefined ? [] : ["W", "i", "a", "A"].map(character => getAdvanceOf(character, LARGE))).toEqual([17, 4, 9, 11]);
  });

  it("should take a character it has no width of for one as wide as a digit", () => {
    expect(LARGE === undefined ? null : getAdvanceOf("é", LARGE)).toBe(LARGE === undefined ? null : getAdvanceOf("0", LARGE));
  });

  it("should stand the pairs nearer that the font has nearer, from the size on where that comes to a pixel", () => {
    const pairs = ["Yo", "AVA", "P."];

    expect([LARGE, MIDDLE, SMALL, TINY].map(font => pairs.map(pair => font === undefined ? null : measureText(pair, font).width))).toEqual([[19, 31, 14], [18, 25, 13], [16, 27, 12], [14, 24, 9]]);
  });

  it.each(PAIRS_SEEN)("should stand $pair nearer by $nearer pixels at $size to the em, as the pictures of the game do (in the list of kills: $inKills)", ({ size, inKills, pair, nearer }) => {
    const [, font] = (inKills ? KILLS_FONTS : CHAT_FONTS).find(([, { size: other }]) => other === size)!;

    expect(Array.from(pair, character => getAdvanceOf(character, font)).reduce((sum, width) => sum + width) - measureText(pair, font).width).toBe(nearer);
  });

  it("should have every pen on a whole pixel, and none for nothing", () => {
    expect(LARGE === undefined ? null : measureText("ab c", LARGE)).toEqual({ pens: [0, 9, 19, 24], width: 33 });
    expect(LARGE === undefined ? null : measureText("", LARGE)).toEqual({ pens: [], width: 0 });
  });
});
