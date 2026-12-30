import type { ISurface } from "@satd/raster";

import type { TLetterSize } from "../../src/index.ts";

import { describe, expect, it } from "vitest";
import { getChatFont, getKillsFont, LETTERS, placeLine, readLetter, writeLines } from "../../src/index.ts";
import { HARD_TEXTS_SEEN, LETTER_STARTS_SEEN } from "../tables/picture.table.ts";



/**
 * @description
 * The font of the chat at 1920 by 1080
 */
const FONT = getChatFont({ width: 1920, height: 1080 });

/**
 * @description
 * Read a pixel of a surface
 *
 * @param surface - The surface
 * @param x - Its column
 * @param y - Its row
 * @returns Its red, green, blue and alpha, the colors multiplied by the alpha
 */
function readPixel(surface: ISurface, x: number, y: number): Array<number> {
  return Array.from(surface.pixels.slice((y * surface.width + x) * 4, (y * surface.width + x) * 4 + 4));
}

describe("the letters of the client's interface", () => {
  it("should be there for every character from the space to the tilde, at every size, whole", () => {
    for (const [size, letters] of Object.entries(LETTERS)) {
      expect(letters).toHaveLength(95);

      for (const character of Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index))) {
        const letter = readLetter(character, Number(size) as TLetterSize);

        expect(letter === null || letter.coverage.length % letter.width === 0).toBe(true);
        expect(letter === null || letter.coverage.every(covered => covered >= 0 && covered <= 16)).toBe(true);
        expect(letter === null).toBe(character === " ");
      }
    }
  });

  it("should be as tall as the pictures of the game have them: a capital, a small one, and how far one reaches under the baseline", () => {
    const heights = ([17, 15, 13, 11] as const).map((size) => {
      const [capital, small, low] = [readLetter("H", size), readLetter("x", size), readLetter("p", size)];

      return [capital?.rise, small?.rise, (low?.coverage.length ?? 0) / (low?.width ?? 1) - (low?.rise ?? 0)];
    });

    expect(heights).toEqual([[12, 9, 3], [11, 8, 3], [10, 7, 3], [8, 6, 2]]);
  });

  it.each(LETTER_STARTS_SEEN)("should have %s start where the pictures of the game have it at 11 pixels to the em", (character, left) => {
    expect(readLetter(character, 11)?.left).toBe(left);
  });

  it.each(HARD_TEXTS_SEEN)("should have every pixel of \"$text\" where a picture of the game has it at the smallest size", ({ rows, text }) => {
    // The names over players, which these are of, cut what a pair moves by, as the chat does.
    const font = { ...getKillsFont({ width: 800, height: 600 }), roundsPairs: false };
    const line = placeLine([{ text, color: 0xFFFFFFFF }], 0, 0, font);
    const area = { left: 0, top: 3, width: line.end, height: rows.length };
    const surface = writeLines(area, [line], font, 0);
    const read = Array.from({ length: rows.length }, (_, y) => Array.from({ length: line.end }, (_, x) => readPixel(surface, x, y)[0] === 255 ? "#" : ".").join(""));

    expect(read).toEqual(rows.map(runs => Array.from({ length: line.end }, (_, x) => runs.some(([start, length]) => x >= start && x < start + length) ? "#" : ".").join("")));
  });

  it("should be hard at the edge at the smallest size", () => {
    expect(new Set(Array.from("Player", character => readLetter(character, 10)?.coverage ?? []).flat())).toEqual(new Set([0, 16]));
  });

  it("should not be there for any other character", () => {
    expect(readLetter("é", 17)).toBeNull();
    expect(readLetter("", 17)).toBeNull();
  });
});

describe("a line of the client's interface", () => {
  const area = { left: 40, top: 8, width: 30, height: 24 };

  it("should have its letters in their color over an outline, on the pixels they stand on", () => {
    const surface = writeLines(area, [placeLine([{ text: "l", color: 0xFF8000FF }], 45, 10, FONT)], FONT, 2);
    const letter = readLetter("l", 17);
    const [column, row] = [45 + (letter?.left ?? 0) - 40, 10 + 15 - (letter?.rise ?? 0) - 8];

    expect(readPixel(surface, column + 1, row + 5)).toEqual([255, 128, 0, 255]);
    expect(readPixel(surface, column + 1, row - 2)).toEqual([0, 0, 0, 255]);
    expect(readPixel(surface, column + 1, row - 3)).toEqual([0, 0, 0, 0]);
  });

  it("should hide what lies behind by the sum of the squares of what its letters and their copies cover", () => {
    const surface = writeLines(area, [placeLine([{ text: "o", color: 0xFFFFFFFF }], 45, 10, FONT)], FONT, 0);
    const letter = readLetter("o", 17);
    const index = letter?.coverage.findIndex(covered => covered > 0 && covered < 16) ?? 0;
    const covered = [0, 77, 104, 124, 140, 154, 167, 178, 189, 199, 208, 217, 225, 233, 240, 248, 255][letter?.coverage[index] ?? 0] ?? 0;
    const width = letter?.width ?? 1;
    const pixel = readPixel(surface, 45 + (letter?.left ?? 0) + index % width - 40, 10 + 15 - (letter?.rise ?? 0) + Math.floor(index / width) - 8);
    const alpha = (covered / 255) ** 2;

    expect(pixel).toEqual([...Array.from({ length: 3 }).fill(Math.round(255 * covered / 255 * alpha)), Math.round(alpha * 255)]);
  });

  it("should leave out what lies past the part of the screen that is asked for", () => {
    const line = placeLine([{ text: "Wide words", color: 0xFFFFFFFF }], 45, 10, FONT);

    expect(writeLines({ left: 60, top: 14, width: 4, height: 3 }, [line], FONT, 2).pixels).toHaveLength(48);
    expect(writeLines({ left: 500, top: 500, width: 4, height: 3 }, [line], FONT, 2).pixels.every(value => value === 0)).toBe(true);
  });
});
