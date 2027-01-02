import type { IFontData } from "@satd/fonts";
import type { ITextDraw, TTextDrawInit } from "@satd/model";

import type { TKeyNames } from "../../src/types/key-names.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";
import type { ITracedLine } from "../../src/types/text-trace.type.ts";

import { invariant, isDefined, isNil } from "@eoussama/core";
import { encodeText, getFontSource, getGlyph } from "@satd/fonts";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { NO_KEY_NAMES } from "../../src/consts/text.const.ts";
import { ELayoutKind } from "../../src/enums/layout-kind.enum.ts";
import { EPrintKind } from "../../src/enums/print-kind.enum.ts";
import { ETokenKind } from "../../src/enums/token-kind.enum.ts";
import { layoutTextDraw } from "../../src/helpers/layout.helper.ts";
import { listCodes, traceText } from "../../src/helpers/trace.helper.ts";
import { createRandom, FONT_DATA, pick, randomTextDraw, SCREENS } from "../builders/random.builder.ts";



/**
 * @description
 * A traced line as the tests compare it: what of the text is on it, then its places, its stops, its top, and whether it is drawn
 */
type TShownLine = readonly [text: string, start: number, end: number, stops: ReadonlyArray<number>, top: number, isDrawn: boolean];

/**
 * @description
 * A screen the size of the canvas. With a letter size of 1 by 1 the scale across is 1, the pitch is 9 and a button is 8.5 wide,
 * so every number can be worked out by hand.
 */
const CANVAS: IScreen = { width: 640, height: 448 };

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
 * Make a text at (100, 50) with a letter size of 1 by 1 and no shadow, which is too wide for no line, unless told otherwise
 *
 * @param text - What it says
 * @param init - Whatever differs from that
 * @returns The TextDraw
 */
function makeText(text: string, init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id: "a", name: "a", text, position: { x: 100, y: 50 }, letterSize: { x: 1, y: 1 }, textSize: { x: 1280, y: 1280 }, shadow: 0, ...init });
}

/**
 * @description
 * Tell how wide the glyph of a byte is in the second table of the made-up widths
 *
 * @param byte - The byte
 * @returns Its width
 */
function getAdvanceOf(byte: number): number {
  const source = getFontSource(EFont.SUBTITLES);

  invariant(isDefined(source), "the font has a sheet");

  return DATA.tables[1].widths[getGlyph(source, byte).slot] ?? 0;
}

/**
 * @description
 * Tell where a caret stands in a text, line by line
 *
 * @param text - What it says
 * @param init - Whatever differs from the text the tests are about
 * @param keyNames - The name of the key to show for each action
 * @returns The lines, as the tests compare them
 */
function trace(text: string, init: Partial<TTextDrawInit> = {}, keyNames: TKeyNames = {}): Array<TShownLine> {
  const traced = traceText(makeText(text, init), DATA, CANVAS, keyNames);

  invariant(isDefined(traced), "the client prints the text");

  return traced.lines.map(({ start, end, stops, top, isDrawn }) => [text.slice(start, end), start, end, stops, top, isDrawn]);
}

