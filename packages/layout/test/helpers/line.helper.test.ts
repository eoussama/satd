import type { IFontData } from "@satd/fonts";
import type { TColor, TTextDrawInit } from "@satd/model";

import type { IFontBuffer } from "../../src/types/font-buffer.type.ts";
import type { IFontState } from "../../src/types/font-state.type.ts";
import type { TKeyNames } from "../../src/types/key-names.type.ts";
import type { ILineSpan } from "../../src/types/line-span.type.ts";
import type { ILine } from "../../src/types/line.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet, encodeText, TILDE_BYTE } from "@satd/fonts";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EMPTY_FONT_BUFFER } from "../../src/consts/buffer.const.ts";
import { getAdvance, toFontState } from "../../src/helpers/font-state.helper.ts";
import { insertKeyNames } from "../../src/helpers/key.helper.ts";
import { breakLines, getLinePitch, measurePiece } from "../../src/helpers/line.helper.ts";
import { toTextPosition } from "../../src/helpers/screen.helper.ts";
import { parseToken } from "../../src/helpers/token.helper.ts";
import { createRandom, FONT_DATA, pick, randomText, randomTextDraw, SCREENS } from "../builders/random.builder.ts";



/**
 * @description
 * A line as the tests compare it: its bytes read back as a text, and the rest as it is
 */
interface IBrokenLine {

  /**
   * @description
   * The bytes of the line, as a text
   */
  readonly text: string;

  /**
   * @description
   * The left end of the line, in pixels
   */
  readonly x: number;

  /**
   * @description
   * The top of the line, in pixels
   */
  readonly y: number;

  /**
   * @description
   * What the game measured for the line, in pixels
   */
  readonly width: number;

  /**
   * @description
   * The color the line starts in
   */
  readonly color: TColor;
}

/**
 * @description
 * A screen the size of the canvas. With a letter size of 1 by 1 the scale across is 1 and the pitch is 9,
 * so every number of a layout can be worked out by hand.
 */
const CANVAS: IScreen = { width: 640, height: 448 };

/**
 * @description
 * The screen most of the worked examples of the reference are on
 */
const FULL_HD: IScreen = { width: 1920, height: 1080 };

/**
 * @description
 * The color a TextDraw has unless a test gives it another
 */
const GRAY: TColor = 0xE1E1E1FF;

/**
 * @description
 * Font data with made-up widths, which are nothing like the game's.
 * In the second table, which font 1 reads: a space is 6, and A, B, C, D and E are 19, 24, 10, 15 and 20.
 */
const DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 23 + 4), unproportional: 26, replacementSpace: 9 },
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 19 + 6), unproportional: 21, replacementSpace: 14 },
  ],
};

/**
 * @description
 * The widths of the second table that the reference quotes in its examples, each under its slot:
 * those of a space and of the letters of Hello World
 */
const QUOTED_WIDTHS: ReadonlyMap<number, number> = new Map([[0, 15], [40, 22], [69, 19], [76, 9], [79, 21], [55, 31], [82, 15], [68, 20]]);

/**
 * @description
 * The made-up font data, with the quoted widths in place
 */
const QUOTED: IFontData = {
  tables: [
    DATA.tables[0],
    { ...DATA.tables[1], widths: DATA.tables[1].widths.map((width, slot) => QUOTED_WIDTHS.get(slot) ?? width) },
  ],
};

/**
 * @description
 * What the examples of the reference share: the default letter size, on the screen they are worked out for
 */
const EXAMPLE: Partial<TTextDrawInit> = { letterSize: { x: 0.48, y: 1.12 } };

/**
 * @description
 * The bytes of a text of the ASCII range
 *
 * @param text - The text
 * @returns Its bytes
 */
function bytesOf(text: string): Array<number> {
  return Array.from(text, character => character.charCodeAt(0));
}

/**
 * @description
 * Make a font buffer that holds lines of the sheet font 1 is drawn from
 *
 * @param used - How many of its bytes are in use
 * @param init - Whatever else differs from a buffer that never ended on a copy
 * @returns The font buffer
 */
function bufferOf(used: number, init: Partial<IFontBuffer> = {}): IFontBuffer {
  return { used, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: false, ...init };
}

/**
 * @description
 * Set the font state for a TextDraw at (100, 50) with a letter size of 1 by 1 and no shadow, unless told otherwise
 *
 * @param init - Whatever differs from that
 * @param data - The widths of the glyphs
 * @param screen - The screen the text is printed on
 * @param keyNames - The name of the key to show for each action
 * @param hasSlot - Whether the client holds a texture slot for it, which only a sprite or a model preview can lack
 * @returns The state of the font code
 */
function stateOf(init: Partial<TTextDrawInit> = {}, data: IFontData = DATA, screen: IScreen = CANVAS, keyNames: TKeyNames = {}, hasSlot: boolean = true): IFontState {
  const textdraw = createTextDraw({ id: "a", name: "a", position: { x: 100, y: 50 }, letterSize: { x: 1, y: 1 }, shadow: 0, ...init });
  const state = toFontState(textdraw, data, screen, keyNames, hasSlot);

  invariant(isDefined(state), "the client prints the text");

  return state;
}

/**
 * @description
 * Break a text into lines, for a TextDraw at (100, 50) with a letter size of 1 by 1 and no shadow, unless told otherwise
 *
 * @param text - The text, of the ASCII range
 * @param init - Whatever differs from that
 * @param data - The widths of the glyphs
 * @param screen - The screen the text is printed on
 * @param buffer - The font buffer, as the text finds it
 * @returns The lines, with their bytes read back as a text
 */
function breakText(text: string, init: Partial<TTextDrawInit> = {}, data: IFontData = DATA, screen: IScreen = CANVAS, buffer: IFontBuffer = EMPTY_FONT_BUFFER): Array<IBrokenLine> {
  const position = toTextPosition(init.position ?? { x: 100, y: 50 }, screen);

  return breakLines(stateOf(init, data, screen), bytesOf(text), position, buffer).map(line => ({
    text: String.fromCharCode(...line.bytes),
    x: line.x,
    y: line.y,
    width: line.width,
    color: line.color,
  }));
}