describe("traceText", () => {
  it("should have a stop before each letter and one after the last", () => {
    expect(trace("AB C")).toEqual([["AB C", 0, 4, [100, 119, 143, 149, 159], 50, true]]);
  });

  it("should tell how far apart the lines are and how far a space goes", () => {
    expect(traceText(makeText("A"), DATA, CANVAS)).toMatchObject({ pitch: 9, space: 6 });
    expect(traceText(makeText("A", { letterSize: { x: 2, y: -1 } }), DATA, CANVAS)).toMatchObject({ pitch: -9, space: 12 });
  });

  it("should have a line for a text that says nothing", () => {
    expect(trace("")).toEqual([["", 0, 0, [100], 50, false]]);
  });

  it("should give a token no room, so that every place in it has the stop of its tilde", () => {
    expect(trace("~r~A ~w~B")).toEqual([["~r~A ~w~B", 0, 9, [100, 100, 100, 100, 119, 125, 125, 125, 125, 149], 50, true]]);
  });

  it("should have a button move the caret once it is over, by its width and the outline", () => {
    expect(trace("A~u~B")).toEqual([["A~u~B", 0, 5, [100, 119, 119, 119, 127.5, 151.5], 50, true]]);
    expect(trace("A~u~B", { outline: 2 })).toEqual([["A~u~B", 0, 5, [100, 121, 121, 121, 131.5, 157.5], 50, true]]);
  });

  it("should have the places of a key token at its start and the one after it where the name of the key ends", () => {
    const text = "A~k~~PED_SPRINT~B";

    expect(trace(text, {}, { PED_SPRINT: "CD" })).toEqual([[text, 0, 17, [100, ...Array.from({ length: 15 }).fill(119), 144, 168], 50, true]]);
  });

  it("should give a key token no room without a name for it", () => {
    const text = "A~k~~PED_SPRINT~B";

    expect(trace(text)).toEqual([[text, 0, 17, [100, ...Array.from({ length: 16 }).fill(119), 143], 50, true]]);
  });

  it("should have the space a line wrapped at on the line it ends, and the place after it on the next one", () => {
    expect(trace("AB CD", { textSize: { x: 160, y: 0 } })).toEqual([
      ["AB ", 0, 3, [100, 119, 143, 149], 50, true],
      ["CD", 3, 5, [100, 110, 125], 59, true],
    ]);
  });

  it("should have the token a line wrapped at on the line it ends, and the place after it on the next one, where the game put the token back", () => {
    expect(trace("AB~r~CD", { textSize: { x: 160, y: 0 } })).toEqual([
      ["AB~r~", 0, 5, [100, 119, 143, 143, 143, 143], 50, true],
      ["CD", 5, 7, [100, 110, 125], 59, true],
    ]);
  });

  it("should know the places again after the game rebuilt the text after a color more than once", () => {
    expect(trace("~r~AB CD ~g~AB~n~CD", { textSize: { x: 145, y: 0 } })).toEqual([
      ["~r~AB ", 0, 6, [100, 100, 100, 100, 119, 143, 149], 50, true],
      ["CD ~g~", 6, 12, [100, 110, 125, 131, 131, 131, 131], 59, true],
      ["AB", 12, 14, [100, 119, 143], 68, true],
      ["CD", 17, 19, [100, 110, 125], 77, true],
    ]);
  });

  it("should end a line that is cut inside a longer token where the next one starts", () => {
    expect(trace("AB~new~CD")).toEqual([
      ["AB~new~", 0, 7, [100, 119, 143, 143, 143, 143, 143, 143], 50, true],
      ["CD", 7, 9, [100, 110, 125], 59, true],
    ]);

    // The next line starts with what is left of the token, and the tilde that closed it opens another one there.
    expect(trace("AB~up~CD", { textSize: { x: 160, y: 0 } })).toEqual([
      ["AB~", 0, 3, [100, 119, 143, 143], 50, true],
      ["up~CD", 3, 8, [100, 113, 120, 120, 120, 128.5], 59, true],
    ]);
  });

  it("should end a line before the new line token that ended it, and have one for what comes after a text that ends in it", () => {
    expect(trace("A~n~~n~B")).toEqual([
      ["A", 0, 1, [100, 119], 50, true],
      ["", 4, 4, [100], 59, true],
      ["B", 7, 8, [100, 124], 68, true],
    ]);
    expect(trace("A~n~")).toEqual([
      ["A", 0, 1, [100, 119], 50, true],
      ["", 4, 4, [100], 59, false],
    ]);
  });

  it("should start each centered line where the game does, half the space it wrapped at to the left", () => {
    expect(trace("AB CD", { alignment: EAlignment.CENTER, textSize: { x: 0, y: 60 } })).toEqual([
      ["AB ", 0, 3, [75.5, 94.5, 118.5, 124.5], 50, true],
      ["CD", 3, 5, [87.5, 97.5, 112.5], 59, true],
    ]);
    expect(trace("A~n~", { alignment: EAlignment.CENTER })).toEqual([
      ["A", 0, 1, [90.5, 109.5], 50, true],
      ["", 4, 4, [100], 59, false],
    ]);
  });

  it("should start each line that is aligned to the right where the game does, and let the space at its end stick out", () => {
    expect(trace("AB ~n~CD", { alignment: EAlignment.RIGHT })).toEqual([
      ["AB ", 0, 3, [57, 76, 100, 106], 50, true],
      ["CD", 6, 8, [75, 85, 100], 59, true],
    ]);
  });

  it("should give a character the game has no byte for no room, also where a line wraps after it", () => {
    expect(trace("A🙂B")).toEqual([["A🙂B", 0, 4, [100, 119, 119, 119, 143], 50, true]]);
    expect(trace("A漢~n~B")).toEqual([
      ["A漢", 0, 2, [100, 119, 119], 50, true],
      ["B", 5, 6, [100, 124], 59, true],
    ]);
  });

  it("should give a letter that shows nothing the room the game gives it", () => {
    // The game draws an underscore as a blank, and has glyphs for the bytes from 176 up, which stand for no character.
    expect(trace("A_B")).toEqual([["A_B", 0, 3, [100, 119, 125, 149], 50, true]]);
    expect(trace("A\uE0E0B")).toEqual([["A\uE0E0B", 0, 3, [100, 119, 119 + getAdvanceOf(0xE0), 143 + getAdvanceOf(0xE0)], 50, true]]);
  });

  it("should let what does not fit on a line of its own stick out, and the stops with it", () => {
    expect(trace("ABCD AB", { textSize: { x: 110, y: 0 } })).toEqual([
      ["ABCD ", 0, 5, [100, 119, 143, 153, 168, 174], 50, true],
      ["AB", 5, 7, [100, 119, 143], 59, true],
    ]);
  });

  it("should have what the game loses of a text at the end of its last line", () => {
    expect(trace("~r~A ~u~BB", { textSize: { x: 125, y: 0 } })).toEqual([
      ["~r~A ", 0, 5, [100, 100, 100, 100, 119, 125], 50, true],
      ["", 5, 5, [100], 59, true],
      ["~u~BB", 5, 10, [100, 100, 100, 100, 100, 100], 68, true],
    ]);
  });

  it("should tell of a text that begins with an asterisk where its letters would be, and that none is drawn", () => {
    expect(trace("*A")).toEqual([["*A", 0, 2, [100, expect.any(Number), expect.any(Number)], 50, false]]);
  });

  it("should go to the left with letters that are mirrored, and nowhere with those that are 0 wide", () => {
    expect(trace("AB", { letterSize: { x: -1, y: 1 } })).toEqual([["AB", 0, 2, [100, 81, 57], 50, true]]);
    expect(trace("AB", { letterSize: { x: 0, y: 1 } })).toEqual([["AB", 0, 2, [100, 100, 100], 50, true]]);
  });

  it("should tell of nothing that is no text, and of none the client does not take or puts a message in place of", () => {
    expect(traceText(makeText("LD_SPAC:white", { font: EFont.SPRITE }), DATA, CANVAS)).toBeNull();
    expect(traceText(makeText("_", { font: EFont.PREVIEW }), DATA, CANVAS)).toBeNull();
    expect(traceText(makeText("50% ~off"), DATA, CANVAS)).toBeNull();
    expect(traceText(makeText(`~k~~PED_SPRINT~${"A".repeat(250)}`), DATA, CANVAS)).toBeNull();
    expect(traceText(makeText("A".repeat(800)), DATA, CANVAS)).toBeNull();
    expect(traceText(makeText("A".repeat(799)), DATA, CANVAS)?.lines[0]?.stops).toHaveLength(800);
  });

  describe("held against what the game draws", () => {
    /**
     * @description
     * List what the letters of a line draw where a caret stands at one of its stops
     *
     * @param textdraw - The text
     * @param textdraw.font - Its font
     * @param textdraw.text - What it says
     * @param line - The line
     * @returns The cells of the sheet that are drawn there, by the stop
     */
    function listCells({ font, text }: ITextDraw, line: ITracedLine): Map<number, Set<number | null>> {
      const source = getFontSource(font);
      const cells = new Map<number, Set<number | null>>();

      invariant(isDefined(source), "the font has a sheet");

      line.stops.forEach((stop, index) => {
        // The game prints the byte that ends a line as well, where a token stands last.
        const [byte = 0] = index === line.stops.length - 1 ? [] : encodeText(text.charAt(line.start + index)).bytes;
        const found = cells.get(stop) ?? new Set([getGlyph(source, 0).cell]);

        cells.set(stop, found.add(getGlyph(source, byte).cell));
      });

      return cells;
    }

    it("should have a stop where each letter and each button is, to the last digit, and every place of the text on one line", () => {
      const random = createRandom(7);
      const astray: Array<string> = [];
      let compared = 0;

      for (let round = 0; round < 6000; round++) {
        const textdraw = randomTextDraw(random, "a", { font: pick(random, [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]), position: { x: 250, y: 100 } });
        const data = pick(random, FONT_DATA);
        const screen = pick(random, SCREENS);
        // The letters of a key's name are none of the text, which is what the cells are listed from.
        const layout = layoutTextDraw(textdraw, data, screen, NO_KEY_NAMES);
        const traced = traceText(textdraw, data, screen, NO_KEY_NAMES);

        if (layout?.kind !== ELayoutKind.TEXT || isNil(traced)) {
          continue;
        }

        const { lines } = traced;

        const isWhole = lines[0]?.start === 0 && lines.at(-1)?.end === textdraw.text.length && lines.filter(line => line.isDrawn).length === layout.lines.length;

        // What lies between two lines is the new line token that ended the first.
        const isJoined = lines.every(({ start, end, stops }, index) => {
          const next = lines[index + 1]?.start ?? end;

          return stops.length === end - start + 1 && stops.every(Number.isFinite) && (next === end || /^~n~$/i.test(textdraw.text.slice(end, next)));
        });

        if (!isWhole || !isJoined) {
          astray.push(textdraw.text);
        }

        for (const print of layout.prints.filter(({ kind }) => kind === EPrintKind.LINE)) {
          const line = lines[print.line];

          invariant(isDefined(line), "the line is traced");

          const cells = listCells(textdraw, line);

          compared += print.glyphs.length;

          if (print.glyphs.some(({ cell, rectangle }) => cells.get(rectangle.left)?.has(cell) !== true) || print.buttons.some(({ rectangle }) => !cells.has(rectangle.left))) {
            astray.push(textdraw.text);
          }
        }
      }

      expect(astray).toEqual([]);
      expect(compared).toBeGreaterThan(30_000);
    });
  });
});

describe("listCodes", () => {
  it("should find nothing in a text of letters", () => {
    expect(listCodes("")).toEqual([]);
    expect(listCodes("50% off, ça va?")).toEqual([]);
  });

  it("should tell of each token where it stands, what it does and the color it gives", () => {
    expect(listCodes("~r~It~n~~h~~u~~z~~red~")).toEqual([
      { start: 0, end: 3, kind: ETokenKind.COLOR, color: 0xB4191DFF },
      { start: 5, end: 8, kind: ETokenKind.NEW_LINE, color: null },
      { start: 8, end: 11, kind: ETokenKind.LIGHTER, color: null },
      { start: 11, end: 14, kind: ETokenKind.BUTTON, color: null },
      { start: 14, end: 17, kind: ETokenKind.SKIPPED, color: null },
      { start: 17, end: 22, kind: ETokenKind.COLOR, color: 0xB4191DFF },
    ]);
  });

  it("should take a key token and the name of the action after it as one", () => {
    expect(listCodes("~k~~PED_SPRINT~ ~k~ ~K~~PED_SPRINT~").map(({ start, end }) => [start, end])).toEqual([[0, 15], [16, 19], [20, 23], [23, 35]]);
  });

  it("should leave out a tilde that has no partner", () => {
    expect(listCodes("50% ~off")).toEqual([]);
    expect(listCodes("~r~a~b").map(({ start, end }) => [start, end])).toEqual([[0, 3]]);
    expect(listCodes("~k~~PED").map(({ start, end }) => [start, end])).toEqual([[0, 3]]);
  });

  it("should tell of the characters the game has no byte for, but not of one within a token", () => {
    expect(listCodes("a🙂~漢~漢")).toEqual([
      { start: 1, end: 3, kind: null, color: null },
      { start: 3, end: 6, kind: ETokenKind.SKIPPED, color: null },
      { start: 6, end: 7, kind: null, color: null },
    ]);
  });
});