/**
 * @description
 * Break the text of a sprite that holds no texture slot into lines, as the client has the game print it,
 * for a TextDraw at (100, 50) with a letter size of 1 by 1 and no shadow, unless told otherwise
 *
 * @param text - The text, of the ASCII range
 * @param init - Whatever differs from that
 * @param buffer - The font buffer, as the text finds it
 * @returns The lines, as the game breaks them off
 */
function breakSlotless(text: string, init: Partial<TTextDrawInit> = {}, buffer: IFontBuffer = EMPTY_FONT_BUFFER): Array<ILine> {
  const state = stateOf({ font: EFont.SPRITE, ...init }, DATA, CANVAS, {}, false);

  return breakLines(state, bytesOf(text), toTextPosition(init.position ?? { x: 100, y: 50 }, CANVAS), buffer);
}

/**
 * @description
 * Read the lines of a text back as texts
 *
 * @param lines - The lines
 * @returns The bytes of each line, as a text
 */
function textsOf(lines: ReadonlyArray<ILine>): Array<string> {
  return lines.map(line => String.fromCharCode(...line.bytes));
}

/**
 * @description
 * Measure a piece of a text in the very steps of the game: a copy of at most 399 bytes, the names of keys put in it, then the run of glyphs
 *
 * @param state - The state of the font code
 * @param bytes - The bytes of the text
 * @param start - The place the piece starts at
 * @returns The width of the piece, in pixels
 */
function measurePlainly(state: IFontState, bytes: ReadonlyArray<number>, start: number): number {
  const copy = insertKeyNames(bytes.slice(start, start + 399), state.keyNames);
  const from = copy[0] === TILDE_BYTE ? parseToken(copy, 0).end : 0;
  const length = copy.slice(from).findIndex(byte => byte === 32 || byte === TILDE_BYTE);

  return copy.slice(from, length === -1 ? undefined : from + length).reduce((width, byte) => Math.fround(width + getAdvance(state, byte)), 0);
}

describe("getLinePitch", () => {
  it("should be 18 times the scale down", () => {
    expect(getLinePitch(stateOf())).toBe(9);
    expect(getLinePitch(stateOf({ letterSize: { x: 1, y: 4 } }))).toBe(36);
    expect(getLinePitch(stateOf({ letterSize: { x: 5, y: 1 } }))).toBe(9);
  });

  it("should give the pitch of the reference's examples", () => {
    expect(getLinePitch(stateOf(EXAMPLE, DATA, FULL_HD))).toBeCloseTo(24.3, 5);
    expect(getLinePitch(stateOf({ letterSize: { x: 0.3, y: 1.5 } }, DATA, { width: 640, height: 480 }))).toBeCloseTo(14.464, 3);
    expect(getLinePitch(stateOf({ letterSize: { x: 0.3, y: 1.5 } }, DATA, FULL_HD))).toBeCloseTo(32.545, 3);
  });

  it("should go up the screen for a letter size below zero", () => {
    expect(getLinePitch(stateOf({ letterSize: { x: 1, y: -1 } }))).toBe(-9);
  });
});

describe("measurePiece", () => {
  it("should add the advance of every byte up to the next space", () => {
    expect(measurePiece(stateOf(), bytesOf("AB CD"), 0)).toBe(43);
    expect(measurePiece(stateOf(), bytesOf("AB CD"), 3)).toBe(25);
    expect(measurePiece(stateOf(), bytesOf("AB CD"), 1)).toBe(24);
  });

  it("should measure up to the end of the text when no space comes", () => {
    expect(measurePiece(stateOf(), bytesOf("ABCDE"), 0)).toBe(88);
    expect(measurePiece(stateOf(), bytesOf("AB_CD"), 0)).toBe(74);
  });

  it("should measure nothing where a space or the end of the text stands", () => {
    expect(measurePiece(stateOf(), bytesOf(" AB"), 0)).toBe(0);
    expect(measurePiece(stateOf(), bytesOf("AB"), 2)).toBe(0);
    expect(measurePiece(stateOf(), [], 0)).toBe(0);
  });

  it("should skip one token and measure the glyphs that follow it", () => {
    expect(measurePiece(stateOf(), bytesOf("~r~AB CD"), 0)).toBe(43);
    expect(measurePiece(stateOf(), bytesOf("~n~AB"), 0)).toBe(43);
    expect(measurePiece(stateOf(), bytesOf("~u~AB"), 0)).toBe(43);
    expect(measurePiece(stateOf(), bytesOf("~red~AB"), 0)).toBe(43);
  });

  it("should stop at a tilde that comes after a glyph", () => {
    expect(measurePiece(stateOf(), bytesOf("AB~r~CD"), 0)).toBe(43);
    expect(measurePiece(stateOf(), bytesOf("~r~AB~g~CD"), 0)).toBe(43);
  });

  it("should measure nothing when a second token comes right after the first", () => {
    expect(measurePiece(stateOf(), bytesOf("~r~~h~AB"), 0)).toBe(0);
    expect(measurePiece(stateOf(), bytesOf("~r~~~AB"), 0)).toBe(0);
  });

  it("should measure nothing for a token that a space or the end of the text follows", () => {
    expect(measurePiece(stateOf(), bytesOf("~r~ AB"), 0)).toBe(0);
    expect(measurePiece(stateOf(), bytesOf("AB~r~"), 2)).toBe(0);
    expect(measurePiece(stateOf(), bytesOf("AB~r"), 2)).toBe(0);
  });

  it("should count the outline in every advance, and the fixed width when proportional is off", () => {
    expect(measurePiece(stateOf({ outline: 2 }), bytesOf("AB CD"), 0)).toBe(47);
    expect(measurePiece(stateOf({ outline: -1 }), bytesOf("AB CD"), 0)).toBe(41);
    expect(measurePiece(stateOf({ proportional: false }), bytesOf("AB CD"), 0)).toBe(42);
    expect(measurePiece(stateOf({ shadow: 4 }), bytesOf("AB CD"), 0)).toBe(43);
  });

  it("should measure the pieces of the reference's example", () => {
    const state = stateOf(EXAMPLE, QUOTED, FULL_HD);

    expect(measurePiece(state, bytesOf("Hello World"), 0)).toBeCloseTo(115.2, 4);
    expect(measurePiece(state, bytesOf("Hello World"), 6)).toBeCloseTo(138.24, 4);
    expect(measurePiece(state, bytesOf("Hello World"), 6)).toBe(138.239990234375);
  });

  it("should measure a copy of 399 bytes at most, counted from the piece", () => {
    const run = bytesOf("A".repeat(500));

    expect(measurePiece(stateOf(), run, 0)).toBe(399 * 19);
    expect(measurePiece(stateOf(), run, 100)).toBe(399 * 19);
    expect(measurePiece(stateOf(), run, 200)).toBe(300 * 19);
  });

  it("should measure nothing for a token that the copy cuts short", () => {
    expect(measurePiece(stateOf(), bytesOf(`~${"z".repeat(20)}~AB`), 0)).toBe(43);
    expect(measurePiece(stateOf(), [126, ...bytesOf("z".repeat(398)), 126, 65, 66], 0)).toBe(0);
  });

  it("should measure the name of a key in place of a key token", () => {
    const state = stateOf({}, DATA, CANVAS, { PED_SPRINT: "AB" });

    expect(measurePiece(state, bytesOf("~k~~PED_SPRINT~"), 0)).toBe(43);
    expect(measurePiece(state, bytesOf("C~k~~PED_SPRINT~D E"), 0)).toBe(68);
    expect(measurePiece(state, bytesOf("C~k~~PED_DUCK~D E"), 0)).toBe(25);
  });

  it("should measure a piece wrong when a k stands between two tokens", () => {
    expect(measurePiece(stateOf(), bytesOf("~r~k~w~AB CD"), 0)).toBe(43);
    expect(measurePiece(stateOf(), bytesOf("~r~k~w~AB CD"), 3)).toBe(20);
  });

  it("should measure every piece as the game does, which makes a copy for each", () => {
    const random = createRandom(3);
    const endings = ["", "~k~", "~k~~PED_SPRINT~x", "~r~k~w~", "a".repeat(450), `~${"b".repeat(420)}`, `${"c".repeat(396)}~k~~PED_SPRINT~`];
    const differing: Array<string> = [];

    for (let round = 0; round < 140; round++) {
      const text = randomText(random) + pick(random, endings);
      const { bytes } = encodeText(text);
      const state = stateOf({ outline: round % 3 }, pick(random, FONT_DATA), FULL_HD, pick(random, [{}, { PED_SPRINT: "SPACE BAR", PED_FIREWEAPON: "LMB" }]));

      for (let start = 0; start < bytes.length; start += 1 + Math.floor(random() * 9)) {
        if (measurePiece(state, bytes, start) !== measurePlainly(state, bytes, start)) {
          differing.push(`${text} at ${start}`);
        }
      }
    }

    expect(differing).toEqual([]);
  });
});

describe("breakLines", () => {
  describe("with what was measured before", () => {
    it("should keep how wide each piece of the text is, by the place it starts at", () => {
      const measures = new Map<number, number>();

      breakLines(stateOf(), bytesOf("AB CD"), { x: 100, y: 50 }, EMPTY_FONT_BUFFER, measures);

      // A piece ends at a space or at a token, which the next one starts after.
      expect(Array.from(measures)).toEqual([[0, 43], [3, 25]]);
    });

    it("should break the text as it does without, wherever the text stands then", () => {
      const measures = new Map<number, number>();
      const text = bytesOf("AB ~r~CD ~n~ABCDE A~u~B ~h~CD AB CD AB");

      for (const alignment of [EAlignment.LEFT, EAlignment.CENTER, EAlignment.RIGHT]) {
        for (const x of [100, 37.5, 300, -20]) {
          const state = stateOf({ alignment, textSize: { x: x + 80, y: 70 } });

          expect(breakLines(state, text, { x, y: 50 }, EMPTY_FONT_BUFFER, measures)).toEqual(breakLines(state, text, { x, y: 50 }));
        }
      }
    });
  });

  describe("with a list for where the lines lie in the text", () => {
    it("should tell where each starts, and what the game put back before that", () => {
      const spans: Array<ILineSpan> = [];
      const lines = breakLines(stateOf({ textSize: { x: 160, y: 0 } }), bytesOf("~r~AB CD AB"), { x: 100, y: 50 }, EMPTY_FONT_BUFFER, undefined, spans);

      expect(textsOf(lines)).toEqual(["~r~AB ", "~r~CD ", "~r~AB"]);
      expect(spans).toEqual([
        { line: lines[0], start: 0, restored: 0, isDrawn: true },
        { line: lines[1], start: 6, restored: 3, isDrawn: true },
        { line: lines[2], start: 9, restored: 3, isDrawn: true },
      ]);
    });

    it("should tell of what the game begins and never draws: an empty text, and what comes after a new line token or a space at the end", () => {
      const list = (text: string): Array<unknown> => {
        const spans: Array<ILineSpan> = [];

        breakLines(stateOf(), bytesOf(text), { x: 100, y: 50 }, EMPTY_FONT_BUFFER, undefined, spans);

        return spans.map(({ isDrawn, line, start }) => [String.fromCharCode(...line.bytes), start, line.x, line.y, isDrawn]);
      };

      expect(list("")).toEqual([["", 0, 100, 50, false]]);
      expect(list("A~n~")).toEqual([["A", 0, 100, 50, true], ["", 4, 100, 59, false]]);
      expect(list("A ")).toEqual([["A ", 0, 100, 50, false]]);
    });

    it("should break every text as it does without", () => {
      const random = createRandom(11);

      for (let round = 0; round < 800; round++) {
        const textdraw = randomTextDraw(random, "a", { font: pick(random, [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) });
        const screen = pick(random, SCREENS);
        const state = toFontState(textdraw, pick(random, FONT_DATA), screen);
        const { bytes } = encodeText(textdraw.text);
        const position = toTextPosition(textdraw.position, screen);
        const spans: Array<ILineSpan> = [];

        invariant(isDefined(state), "the client prints the text");

        const lines = breakLines(state, bytes, position, EMPTY_FONT_BUFFER, undefined, spans);

        expect(lines).toEqual(breakLines(state, bytes, position));
        expect(spans.filter(({ isDrawn }) => isDrawn).map(({ line }) => line)).toEqual(lines);
      }
    });
  });

  describe("with one line", () => {
    it("should start text aligned to the left at its own position, and measure from there", () => {
      expect(breakText("AB CD")).toEqual([{ text: "AB CD", x: 100, y: 50, width: 174, color: GRAY }]);
    });

    it("should center a line on the position", () => {
      expect(breakText("AB CD", { alignment: EAlignment.CENTER })).toEqual([{ text: "AB CD", x: 63, y: 50, width: 74, color: GRAY }]);
    });

    it("should end a line of text aligned to the right at the position", () => {
      expect(breakText("AB CD", { alignment: EAlignment.RIGHT })).toEqual([{ text: "AB CD", x: 26, y: 50, width: 74, color: GRAY }]);
    });

    it("should keep text joined by underscores on one line, however wide it is", () => {
      expect(breakText("AB_CD", { textSize: { x: 160, y: 0 } })).toEqual([{ text: "AB_CD", x: 100, y: 50, width: 174, color: GRAY }]);
    });

    it("should put a word that is wider than the limit on the line all the same, when it is the first", () => {
      expect(breakText("ABCDE", { textSize: { x: 0, y: 0 } })).toEqual([{ text: "ABCDE", x: 100, y: 50, width: 188, color: GRAY }]);
    });

    it("should not measure a button, which leaves the line wider on the screen than its width says", () => {
      expect(breakText("AB~u~")).toEqual([{ text: "AB~u~", x: 100, y: 50, width: 143, color: GRAY }]);
      expect(breakText("AB ~u~CD", { textSize: { x: 200, y: 0 } })).toEqual([{ text: "AB ~u~CD", x: 100, y: 50, width: 174, color: GRAY }]);
    });
  });

  describe("with two lines", () => {
    it("should wrap text aligned to the left at the first value of the text size, as a place on the screen", () => {
      expect(breakText("AB CD", { textSize: { x: 160, y: 0 } })).toEqual([
        { text: "AB ", x: 100, y: 50, width: 149, color: GRAY },
        { text: "CD", x: 100, y: 59, width: 125, color: GRAY },
      ]);
      expect(breakText("AB CD", { textSize: { x: 174, y: 0 } })).toHaveLength(1);
      expect(breakText("AB CD", { textSize: { x: 173, y: 0 } })).toHaveLength(2);
    });

    it("should wrap centered text at the second value of the text size, and center a line with its space", () => {
      expect(breakText("AB CD", { alignment: EAlignment.CENTER, textSize: { x: 0, y: 60 } })).toEqual([
        { text: "AB ", x: 75.5, y: 50, width: 49, color: GRAY },
        { text: "CD", x: 87.5, y: 59, width: 25, color: GRAY },
      ]);
      expect(breakText("AB CD", { alignment: EAlignment.CENTER, textSize: { x: 0, y: 74 } })).toHaveLength(1);
      expect(breakText("AB CD", { alignment: EAlignment.CENTER, textSize: { x: 0, y: 73 } })).toHaveLength(2);
    });

    it("should wrap text aligned to the right at the left edge of the screen, and give a line its space back", () => {
      expect(breakText("AB CD", { alignment: EAlignment.RIGHT, position: { x: 60, y: 50 }, textSize: { x: 500, y: 500 } })).toEqual([
        { text: "AB ", x: 17, y: 50, width: 43, color: GRAY },
        { text: "CD", x: 35, y: 59, width: 25, color: GRAY },
      ]);
      expect(breakText("AB CD", { alignment: EAlignment.RIGHT, position: { x: 74, y: 50 } })).toHaveLength(1);
      expect(breakText("AB CD", { alignment: EAlignment.RIGHT, position: { x: 73, y: 50 } })).toHaveLength(2);
    });

    it("should wrap at a token that comes after a glyph, and leave the token on the line before", () => {
      expect(breakText("AB~r~CD", { textSize: { x: 160, y: 0 } })).toEqual([
        { text: "AB~r~", x: 100, y: 50, width: 143, color: GRAY },
        { text: "~r~CD", x: 100, y: 59, width: 125, color: 0xB4191DFF },
      ]);
      expect(breakText("AB ~z~CD", { textSize: { x: 160, y: 0 } })).toEqual([
        { text: "AB ~z~", x: 100, y: 50, width: 149, color: GRAY },
        { text: "CD", x: 100, y: 59, width: 125, color: GRAY },
      ]);
    });

    it("should move a line that wraps at a token one space to the right, when it is aligned to the right", () => {
      expect(breakText("AB~r~CD", { alignment: EAlignment.RIGHT, position: { x: 60, y: 50 } })).toEqual([
        { text: "AB~r~", x: 23, y: 50, width: 37, color: GRAY },
        { text: "~r~CD", x: 35, y: 59, width: 25, color: 0xB4191DFF },
      ]);
    });

    it("should let the first word of a line stick out, and wrap the one after it", () => {
      expect(breakText("ABCDE A", { textSize: { x: 110, y: 0 } })).toEqual([
        { text: "ABCDE ", x: 100, y: 50, width: 194, color: GRAY },
        { text: "A", x: 100, y: 59, width: 119, color: GRAY },
      ]);
    });

    it("should move a button to the next line with the piece that does not fit", () => {
      expect(breakText("AB ~u~CD", { textSize: { x: 160, y: 0 } })).toEqual([
        { text: "AB ", x: 100, y: 50, width: 149, color: GRAY },
        { text: "~u~CD", x: 100, y: 59, width: 125, color: GRAY },
      ]);
    });
  });

  describe("with five lines", () => {
    it("should give every line one piece when the limit is behind the start of the line", () => {
      expect(breakText("A B C D E", { textSize: { x: 50, y: 0 } })).toEqual([
        { text: "A ", x: 100, y: 50, width: 125, color: GRAY },
        { text: "B ", x: 100, y: 59, width: 130, color: GRAY },
        { text: "C ", x: 100, y: 68, width: 116, color: GRAY },
        { text: "D ", x: 100, y: 77, width: 121, color: GRAY },
        { text: "E", x: 100, y: 86, width: 120, color: GRAY },
      ]);
    });

    it("should center each line on its own width", () => {
      expect(breakText("A B C D E", { alignment: EAlignment.CENTER, textSize: { x: 0, y: 1 } })).toEqual([
        { text: "A ", x: 87.5, y: 50, width: 25, color: GRAY },
        { text: "B ", x: 85, y: 59, width: 30, color: GRAY },
        { text: "C ", x: 92, y: 68, width: 16, color: GRAY },
        { text: "D ", x: 89.5, y: 77, width: 21, color: GRAY },
        { text: "E", x: 90, y: 86, width: 20, color: GRAY },
      ]);
    });

    it("should end the letters of each line aligned to the right at the position", () => {
      expect(breakText("A B C D E", { alignment: EAlignment.RIGHT, position: { x: 10, y: 50 } })).toEqual([
        { text: "A ", x: -9, y: 50, width: 19, color: GRAY },
        { text: "B ", x: -14, y: 59, width: 24, color: GRAY },
        { text: "C ", x: 0, y: 68, width: 10, color: GRAY },
        { text: "D ", x: -5, y: 77, width: 15, color: GRAY },
        { text: "E", x: -10, y: 86, width: 20, color: GRAY },
      ]);
    });

    it("should add the pitch line after line, each sum rounded to 32 bits", () => {
      const lines = breakText("A~n~B~n~C~n~D~n~E", { position: { x: 200, y: 150 }, letterSize: { x: 0.3, y: 1.5 } }, DATA, { width: 640, height: 480 });

      expect(lines.map(line => line.y)).toEqual([160.714263916015625, 175.17855834960938, 189.642852783203125, 204.10714721679688, 218.571441650390625]);
      expect(lines.map(line => line.x)).toEqual([200, 200, 200, 200, 200]);
    });
  });

  describe("at a new line token", () => {
    it("should end the line, and start the next one after the token", () => {
      expect(breakText("AB~n~CD")).toEqual([
        { text: "AB", x: 100, y: 50, width: 143, color: GRAY },
        { text: "CD", x: 100, y: 59, width: 125, color: GRAY },
      ]);
    });

    it("should break the texts of the reference's table as it says", () => {
      expect(breakText("A~n~B").map(line => line.text)).toEqual(["A", "B"]);
      expect(breakText("A~n~~n~B").map(line => line.text)).toEqual(["A", "", "B"]);
      expect(breakText("~n~A").map(line => line.text)).toEqual(["", "A"]);
      expect(breakText("A~n~").map(line => line.text)).toEqual(["A"]);
    });

    it("should give an empty line the place of a line", () => {
      expect(breakText("A~n~~n~B")).toEqual([
        { text: "A", x: 100, y: 50, width: 119, color: GRAY },
        { text: "", x: 100, y: 59, width: 100, color: GRAY },
        { text: "B", x: 100, y: 68, width: 124, color: GRAY },
      ]);
    });

    it("should move a line aligned to the right one space too far when no space stands before the token", () => {
      expect(breakText("AB~n~CD", { alignment: EAlignment.RIGHT })).toEqual([
        { text: "AB", x: 63, y: 50, width: 37, color: GRAY },
        { text: "CD", x: 75, y: 59, width: 25, color: GRAY },
      ]);
    });

    it("should end the letters of a line aligned to the right at the position when a space stands before the token", () => {
      expect(breakText("AB ~n~CD", { alignment: EAlignment.RIGHT })).toEqual([
        { text: "AB ", x: 57, y: 50, width: 43, color: GRAY },
        { text: "CD", x: 75, y: 59, width: 25, color: GRAY },
      ]);
    });

    it("should center a line with the space that stands before the token", () => {
      expect(breakText("AB~n~CD", { alignment: EAlignment.CENTER })[0]).toEqual({ text: "AB", x: 78.5, y: 50, width: 43, color: GRAY });
      expect(breakText("AB ~n~CD", { alignment: EAlignment.CENTER })[0]).toEqual({ text: "AB ", x: 75.5, y: 50, width: 49, color: GRAY });
    });

    it("should read a longer spelling as a new line, and leave the whole token on the line it ends", () => {
      expect(breakText("A~new~B")).toEqual([
        { text: "A~new~", x: 100, y: 50, width: 119, color: GRAY },
        { text: "B", x: 100, y: 59, width: 124, color: GRAY },
      ]);
    });

    it("should end the line before a new line token that the text leaves open", () => {
      expect(breakText("AB~n")).toEqual([{ text: "AB", x: 100, y: 50, width: 143, color: GRAY }]);
      expect(breakText("~n")).toEqual([{ text: "", x: 100, y: 50, width: 100, color: GRAY }]);
    });
  });

  describe("at a space", () => {
    it("should tell a space, where a line can break, from an underscore, where it cannot", () => {
      expect(breakText("AB CD", { textSize: { x: 160, y: 0 } }).map(line => line.text)).toEqual(["AB ", "CD"]);
      expect(breakText("AB_CD", { textSize: { x: 160, y: 0 } }).map(line => line.text)).toEqual(["AB_CD"]);
    });

    it("should give a text that begins with a space an empty line on top, when its first word does not fit", () => {
      expect(breakText(" ABCDE", { textSize: { x: 120, y: 0 } })).toEqual([
        { text: " ", x: 100, y: 50, width: 106, color: GRAY },
        { text: "ABCDE", x: 100, y: 59, width: 188, color: GRAY },
      ]);
      expect(breakText(" ABCDE", { textSize: { x: 194, y: 0 } })).toEqual([{ text: " ABCDE", x: 100, y: 50, width: 194, color: GRAY }]);
    });

    it("should count each of two spaces in a row", () => {
      expect(breakText("A  ABCDE", { textSize: { x: 140, y: 0 } })).toEqual([
        { text: "A  ", x: 100, y: 50, width: 131, color: GRAY },
        { text: "ABCDE", x: 100, y: 59, width: 188, color: GRAY },
      ]);
    });

    it("should lose the last line of a text that ends in a space", () => {
      expect(breakText("AB ")).toEqual([]);
      expect(breakText("AB CD ")).toEqual([]);
      expect(breakText(" ")).toEqual([]);
      expect(breakText("AB CD ", { textSize: { x: 160, y: 0 } })).toEqual([{ text: "AB ", x: 100, y: 50, width: 149, color: GRAY }]);
    });

    it("should break an empty text into no lines", () => {
      expect(breakText("")).toEqual([]);
    });
  });

  describe("with two tokens side by side", () => {
    it("should end the line at once when the word after them does not fit, which leaves an empty line on top", () => {
      expect(breakText("~r~~h~ABCDE", { textSize: { x: 120, y: 0 } })).toEqual([
        { text: "~r~~h~", x: 100, y: 50, width: 100, color: GRAY },
        { text: "~h~ABCDE", x: 100, y: 59, width: 188, color: 0xFF252BFF },
      ]);
    });

    it("should keep the word on the first line after one token only", () => {
      expect(breakText("~r~ABCDE", { textSize: { x: 120, y: 0 } })).toEqual([{ text: "~r~ABCDE", x: 100, y: 50, width: 188, color: GRAY }]);
    });
  });

  describe("with an outline or without proportional", () => {
    it("should count the outline in every advance, the space's included", () => {
      expect(breakText("AB CD", { alignment: EAlignment.CENTER, outline: 2 })).toEqual([{ text: "AB CD", x: 58, y: 50, width: 84, color: GRAY }]);
      expect(breakText("AB CD", { alignment: EAlignment.RIGHT, outline: 255 })).toEqual([{ text: "AB CD", x: 31, y: 50, width: 69, color: GRAY }]);
    });

    it("should wrap outlined text that fits on one line without its outline", () => {
      expect(breakText("AB CD", { textSize: { x: 180, y: 0 } })).toHaveLength(1);
      expect(breakText("AB CD", { textSize: { x: 180, y: 0 }, outline: 2 })).toEqual([
        { text: "AB ", x: 100, y: 50, width: 155, color: GRAY },
        { text: "CD", x: 100, y: 59, width: 129, color: GRAY },
      ]);
    });

    it("should wrap by each outline from 0 to 4 as its wider advances have it", () => {
      const widths = [0, 1, 2, 3, 4].map(outline => breakText("AB CD", { alignment: EAlignment.CENTER, outline })[0]?.width);

      expect(widths).toEqual([74, 79, 84, 89, 94]);
    });

    it("should not let a shadow from 0 to 4 change a width", () => {
      for (const shadow of [0, 1, 2, 3, 4, -2, 255]) {
        expect(breakText("AB CD", { alignment: EAlignment.CENTER, shadow })).toEqual([{ text: "AB CD", x: 63, y: 50, width: 74, color: GRAY }]);
      }
    });

    it("should give every byte the fixed width when proportional is off", () => {
      expect(breakText("AB CD", { alignment: EAlignment.CENTER, proportional: false })).toEqual([{ text: "AB CD", x: 47.5, y: 50, width: 105, color: GRAY }]);
    });
  });

  describe("in each font", () => {
    it("should measure a capital and its small letter alike in fonts 2 and 3", () => {
      expect(breakText("ab cd", { alignment: EAlignment.CENTER, font: EFont.PRICEDOWN })).toEqual([{ text: "ab cd", x: 68.5, y: 50, width: 63, color: GRAY }]);
      expect(breakText("AB CD", { alignment: EAlignment.CENTER, font: EFont.PRICEDOWN })).toEqual([{ text: "AB CD", x: 68.5, y: 50, width: 63, color: GRAY }]);
      expect(breakText("ab cd", { alignment: EAlignment.CENTER, font: EFont.MENU })[0]?.width).toBe(55);
      expect(breakText("AB CD", { alignment: EAlignment.CENTER, font: EFont.MENU })[0]?.width).toBe(55);
    });

    it("should measure a capital and its small letter apart in fonts 0 and 1", () => {
      expect(breakText("ab cd", { alignment: EAlignment.CENTER, font: EFont.GOTHIC })[0]?.width).toBe(65);
      expect(breakText("AB CD", { alignment: EAlignment.CENTER, font: EFont.GOTHIC })[0]?.width).toBe(66);
      expect(breakText("ab cd", { alignment: EAlignment.CENTER, font: EFont.SUBTITLES })[0]?.width).toBe(68);
      expect(breakText("AB CD", { alignment: EAlignment.CENTER, font: EFont.SUBTITLES })[0]?.width).toBe(74);
    });
  });

  describe("with colors", () => {
    it("should start a line in the color the line before ended in, and put the last color token back in front of it", () => {
      expect(breakText("~r~A~n~B")).toEqual([
        { text: "~r~A", x: 100, y: 50, width: 119, color: GRAY },
        { text: "~r~B", x: 100, y: 59, width: 124, color: 0xB4191DFF },
      ]);
    });

    it("should put the token back as it was written, and only the last one", () => {
      expect(breakText("~R~A~n~~G~B~n~C")).toEqual([
        { text: "~R~A", x: 100, y: 50, width: 119, color: GRAY },
        { text: "~R~~G~B", x: 100, y: 59, width: 124, color: 0xB4191DFF },
        { text: "~G~C", x: 100, y: 68, width: 110, color: 0x36682CFF },
      ]);
    });

    it("should put nothing back when no color token was seen", () => {
      expect(breakText("~z~A~n~B").map(line => line.text)).toEqual(["~z~A", "B"]);
      expect(breakText("~u~A~n~B").map(line => line.text)).toEqual(["~u~A", "B"]);
    });

    it("should make every line lighter after a lighter token, as the table of the reference has it", () => {
      expect(breakText("~r~~h~A B C", { textSize: { x: 130, y: 0 }, color: 0x0A141E80 })).toEqual([
        { text: "~r~~h~A ", x: 100, y: 50, width: 125, color: 0x0A141E80 },
        { text: "~h~B ", x: 100, y: 59, width: 130, color: 0xFF252B80 },
        { text: "~h~C", x: 100, y: 68, width: 110, color: 0xFF374080 },
      ]);
    });

    it("should not hand on the first token of a line that ended on a button, when the text has no shadow and no outline", () => {
      expect(breakText("~h~A ~u~BB C", { textSize: { x: 160, y: 0 }, color: 0x646464FF }).map(line => line.color)).toEqual([0x646464FF, 0x646464FF, 0x969696FF]);
      expect(breakText("~h~A ~u~BB C", { textSize: { x: 160, y: 0 }, color: 0x646464FF, shadow: 1 }).map(line => line.color)).toEqual([0x646464FF, 0x969696FF, 0xE1E1E1FF]);
      expect(breakText("~h~A ~u~BB", { textSize: { x: 160, y: 0 }, color: 0x646464FF, outline: 1 }).map(line => line.color)).toEqual([0x646464FF, 0x969696FF]);
    });

    it("should hand on the first token of a line that ended on a button, when the buffer is emptied for the line", () => {
      const colors = breakText("~h~A ~u~BB C", { textSize: { x: 160, y: 0 }, color: 0x646464FF }, DATA, CANVAS, bufferOf(456)).map(line => line.color);

      expect(colors).toEqual([0x646464FF, 0x969696FF, 0xE1E1E1FF]);
    });
  });

  describe("in the font buffer", () => {
    it("should give each line the buffer the line before it left, and the bytes the game takes it to have", () => {
      const lines = breakLines(stateOf({ shadow: 2 }), bytesOf("AB~n~C D~n~E"), { x: 100, y: 50 });

      expect(lines.map(line => [line.size, line.buffer])).toEqual([
        [2, EMPTY_FONT_BUFFER],
        [3, bufferOf(104)],
        [1, bufferOf(208)],
      ]);
    });

    it("should start from the buffer it is given", () => {
      const [line] = breakLines(stateOf(), bytesOf("A"), { x: 100, y: 50 }, bufferOf(216, { emptiedOnCopy: true }));

      expect(line?.buffer).toEqual(bufferOf(216, { emptiedOnCopy: true }));
    });

    it("should count 3 bytes less than it writes for a line cut inside a token", () => {
      const [button] = breakLines(stateOf({ textSize: { x: 160, y: 0 } }), bytesOf("AB ~up~CD"), { x: 100, y: 50 });
      const [newLine] = breakLines(stateOf(), bytesOf("A~new~B"), { x: 100, y: 50 });

      expect([button?.bytes.length, button?.size]).toEqual([7, 4]);
      expect([newLine?.bytes.length, newLine?.size]).toEqual([6, 3]);
    });

    it("should not hand the color of an outlined line of 8 bytes or more on, since the buffer is emptied on one of its copies", () => {
      expect(breakText("~r~ABCDE~n~F", { outline: 1 }).map(line => [line.text, line.color])).toEqual([
        ["~r~ABCDE", GRAY],
        ["~r~F", GRAY],
      ]);
      expect(breakText("~r~~h~ABC~n~D~n~E", { outline: 1 }).map(line => [line.text, line.color])).toEqual([
        ["~r~~h~ABC", GRAY],
        ["~h~D", GRAY],
        ["~h~E", GRAY],
      ]);
    });

    it("should hand the color of an outlined line of fewer than 8 bytes on", () => {
      expect(breakText("~r~ABCD~n~F", { outline: 1 }).map(line => [line.text, line.color])).toEqual([
        ["~r~ABCD", GRAY],
        ["~r~F", 0xB4191DFF],
      ]);
    });

    it("should not hand a color on while the buffer it is given was last emptied on a copy", () => {
      const lines = breakText("~r~A~n~B~n~C", {}, DATA, CANVAS, bufferOf(52, { emptiedOnCopy: true }));

      expect(lines.map(line => line.color)).toEqual([GRAY, GRAY, GRAY]);
    });

    it("should hand a color on again once the buffer was emptied on a line", () => {
      const lines = breakText("~r~A~n~B~n~C", {}, DATA, CANVAS, bufferOf(460, { emptiedOnCopy: true }));

      expect(lines.map(line => line.color)).toEqual([GRAY, 0xB4191DFF, 0xB4191DFF]);
    });

    it("should not hand a color on after a shadow that the buffer was emptied on", () => {
      const lines = breakText("~r~A~n~B", { shadow: 2 }, DATA, CANVAS, bufferOf(404));

      expect(lines.map(line => line.color)).toEqual([GRAY, GRAY]);
    });
  });

  describe("in the font of a sprite or of a model preview without a texture slot", () => {
    it("should keep a text of one piece on one line, whose glyphs have no width", () => {
      expect(breakSlotless("hud:radardisc")).toEqual([{ bytes: bytesOf("hud:radardisc"), x: 100, y: 50, width: 100, color: GRAY, size: 13, buffer: EMPTY_FONT_BUFFER }]);
    });

    it("should keep every piece on one line while the limit is not behind the start of the line", () => {
      expect(textsOf(breakSlotless("A B C D E", { textSize: { x: 100, y: 0 } }))).toEqual(["A B C D E"]);
      expect(textsOf(breakSlotless("A B C D E", { alignment: EAlignment.CENTER, textSize: { x: 0, y: 0 } }))).toEqual(["A B C D E"]);
      expect(textsOf(breakSlotless("A B C D E", { alignment: EAlignment.RIGHT }))).toEqual(["A B C D E"]);
    });

    it("should give every line one piece when the limit is behind the start of the line, as for any text", () => {
      expect(breakSlotless("A B C", { textSize: { x: 99, y: 0 } }).map(line => [String.fromCharCode(...line.bytes), line.x, line.y, line.width])).toEqual([
        ["A ", 100, 50, 100],
        ["B ", 100, 59, 100],
        ["C", 100, 68, 100],
      ]);
    });

    it("should break by the outline alone, which is all that moves the pen", () => {
      // Each byte is 2 wide: AB and its space end at 106, and CD at 110.
      expect(textsOf(breakSlotless("AB CD", { outline: 2, textSize: { x: 109, y: 0 } }))).toEqual(["AB ", "CD"]);
      expect(textsOf(breakSlotless("AB CD", { outline: 2, textSize: { x: 110, y: 0 } }))).toEqual(["AB CD"]);
    });

    it("should end a line at a new line token, and lose the last line of a text that ends in a space", () => {
      expect(textsOf(breakSlotless("hud~n~radardisc"))).toEqual(["hud", "radardisc"]);
      expect(breakSlotless("hud:radardisc ")).toEqual([]);
      expect(breakSlotless(" ")).toEqual([]);
      expect(textsOf(breakSlotless("A B ", { textSize: { x: 99, y: 0 } }))).toEqual(["A "]);
    });

    it("should write its lines to the font buffer as text of its own font, which is text of another sheet than any other", () => {
      const sprite = breakSlotless("hud~n~radardisc", { shadow: 2 }, bufferOf(72));
      const preview = breakSlotless("hud~n~radardisc", { font: EFont.PREVIEW }, bufferOf(52, { sheet: EFont.SPRITE }));

      expect(sprite.map(line => line.buffer)).toEqual([bufferOf(72), bufferOf(104, { sheet: EFont.SPRITE })]);
      expect(preview.map(line => line.buffer)).toEqual([bufferOf(52, { sheet: EFont.SPRITE }), bufferOf(52, { sheet: EFont.PREVIEW })]);
    });
  });

  describe("where the game cuts the text in the wrong place", () => {
    it("should lose the rest of the text when a line that starts with a token put back ends right after it", () => {
      expect(breakText("~r~A ~u~BB", { textSize: { x: 110, y: 0 } })).toEqual([
        { text: "~r~A ", x: 100, y: 50, width: 125, color: GRAY },
        { text: "~r~", x: 100, y: 59, width: 100, color: GRAY },
        { text: "~r~", x: 100, y: 68, width: 100, color: GRAY },
      ]);
    });

    it("should keep the rest of the text when the word after the button fits", () => {
      expect(breakText("~r~A ~u~BB C", { textSize: { x: 150, y: 0 } })).toEqual([
        { text: "~r~A ", x: 100, y: 50, width: 125, color: GRAY },
        { text: "~r~~u~BB ", x: 100, y: 59, width: 154, color: GRAY },
        { text: "~r~C", x: 100, y: 68, width: 110, color: 0xB4191DFF },
      ]);
    });

    it("should step back three bytes for a button written longer, and split it over two lines", () => {
      expect(breakText("AB ~up~CD", { textSize: { x: 160, y: 0 } })).toEqual([
        { text: "AB ~up~", x: 100, y: 50, width: 149, color: GRAY },
        { text: "up~CD", x: 100, y: 59, width: 120, color: GRAY },
      ]);
    });

    it("should step back no further than the tilde of a button that the text leaves open", () => {
      expect(breakText("ABCDE~u", { textSize: { x: 110, y: 0 } })).toEqual([
        { text: "ABCDE", x: 100, y: 50, width: 188, color: GRAY },
        { text: "~u", x: 100, y: 59, width: 100, color: GRAY },
      ]);
    });

    it("should break a line by the wrong measure of a k that stands between two tokens", () => {
      expect(breakText("~r~k~w~AB CD", { textSize: { x: 140, y: 0 } })).toEqual([
        { text: "~r~k~w~", x: 100, y: 50, width: 143, color: GRAY },
        { text: "~w~AB ", x: 100, y: 59, width: 149, color: GRAY },
        { text: "~w~CD", x: 100, y: 68, width: 125, color: GRAY },
      ]);
    });

    it("should keep a rest of more than 252 bytes after a token put back, which the game writes past its buffer", () => {
      const lines = breakText(`~r~A~n~${"B".repeat(300)}`);

      expect(lines).toHaveLength(2);
      expect(lines[1]?.text).toBe(`~r~${"B".repeat(300)}`);
    });
  });

  describe("in the examples of the reference", () => {
    it("should lay out the centered example on one line when the text size leaves room", () => {
      const lines = breakText("Hello World", { ...EXAMPLE, position: { x: 320, y: 200 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 200 } }, QUOTED, FULL_HD);

      expect(lines).toEqual([{ text: "Hello World", x: 822.47998046875, y: 482.142822265625, width: 275.03997802734375, color: GRAY }]);
      expect(lines[0]?.x).toBeCloseTo(822.48, 3);
      expect(lines[0]?.width).toBeCloseTo(275.04, 3);
    });

    it("should lay out the centered example on two lines, the first half a space to the left", () => {
      const lines = breakText("Hello World", { ...EXAMPLE, position: { x: 320, y: 200 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 60 } }, QUOTED, FULL_HD);

      expect(lines).toEqual([
        { text: "Hello ", x: 891.5999755859375, y: 482.142822265625, width: 136.79998779296875, color: GRAY },
        { text: "World", x: 890.8800048828125, y: 506.44281005859375, width: 138.239990234375, color: GRAY },
      ]);
      expect(lines[0]?.x).toBeCloseTo(891.6, 3);
      expect(lines[1]?.x).toBeCloseTo(890.88, 3);
      expect(lines[1]?.y).toBeCloseTo(506.44, 2);

      const end = (lines[0]?.x ?? 0) + measurePiece(stateOf(EXAMPLE, QUOTED, FULL_HD), bytesOf("Hello"), 0);

      expect(end).toBeCloseTo(1006.8, 3);
      expect(960 - ((lines[0]?.x ?? 0) + end) / 2).toBeCloseTo(10.8, 3);
    });

    it("should lay out the example aligned to the left, whose text size is its right edge", () => {
      const two = breakText("Hello World", { ...EXAMPLE, position: { x: 100, y: 100 }, textSize: { x: 160, y: 0 } }, QUOTED, FULL_HD);
      const one = breakText("Hello World", { ...EXAMPLE, position: { x: 100, y: 100 }, textSize: { x: 200, y: 0 } }, QUOTED, FULL_HD);

      expect(two).toEqual([
        { text: "Hello ", x: 300, y: 241.0714111328125, width: 436.8000183105469, color: GRAY },
        { text: "World", x: 300, y: 265.37139892578125, width: 438.239990234375, color: GRAY },
      ]);
      expect(one).toEqual([{ text: "Hello World", x: 300, y: 241.0714111328125, width: 575.0400390625, color: GRAY }]);
      expect(one[0]?.width).toBeCloseTo(575.04, 3);
    });

    it("should lay out the example aligned to the right", () => {
      const init = { ...EXAMPLE, position: { x: 600, y: 100 }, alignment: EAlignment.RIGHT };

      expect(breakText("Hello World", init, QUOTED, FULL_HD)).toEqual([
        { text: "Hello World", x: 1524.9599609375, y: 241.0714111328125, width: 275.03997802734375, color: GRAY },
      ]);
      expect(breakText("Hello~n~World", init, QUOTED, FULL_HD)).toEqual([
        { text: "Hello", x: 1706.4000244140625, y: 241.0714111328125, width: 93.5999984741211, color: GRAY },
        { text: "World", x: 1661.760009765625, y: 265.37139892578125, width: 138.239990234375, color: GRAY },
      ]);
      expect(breakText("Hello ~n~World", init, QUOTED, FULL_HD)).toEqual([
        { text: "Hello ", x: 1684.800048828125, y: 241.0714111328125, width: 115.19998931884766, color: GRAY },
        { text: "World", x: 1661.760009765625, y: 265.37139892578125, width: 138.239990234375, color: GRAY },
      ]);
    });
  });
});
