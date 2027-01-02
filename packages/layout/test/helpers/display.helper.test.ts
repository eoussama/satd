import type { IFontData } from "@satd/fonts";
import type { ITextDraw, TColor, TTextDrawInit } from "@satd/model";

import type { IDisplayList } from "../../src/types/display-list.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";

import { EFontSheet, getGlyphQuad } from "@satd/fonts";
import { createTextDraw, EAlignment, EFont, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EButton } from "../../src/enums/button.enum.ts";
import { ECommandKind } from "../../src/enums/command-kind.enum.ts";
import { EFlushCause } from "../../src/enums/flush-cause.enum.ts";
import { ESpriteSource } from "../../src/enums/sprite-source.enum.ts";
import { buildDisplayList, summarizeDisplayList } from "../../src/helpers/display.helper.ts";



/**
 * @description
 * A screen the size of the canvas. With a letter size of 1 by 1 a unit is a pixel, the scale across is 1,
 * a glyph is 32 pixels by 10 and the pitch is 9, so every number of a display list can be worked out by hand.
 */
const CANVAS: IScreen = { width: 640, height: 448 };

/**
 * @description
 * The color a text has unless a test gives it another
 */
const GRAY: TColor = 0xE1E1E1FF;

/**
 * @description
 * The background color a TextDraw has unless a test gives it another, which is the color of its shadow or outline
 */
const BLACK: TColor = 0x000000FF;

/**
 * @description
 * Font data with made-up widths, which are nothing like the game's.
 * In the second table, which font 1 reads: A, B, C and D are 19, 24, 10 and 15.
 */
const DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 23 + 4), unproportional: 26, replacementSpace: 9 },
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 19 + 6), unproportional: 21, replacementSpace: 14 },
  ],
};

/**
 * @description
 * A line of 20 bytes that is one piece and draws 20 glyphs.
 * A print of it takes 72 bytes of the font buffer: 48 of state, the 20, and the byte that ends it, rounded up to 4.
 */
const TWENTY = "ABCDEFGHIJKLMNOPQRST";

/**
 * @description
 * A line of 20 bytes that draws nothing: 20 blanks. Its prints take the same room in the font buffer.
 */
const BLANKS = "_".repeat(20);

/**
 * @description
 * Make a TextDraw at (10, 50) with a letter size of 1 by 1 and no shadow, unless told otherwise
 *
 * @param id - Its id
 * @param init - Whatever differs from that
 * @returns The TextDraw
 */
function make(id: string, init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id, name: id, position: { x: 10, y: 50 }, letterSize: { x: 1, y: 1 }, shadow: 0, ...init });
}

/**
 * @description
 * Make TextDraws that share everything but their ids
 *
 * @param count - How many to make
 * @param prefix - What their ids start with, before their number
 * @param init - Whatever differs from a TextDraw at (10, 50) with a letter size of 1 by 1 and no shadow
 * @returns The TextDraws
 */
function many(count: number, prefix: string, init: Partial<TTextDrawInit> = {}): Array<ITextDraw> {
  return Array.from({ length: count }, (_, index) => make(`${prefix}${index}`, init));
}

/**
 * @description
 * Build the display list of TextDraws on the canvas, with the made-up widths
 *
 * @param textdraws - The TextDraws, in the order a script creates them
 * @returns Their display list
 */
function build(textdraws: ReadonlyArray<ITextDraw>): IDisplayList {
  return buildDisplayList(textdraws, DATA, CANVAS);
}

/**
 * @description
 * Write a display list down in short: for each run of commands that paint the same thing for the same TextDraw,
 * the id of the TextDraw, what is painted and how many times. A glyph in the background color is one of a copy.
 *
 * @param list - The display list
 * @returns The runs, in the order they are painted
 */
function runsOf(list: IDisplayList): Array<string> {
  const names: Record<number, string> = {
    [ECommandKind.RECTANGLE]: "box",
    [ECommandKind.BUTTON]: "button",
    [ECommandKind.SPRITE]: "sprite",
    [ECommandKind.PREVIEW]: "preview",
  };
  const runs: Array<[label: string, count: number]> = [];

  for (const command of list.commands) {
    const label = `${command.textdrawId} ${names[command.kind] ?? (command.color === BLACK ? "copy" : "text")}`;
    const last = runs.at(-1);

    if (last?.[0] === label) {
      last[1] += 1;
    }
    else {
      runs.push([label, 1]);
    }
  }

  return runs.map(([label, count]) => count === 1 ? label : `${label} x${count}`);
}

/**
 * @description
 * A line as the game's font buffer sees it: how many bytes it has, how many copies are printed before it,
 * and which of the two sheets it is cut from
 */
interface IWalkedLine {

  /**
   * @description
   * How many bytes the line has, each of which draws a glyph here
   */
  readonly size: number;

  /**
   * @description
   * How many copies the game prints before the line: none, one for a shadow, eight for an outline
   */
  readonly copies: number;

  /**
   * @description
   * The sheet the line is cut from, as the number the game keeps for it
   */
  readonly sheet: number;

  /**
   * @description
   * How many glyphs each print of the line paints: one for each byte, or none for a line that is cut from no sheet
   */
  readonly glyphs: number;
}

/**
 * @description
 * Walk the game's font buffer over lines of text with nothing of this package, by the rule as the game's code has it.
 * Before the copies of a line, the buffer is emptied if the line is cut from another sheet than the last one.
 * Before each print, a copy or the line itself, it is emptied if 460 bytes less the bytes of the line, or more,
 * are in use. A print takes 48 bytes, its text and one byte more, rounded up to a multiple of 4.
 * What is left is emptied when the frame ends. Emptying a buffer that holds nothing is not counted.
 *
 * @param lines - The lines, in the order the game prints them
 * @returns How many glyphs the buffer held each time it was emptied
 */
function walkBuffer(lines: ReadonlyArray<IWalkedLine>): Array<number> {
  const emptied: Array<number> = [];
  let used = 0;
  let glyphs = 0;
  let sheet = -1;

  const empty = (): void => {
    if (used > 0) {
      emptied.push(glyphs);
    }

    used = 0;
    glyphs = 0;
  };

  for (const line of lines) {
    if (sheet !== line.sheet) {
      empty();
      sheet = line.sheet;
    }

    for (let print = 0; print <= line.copies; print++) {
      if (used >= 512 - (line.size + 52)) {
        empty();
      }

      used += Math.ceil((48 + line.size + 1) / 4) * 4;
      glyphs += line.glyphs;
    }
  }

  empty();

  return emptied;
}

describe("buildDisplayList", () => {
  describe("for a screen with nothing on it", () => {
    it("should paint nothing, empty nothing and tell of no TextDraw", () => {
      expect(build([])).toEqual({ commands: [], flushes: [], textdraws: [] });
    });
  });

  describe("for one TextDraw", () => {
    it("should paint the box of a text at once and its glyphs when the frame ends", () => {
      const list = build([make("a", { text: "AB", position: { x: 100, y: 50 }, useBox: true, boxColor: 0x11223344, textSize: { x: 300, y: 0 } })]);

      expect(list.commands).toEqual([
        { kind: ECommandKind.RECTANGLE, textdrawId: "a", rectangle: { left: 96, top: 46, right: 304, bottom: 63 }, color: 0x11223344 },
        { kind: ECommandKind.GLYPH, textdrawId: "a", rectangle: { left: 100, top: 50, right: 132, bottom: 60 }, sheet: EFontSheet.FONT1, texture: getGlyphQuad(33), color: GRAY },
        { kind: ECommandKind.GLYPH, textdrawId: "a", rectangle: { left: 119, top: 50, right: 151, bottom: 60 }, sheet: EFontSheet.FONT1, texture: getGlyphQuad(34), color: GRAY },
      ]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.END, start: 1, end: 3 }]);
      expect(list.textdraws).toEqual([{ id: "a", clickArea: null, slotless: false }]);
    });

    it("should paint the copy of a shadow before the line, in the background color", () => {
      const list = build([make("a", { text: "AB", position: { x: 100, y: 50 }, shadow: 2, backgroundColor: 0x10203040 })]);

      expect(list.commands.map(command => [command.rectangle.left, command.rectangle.top, command.color])).toEqual([
        [102, 52, 0x10203040],
        [121, 52, 0x10203040],
        [100, 50, GRAY],
        [119, 50, GRAY],
      ]);
    });

    it("should paint the eight copies of an outline before the line", () => {
      expect(runsOf(build([make("a", { text: "AB", outline: 1 })]))).toEqual(["a copy x16", "a text x2"]);
    });

    it("should cut the glyphs of fonts 0 and 2 from one sheet and those of fonts 1 and 3 from the other", () => {
      const sheetOf = (font: TTextDrawInit["font"]) => build([make("a", { text: "A", font })]).commands.map(command => command.kind === ECommandKind.GLYPH ? command.sheet : null);

      expect(sheetOf(EFont.GOTHIC)).toEqual([EFontSheet.FONT2]);
      expect(sheetOf(EFont.SUBTITLES)).toEqual([EFontSheet.FONT1]);
      expect(sheetOf(EFont.MENU)).toEqual([EFontSheet.FONT2]);
      expect(sheetOf(EFont.PRICEDOWN)).toEqual([EFontSheet.FONT1]);
    });

    it("should paint the color a token gives the glyphs after it", () => {
      const list = build([make("a", { text: "A~r~B" })]);

      expect(list.commands.map(command => command.color)).toEqual([GRAY, 0xB4191DFF]);
    });

    it("should paint a sprite at once, as the whole texture its text names", () => {
      const list = build([make("a", { font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 50 }, textSize: { x: 30, y: 40 }, color: 0xFFFFFF80 })]);

      expect(list).toEqual({
        commands: [
          {
            kind: ECommandKind.SPRITE,
            textdrawId: "a",
            rectangle: { left: 100, top: 50, right: 130, bottom: 90 },
            name: { library: "hud", texture: "radardisc", dictionary: "hud", source: ESpriteSource.HUD },
            color: 0xFFFFFF80,
          },
        ],
        flushes: [],
        textdraws: [{ id: "a", clickArea: null, slotless: false }],
      });
    });

    it("should paint a sprite that is turned around as it is", () => {
      const list = build([make("a", { font: EFont.SPRITE, text: "LD_SPAC:white", position: { x: 100, y: 50 }, textSize: { x: -30, y: -40 } })]);

      expect(list.commands[0]?.rectangle).toEqual({ left: 100, top: 50, right: 70, bottom: 10 });
    });

    it("should paint a model preview at once, with what it shows and the color it is drawn on", () => {
      const preview = { model: 411, rotation: { x: -16, y: 0, z: 30 }, zoom: 1.5, vehicleColors: [3, 6] as const };
      const list = build([make("a", { font: EFont.PREVIEW, position: { x: 100, y: 50 }, textSize: { x: 30, y: 40 }, color: 0xFFFFFFFF, backgroundColor: 0x00000000, preview })]);

      expect(list).toEqual({
        commands: [
          { kind: ECommandKind.PREVIEW, textdrawId: "a", rectangle: { left: 100, top: 50, right: 130, bottom: 90 }, preview, backgroundColor: 0x00000000, color: 0xFFFFFFFF },
        ],
        flushes: [],
        textdraws: [{ id: "a", clickArea: null, slotless: false }],
      });
    });

    it("should paint a button before the glyphs of its text, its shadow included", () => {
      const list = build([make("a", { text: "A~u~B", position: { x: 100, y: 50 }, shadow: 1 })]);

      expect(runsOf(list)).toEqual(["a button", "a copy x2", "a text x2"]);
      expect(list.commands[0]).toEqual({ kind: ECommandKind.BUTTON, textdrawId: "a", rectangle: { left: 119, top: 51, right: 127.5, bottom: 59.5 }, button: EButton.UP, color: 0xFFFFFFFF });
    });

    it("should paint a button over the glyphs the game had gathered 384 of when it reached it, and under the rest", () => {
      // A line of 200 bytes and its shadow fit the buffer together: 197 glyphs each, and the button in the line alone.
      // A letter size this small keeps them all on the screen and on one line.
      const init = { letterSize: { x: 0.001, y: 1 }, shadow: 1 };
      const late = build([make("a", { ...init, text: `${"A".repeat(190)}~u~${"B".repeat(7)}` })]);
      const early = build([make("a", { ...init, text: `${"A".repeat(100)}~u~${"B".repeat(97)}` })]);

      // The 197 glyphs of the shadow and the first 187 of the line are 384: they are painted before the button is reached.
      expect(runsOf(late)).toEqual(["a copy x197", "a text x187", "a button", "a text x10"]);
      expect(late.flushes).toEqual([{ cause: EFlushCause.END, start: 0, end: 395 }]);
      expect(runsOf(early)).toEqual(["a button", "a copy x197", "a text x197"]);
    });

    it("should put the names of keys in place of the key tokens of a text", () => {
      const list = buildDisplayList([make("a", { text: "~k~~PED_SPRINT~" })], DATA, CANVAS, { PED_SPRINT: "AB" });

      expect(runsOf(list)).toEqual(["a text x2"]);
      expect(runsOf(buildDisplayList([make("a", { text: "~k~~PED_SPRINT~" })], DATA, CANVAS, {}))).toEqual([]);
      // The key it has from the start is SPACE.
      expect(runsOf(build([make("a", { text: "~k~~PED_SPRINT~" })]))).toEqual(["a text x5"]);
    });

    it("should lay a TextDraw out on the screen it is given", () => {
      const sprite = make("a", { font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: 50, y: 50 } });
      const list = buildDisplayList([sprite], DATA, { width: 1920, height: 1080 });

      expect(list.commands[0]?.rectangle.left).toBe(300);
      expect(list.commands[0]?.rectangle.right).toBe(450);
      expect(list.commands[0]?.rectangle.top).toBeCloseTo(241.07, 2);
      expect(list.commands[0]?.rectangle.bottom).toBeCloseTo(361.61, 2);
    });
  });

  describe("for text that draws nothing", () => {
    it("should paint nothing of an empty text, its box included, and store no click area for it", () => {
      expect(build([make("a", { text: "", useBox: true, selectable: true })])).toEqual({
        commands: [],
        flushes: [],
        textdraws: [{ id: "a", clickArea: null, slotless: false }],
      });
    });

    it("should paint nothing of a text that starts with an asterisk, its box included, and store its click area", () => {
      expect(build([make("a", { text: "*AB", useBox: true, selectable: true, textSize: { x: 300, y: 20 } })])).toEqual({
        commands: [],
        flushes: [],
        textdraws: [{ id: "a", clickArea: { left: 10, top: 50, right: 300, bottom: 70 }, slotless: false }],
      });
    });

    it("should paint nothing of a TextDraw the client does not create, for a text of 800 bytes or more", () => {
      expect(build([make("a", { text: "A".repeat(800), useBox: true, selectable: true })])).toEqual({
        commands: [],
        flushes: [],
        textdraws: [{ id: "a", clickArea: null, slotless: false }],
      });
      expect(build([make("a", { font: EFont.SPRITE, text: `hud:${"a".repeat(796)}`, selectable: true })])).toEqual({
        commands: [],
        flushes: [],
        textdraws: [{ id: "a", clickArea: null, slotless: false }],
      });
    });

    it("should paint the box alone of a blank, and empty the buffer of a print that draws nothing", () => {
      const list = build([make("a", { text: "_", useBox: true, textSize: { x: 300, y: 0 } })]);

      expect(runsOf(list)).toEqual(["a box"]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.END, start: 1, end: 1 }]);
    });

    it("should paint a box of 8 pixels and write no print for a text that ends in a space", () => {
      const list = build([make("a", { text: "AB ", useBox: true, textSize: { x: 300, y: 0 } })]);

      expect(list.commands).toEqual([{ kind: ECommandKind.RECTANGLE, textdrawId: "a", rectangle: { left: 6, top: 46, right: 304, bottom: 54 }, color: 0x80808080 }]);
      expect(list.flushes).toEqual([]);
    });

    it("should not paint the glyphs the game drops off the screen", () => {
      expect(runsOf(build([make("a", { text: "AB", position: { x: -1, y: 50 } })]))).toEqual(["a text"]);
      expect(runsOf(build([make("a", { text: "AB", position: { x: 10, y: -1 }, shadow: 2 })]))).toEqual(["a copy x2"]);
    });

    it("should paint nothing for a sprite whose text names no texture, and store its click area", () => {
      const init = { font: EFont.SPRITE, selectable: true, position: { x: 100, y: 50 }, textSize: { x: 30, y: 40 } };

      expect(build([make("a", { ...init, text: "no colon" }), make("b", { ...init, text: "a/b:c" }), make("c", { ...init, text: "" })])).toEqual({
        commands: [],
        flushes: [],
        textdraws: [
          { id: "a", clickArea: { left: 100, top: 50, right: 130, bottom: 90 }, slotless: false },
          { id: "b", clickArea: { left: 100, top: 50, right: 130, bottom: 90 }, slotless: false },
          { id: "c", clickArea: { left: 100, top: 50, right: 130, bottom: 90 }, slotless: false },
        ],
      });
    });
  });

  describe("for TextDraws drawn one after the other", () => {
    it("should paint boxes, sprites and model previews in the order of their TextDraws", () => {
      const list = build([
        make("a", { text: "_", useBox: true }),
        make("b", { font: EFont.SPRITE, text: "hud:radardisc" }),
        make("c", { font: EFont.PREVIEW }),
        make("d", { text: "_", useBox: true }),
        make("e", { font: EFont.SPRITE, text: "hud:radardisc" }),
      ]);

      expect(runsOf(list)).toEqual(["a box", "b sprite", "c preview", "d box", "e sprite"]);
    });

    it("should paint the text of a TextDraw over the box of a TextDraw drawn after it", () => {
      const list = build([make("a", { text: "AB" }), make("b", { text: "_", useBox: true })]);

      expect(runsOf(list)).toEqual(["b box", "a text x2"]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.END, start: 1, end: 3 }]);
    });

    it("should paint the text of every TextDraw over its own box", () => {
      const list = build([make("a", { text: "AB", useBox: true }), make("b", { text: "CD", useBox: true })]);

      expect(runsOf(list)).toEqual(["a box", "b box", "a text x2", "b text x2"]);
    });

    it("should paint text over the sprites and the model previews drawn after it, and the texts in the order they were written", () => {
      const list = build([
        make("a", { text: "AB" }),
        make("b", { font: EFont.SPRITE, text: "hud:radardisc" }),
        make("c", { text: "CD", shadow: 1 }),
        make("d", { font: EFont.PREVIEW }),
        make("e", { text: "A" }),
      ]);

      expect(runsOf(list)).toEqual(["b sprite", "d preview", "a text x2", "c copy x2", "c text x2", "e text"]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.END, start: 2, end: 9 }]);
    });

    it("should leave the font buffer alone for a sprite and a model preview", () => {
      const pictures = [make("b", { font: EFont.SPRITE, text: "hud:radardisc" }), make("c", { font: EFont.PREVIEW })];
      const filled = [...many(7, "t", { text: TWENTY }), ...pictures, make("z", { text: TWENTY })];

      expect(build(filled).flushes).toEqual([{ cause: EFlushCause.FULL, start: 2, end: 142 }, { cause: EFlushCause.END, start: 142, end: 162 }]);
    });
  });

  describe("when a print is cut from another sheet than the text the buffer holds", () => {
    it("should empty the buffer first, which puts the text it held under a box drawn after that", () => {
      const list = build([make("a", { text: "AB" }), make("b", { text: "CD", font: EFont.GOTHIC }), make("c", { text: "_", useBox: true, font: EFont.GOTHIC })]);

      expect(runsOf(list)).toEqual(["a text x2", "c box", "b text x2"]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.SHEET, start: 0, end: 2 }, { cause: EFlushCause.END, start: 3, end: 5 }]);
    });

    it("should paint the box of the TextDraw that changes the sheet before the text the buffer held", () => {
      const list = build([make("a", { text: "AB" }), make("b", { text: "CD", font: EFont.GOTHIC, useBox: true })]);

      expect(runsOf(list)).toEqual(["b box", "a text x2", "b text x2"]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.SHEET, start: 1, end: 3 }, { cause: EFlushCause.END, start: 3, end: 5 }]);
    });

    it("should not empty it between fonts that share a sheet", () => {
      expect(build([make("a", { text: "AB" }), make("b", { text: "CD", font: EFont.PRICEDOWN })]).flushes).toEqual([{ cause: EFlushCause.END, start: 0, end: 4 }]);
      expect(build([make("a", { text: "AB", font: EFont.GOTHIC }), make("b", { text: "CD", font: EFont.MENU })]).flushes).toEqual([{ cause: EFlushCause.END, start: 0, end: 4 }]);
    });

    it("should empty it each time the sheet changes", () => {
      const list = build([
        make("a", { text: "A" }),
        make("b", { text: "A", font: EFont.GOTHIC }),
        make("c", { text: "A", font: EFont.PRICEDOWN }),
        make("d", { text: "A", font: EFont.MENU }),
      ]);

      expect(list.flushes).toEqual([
        { cause: EFlushCause.SHEET, start: 0, end: 1 },
        { cause: EFlushCause.SHEET, start: 1, end: 2 },
        { cause: EFlushCause.SHEET, start: 2, end: 3 },
        { cause: EFlushCause.END, start: 3, end: 4 },
      ]);
    });

    it("should empty a buffer whose prints draw nothing all the same", () => {
      expect(build([make("a", { text: "_" }), make("b", { text: "_", font: EFont.GOTHIC })])).toMatchObject({
        commands: [],
        flushes: [{ cause: EFlushCause.SHEET, start: 0, end: 0 }, { cause: EFlushCause.END, start: 0, end: 0 }],
      });
    });

    it("should tell a change of sheet from a full buffer when both hold", () => {
      const list = build([...many(7, "t", { text: TWENTY }), make("z", { text: TWENTY, font: EFont.GOTHIC })]);

      expect(list.flushes).toEqual([{ cause: EFlushCause.SHEET, start: 0, end: 140 }, { cause: EFlushCause.END, start: 140, end: 160 }]);
    });
  });

  describe("when the buffer has no room left for a print", () => {
    it("should follow the five TextDraws of the reference: seven prints are painted, then three stay for the end", () => {
      const list = build(["1", "2", "3", "4", "5"].map(id => make(id, { text: TWENTY, useBox: true, shadow: 2 })));

      expect(runsOf(list)).toEqual([
        "1 box",
        "2 box",
        "3 box",
        "4 box",
        "1 copy x20",
        "1 text x20",
        "2 copy x20",
        "2 text x20",
        "3 copy x20",
        "3 text x20",
        "4 copy x20",
        "5 box",
        "4 text x20",
        "5 copy x20",
        "5 text x20",
      ]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.FULL, start: 4, end: 144 }, { cause: EFlushCause.END, start: 145, end: 205 }]);
    });

    it("should hold seven lines of 20 bytes that have neither a shadow nor an outline", () => {
      expect(build(many(7, "t", { text: TWENTY })).flushes).toEqual([{ cause: EFlushCause.END, start: 0, end: 140 }]);
      expect(build(many(8, "t", { text: TWENTY })).flushes).toEqual([{ cause: EFlushCause.FULL, start: 0, end: 140 }, { cause: EFlushCause.END, start: 140, end: 160 }]);
    });

    it("should empty the buffer in the middle of the nine prints of one outlined line of 20 bytes", () => {
      const list = build([make("a", { text: TWENTY, outline: 1, useBox: true })]);

      expect(runsOf(list)).toEqual(["a box", "a copy x160", "a text x20"]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.FULL, start: 1, end: 141 }, { cause: EFlushCause.END, start: 141, end: 181 }]);
    });

    it("should empty it for an outlined line of 8 bytes, and not for one of 7", () => {
      expect(build([make("a", { text: "ABCDEFGH", outline: 1 })]).flushes).toEqual([{ cause: EFlushCause.FULL, start: 0, end: 64 }, { cause: EFlushCause.END, start: 64, end: 72 }]);
      expect(build([make("a", { text: "ABCDEFG", outline: 1 })]).flushes).toEqual([{ cause: EFlushCause.END, start: 0, end: 63 }]);
    });

    it("should put the text the buffer held under a box drawn after it was emptied, and over one drawn before", () => {
      const after = build([make("a", { text: "AB" }), ...many(7, "t", { text: BLANKS }), make("b", { text: "_", useBox: true })]);
      const before = build([make("a", { text: "AB" }), ...many(6, "t", { text: BLANKS }), make("b", { text: "_", useBox: true })]);

      expect(runsOf(after)).toEqual(["a text x2", "b box"]);
      expect(after.flushes).toEqual([{ cause: EFlushCause.FULL, start: 0, end: 2 }, { cause: EFlushCause.END, start: 3, end: 3 }]);
      expect(runsOf(before)).toEqual(["b box", "a text x2"]);
      expect(before.flushes).toEqual([{ cause: EFlushCause.FULL, start: 1, end: 3 }, { cause: EFlushCause.END, start: 3, end: 3 }]);
    });

    it("should empty it between the lines of one text, each time it fills up", () => {
      const lines = Array.from({ length: 16 }).fill(TWENTY).join("~n~");
      const list = build([make("a", { text: lines })]);

      expect(list.flushes).toEqual([
        { cause: EFlushCause.FULL, start: 0, end: 140 },
        { cause: EFlushCause.FULL, start: 140, end: 280 },
        { cause: EFlushCause.END, start: 280, end: 320 },
      ]);
    });
  });

  describe("for the color a line hands on to the line after it", () => {
    // Red made lighter once is 255, 37, 43. A line that starts in it and makes it lighter again draws 255, 55, 64.
    // A line that starts in the gray of the text and makes that lighter draws white.
    const TWO_LINES = "~r~~h~A~n~B";

    it("should start the second line in the color the first one ended in, while the buffer holds no TextDraw before it", () => {
      const list = build([make("a", { text: TWO_LINES })]);

      expect(list.commands.map(command => command.color)).toEqual([0xFF252BFF, 0xFF3740FF]);
    });

    it("should start it in the color of the text once the buffer was emptied on the shadow of a TextDraw drawn before", () => {
      // The shadow of the fourth TextDraw is the seventh print. The buffer is emptied on it, before its line is written.
      const list = build([...many(4, "t", { text: TWENTY, shadow: 2 }), make("a", { text: TWO_LINES })]);

      expect(list.flushes).toEqual([{ cause: EFlushCause.FULL, start: 0, end: 140 }, { cause: EFlushCause.END, start: 140, end: 162 }]);
      expect(list.commands.slice(160).map(command => command.color)).toEqual([0xFF252BFF, 0xFFFFFFFF]);
    });

    it("should hand the color on again once the buffer was emptied on a line, by a TextDraw of the other sheet", () => {
      const list = build([...many(4, "t", { text: TWENTY, shadow: 2 }), make("g", { text: "_", font: EFont.GOTHIC }), make("a", { text: TWO_LINES })]);

      expect(list.flushes.map(flush => flush.cause)).toEqual([EFlushCause.FULL, EFlushCause.SHEET, EFlushCause.SHEET, EFlushCause.END]);
      expect(list.commands.slice(160).map(command => command.color)).toEqual([0xFF252BFF, 0xFF3740FF]);
    });
  });

  describe("against a plain walk of the game's buffer rule", () => {
    it("should empty the buffer at the same prints, on screens of texts of every length, font, shadow and outline", () => {
      const fonts = [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN];
      let seed = 2304;

      // A fixed run of numbers that looks random, so that the same screens are made every time.
      const next = (below: number): number => {
        seed = (Math.imul(seed, 1103515245) + 12345) & 0x7FFFFFFF;

        return (seed >>> 8) % below;
      };

      for (let screen = 0; screen < 300; screen++) {
        const texts = Array.from({ length: 1 + next(12) }, () => ({ size: 1 + next(40), copies: [0, 1, 1, 8][next(4)]!, font: next(4) }));
        const list = build(texts.map((text, index) => make(`t${index}`, {
          text: "A".repeat(text.size),
          font: fonts[text.font]!,
          shadow: text.copies === 1 ? 2 : 0,
          outline: text.copies === 8 ? 1 : 0,
          letterSize: { x: 0.01, y: 0.1 },
        })));

        // Fonts 0 and 2 are cut from one sheet and fonts 1 and 3 from the other.
        expect(list.flushes.map(flush => flush.end - flush.start)).toEqual(walkBuffer(texts.map(text => ({ size: text.size, copies: text.copies, sheet: text.font % 2, glyphs: text.size }))));
        expect(list.commands).toHaveLength(texts.reduce((sum, text) => sum + text.size * (text.copies + 1), 0));
      }
    });

    it("should empty the buffer at the same prints when sprites and model previews without a slot are printed among the texts", () => {
      const fonts = [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN, EFont.SPRITE, EFont.PREVIEW];
      const served = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      let seed = 2048;

      // A fixed run of numbers that looks random, so that the same screens are made every time.
      const next = (below: number): number => {
        seed = (Math.imul(seed, 1103515245) + 12345) & 0x7FFFFFFF;

        return (seed >>> 8) % below;
      };

      for (let screen = 0; screen < 300; screen++) {
        const texts = Array.from({ length: 1 + next(12) }, () => ({ size: 1 + next(40), copies: [0, 1, 1, 8][next(4)]!, font: next(6) }));
        const list = build([...served, ...texts.map((text, index) => make(`t${index}`, {
          text: "A".repeat(text.size),
          font: fonts[text.font]!,
          shadow: text.copies === 1 ? 2 : 0,
          outline: text.copies === 8 ? 1 : 0,
          letterSize: { x: 0.01, y: 0.1 },
        }))]);

        // The game keeps the text of font 4 and of font 5 apart by the font itself, and the list paints no glyph of either.
        const walked = texts.map(text => ({ size: text.size, copies: text.copies, sheet: text.font < 4 ? text.font % 2 : text.font, glyphs: text.font < 4 ? text.size : 0 }));

        expect(list.flushes.map(flush => flush.end - flush.start)).toEqual(walkBuffer(walked));
        expect(list.commands).toHaveLength(200 + walked.reduce((sum, line) => sum + line.glyphs * (line.copies + 1), 0));
        expect(list.textdraws.slice(200).map(textdraw => textdraw.slotless)).toEqual(texts.map(text => text.font >= 4));
      }
    });
  });

  describe("for global and per-player TextDraws", () => {
    it("should draw every per-player TextDraw after every global one, wherever a script creates it", () => {
      const list = build([
        make("p1", { scope: EScope.PLAYER, text: "_", useBox: true }),
        make("g1", { text: "_", useBox: true }),
        make("p2", { scope: EScope.PLAYER, font: EFont.SPRITE, text: "hud:radardisc" }),
        make("g2", { font: EFont.SPRITE, text: "hud:radardisc" }),
      ]);

      expect(runsOf(list)).toEqual(["g1 box", "g2 sprite", "p1 box", "p2 sprite"]);
      expect(list.textdraws.map(textdraw => textdraw.id)).toEqual(["g1", "g2", "p1", "p2"]);
    });

    it("should paint the box of a player's own TextDraw over the box of a global one that a script creates later", () => {
      const list = build([make("p", { scope: EScope.PLAYER, text: "_", useBox: true }), make("g", { text: "_", useBox: true })]);

      expect(runsOf(list)).toEqual(["g box", "p box"]);
    });

    it("should paint the text of a global TextDraw over the box of a player's own, while the buffer is not emptied between them", () => {
      const list = build([make("p", { scope: EScope.PLAYER, text: "_", useBox: true }), make("g", { text: "AB" })]);

      expect(runsOf(list)).toEqual(["p box", "g text x2"]);
    });

    it("should paint the text of a global TextDraw under the box of a player's own once the buffer is emptied between them", () => {
      const list = build([make("p", { scope: EScope.PLAYER, text: "CD", font: EFont.GOTHIC, position: { x: 200, y: 200 } }), make("q", { scope: EScope.PLAYER, text: "_", useBox: true, font: EFont.GOTHIC }), make("g", { text: "AB" })]);

      expect(runsOf(list)).toEqual(["g text x2", "q box", "p text x2"]);
    });
  });

  describe("for sprites and model previews beyond the 200 texture slots", () => {
    it("should paint 200 sprites and tell that the one after them holds no slot", () => {
      const list = build(many(201, "s", { font: EFont.SPRITE, text: "hud:radardisc" }));

      expect(list.commands).toHaveLength(200);
      expect(list.commands.every(command => command.kind === ECommandKind.SPRITE)).toBe(true);
      expect(list.commands.map(command => command.textdrawId)).toEqual(Array.from({ length: 200 }, (_, index) => `s${index}`));
      expect(list.textdraws.filter(textdraw => textdraw.slotless).map(textdraw => textdraw.id)).toEqual(["s200"]);

      // The client prints the text of the last one, which is still in the font buffer when the frame ends.
      expect(list.flushes).toEqual([{ cause: EFlushCause.END, start: 200, end: 200 }]);
    });

    it("should serve the sprites before the model previews, each kind in the order it is drawn", () => {
      const list = build([make("p0", { font: EFont.PREVIEW }), ...many(199, "s", { font: EFont.SPRITE, text: "hud:radardisc" }), make("p1", { font: EFont.PREVIEW }), make("p2", { font: EFont.PREVIEW })]);

      expect(runsOf(list).slice(0, 2)).toEqual(["p0 preview", "s0 sprite"]);
      expect(list.commands).toHaveLength(200);
      expect(list.textdraws.filter(textdraw => textdraw.slotless).map(textdraw => textdraw.id)).toEqual(["p1", "p2"]);
    });

    it("should count the slots over global and per-player TextDraws together, in the order they are drawn", () => {
      const list = build([...many(2, "p", { scope: EScope.PLAYER, font: EFont.SPRITE, text: "hud:radardisc" }), ...many(199, "g", { font: EFont.SPRITE, text: "hud:radardisc" })]);

      expect(list.textdraws.filter(textdraw => textdraw.slotless).map(textdraw => textdraw.id)).toEqual(["p1"]);
    });

    it("should empty the font buffer when a TextDraw without a slot is drawn, since the client prints it as text", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const late = make("late", { font: EFont.SPRITE, text: "hud:radardisc" });
      const text = make("a", { text: "AB" });
      const box = make("b", { text: "CD", useBox: true });
      const served = build([text, ...sprites, box]);
      const unserved = build([text, ...sprites, late, box]);

      expect(runsOf(served).slice(200)).toEqual(["b box", "a text x2", "b text x2"]);
      expect(served.flushes).toEqual([{ cause: EFlushCause.END, start: 201, end: 205 }]);
      expect(runsOf(unserved).slice(200)).toEqual(["a text x2", "b box", "b text x2"]);

      // The text of the sprite without a slot is emptied in its turn, for the text that is printed after it,
      // once the box of that text is painted. It paints nothing.
      expect(unserved.flushes).toEqual([
        { cause: EFlushCause.SHEET, start: 200, end: 202 },
        { cause: EFlushCause.SHEET, start: 203, end: 203 },
        { cause: EFlushCause.END, start: 203, end: 205 },
      ]);
    });

    it("should empty the font buffer of the text of a TextDraw without a slot before the text after it is written", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const late = make("late", { font: EFont.SPRITE, text: "hud:radardisc" });
      const list = build([...many(4, "t", { text: TWENTY }), ...sprites, late, ...many(7, "u", { text: TWENTY })]);

      // The seven lines take 504 bytes of the buffer, which they could not with the 64 bytes of the sprite's text still in it.
      expect(list.flushes).toEqual([
        { cause: EFlushCause.SHEET, start: 200, end: 280 },
        { cause: EFlushCause.SHEET, start: 280, end: 280 },
        { cause: EFlushCause.END, start: 280, end: 420 },
      ]);
    });

    it("should have the text after a TextDraw without a slot find the buffer last emptied on a line", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const late = make("late", { font: EFont.SPRITE, text: "hud:radardisc" });
      const shadowed = many(4, "t", { text: TWENTY, shadow: 2 });
      const text = make("a", { text: "~r~~h~A~n~B" });
      const served = build([...shadowed, ...sprites, text]);
      const unserved = build([...shadowed, ...sprites, late, text]);

      // The buffer was emptied on the shadow of the fourth TextDraw, so the second line starts in the gray of the text.
      expect(served.commands.slice(-2).map(command => command.color)).toEqual([0xFF252BFF, 0xFFFFFFFF]);

      // The text of the sprite without a slot is emptied from the buffer in its turn, and its last print is a line.
      expect(unserved.commands.slice(-2).map(command => command.color)).toEqual([0xFF252BFF, 0xFF3740FF]);
    });

    it("should empty nothing for a TextDraw without a slot that finds nothing in the font buffer, and leave its text there for the next text to empty", () => {
      const list = build([...many(202, "s", { font: EFont.SPRITE, text: "hud:radardisc" }), make("a", { text: "AB" })]);

      expect(list.flushes).toEqual([{ cause: EFlushCause.SHEET, start: 200, end: 200 }, { cause: EFlushCause.END, start: 200, end: 202 }]);
    });

    it("should leave the text of a TextDraw without a slot in the font buffer while the sprites after it are drawn, for the next text to empty", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const list = build([make("early", { font: EFont.PREVIEW, text: "AB" }), ...sprites, make("a", { text: "_", useBox: true })]);

      // The 200 sprites take every slot, and the model preview that is drawn before them is left without one.
      expect(list.textdraws.at(0)).toEqual({ id: "early", clickArea: null, slotless: true });
      expect(list.commands.map(command => command.textdrawId)).toEqual([...sprites.map(sprite => sprite.id), "a"]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.SHEET, start: 201, end: 201 }, { cause: EFlushCause.END, start: 201, end: 201 }]);
    });

    it("should tell the text of a sprite without a slot from that of a model preview without one, and empty the buffer between the two", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const list = build([...sprites, make("sprite", { font: EFont.SPRITE, text: "hud:radardisc" }), make("preview", { font: EFont.PREVIEW, text: "AB" }), make("other", { font: EFont.PREVIEW, text: "CD" })]);

      expect(list.flushes).toEqual([{ cause: EFlushCause.SHEET, start: 200, end: 200 }, { cause: EFlushCause.END, start: 200, end: 200 }]);
    });

    it("should keep the texts of sprites without a slot together in the font buffer until it has no room left", () => {
      const init = { font: EFont.SPRITE, text: "hud:radardisc", shadow: 2 };

      // Each of them prints twice, 64 bytes a print. The eighth print finds 448 bytes in use, and the buffer is emptied for it.
      expect(build(many(203, "s", init)).flushes).toEqual([{ cause: EFlushCause.END, start: 200, end: 200 }]);
      expect(build(many(204, "s", init)).flushes).toEqual([{ cause: EFlushCause.FULL, start: 200, end: 200 }, { cause: EFlushCause.END, start: 200, end: 200 }]);
    });

    it("should not empty the font buffer for a TextDraw without a slot whose text ends in a space, of which the game prints no line", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const list = build([make("a", { text: "AB" }), ...sprites, make("late", { font: EFont.SPRITE, text: "hud:radardisc " }), make("b", { text: "_", useBox: true })]);

      expect(runsOf(list).slice(200)).toEqual(["b box", "a text x2"]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.END, start: 201, end: 203 }]);
    });

    it("should empty it for a text that ends in a space when a line of that text is printed all the same, at a new line token or where the limit breaks it", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });

      for (const init of [{ text: "hud~n~radardisc " }, { text: "hud radardisc ", textSize: { x: 5, y: 0 } }]) {
        const list = build([make("a", { text: "AB" }), ...sprites, make("late", { font: EFont.SPRITE, ...init }), make("b", { text: "_", useBox: true })]);

        expect(runsOf(list).slice(200)).toEqual(["a text x2", "b box"]);
      }
    });

    it("should leave the font buffer alone for a TextDraw without a slot whose text the game prints nothing of", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const text = make("a", { text: "AB" });
      const box = make("b", { text: "_", useBox: true });

      for (const hidden of ["", "*hud:radardisc"]) {
        const list = build([text, ...sprites, make("late", { font: EFont.PREVIEW, text: hidden }), box]);

        expect(list.textdraws.at(-2)).toEqual({ id: "late", clickArea: null, slotless: true });
        expect(runsOf(list).slice(200)).toEqual(["b box", "a text x2"]);
        expect(list.flushes).toEqual([{ cause: EFlushCause.END, start: 201, end: 203 }]);
      }
    });

    it("should go by the text with the names of keys in it to tell whether the game prints a TextDraw without a slot", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const textdraws = [make("a", { text: "AB" }), ...sprites, make("late", { font: EFont.PREVIEW, text: "~k~~PED_SPRINT~" }), make("b", { text: "_", useBox: true })];

      // With no name for the key the text comes to nothing, and the game prints nothing of it.
      expect(runsOf(buildDisplayList(textdraws, DATA, CANVAS, {})).slice(200)).toEqual(["b box", "a text x2"]);
      expect(runsOf(buildDisplayList(textdraws, DATA, CANVAS, { PED_SPRINT: "AB" })).slice(200)).toEqual(["a text x2", "b box"]);
    });

    it("should paint the box of a TextDraw without a slot at once, as high as the lines its text breaks into, and no glyph of that text", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const list = build([...sprites, make("late", { font: EFont.PREVIEW, text: "AB~n~CD", useBox: true, boxColor: 0x11223344, textSize: { x: 100, y: 0 }, outline: 1 })]);

      expect(list.commands.slice(200)).toEqual([{ kind: ECommandKind.RECTANGLE, textdrawId: "late", rectangle: { left: 6, top: 46, right: 104, bottom: 72 }, color: 0x11223344 }]);
    });

    it("should paint that box before the text the font buffer holds, which the first print of the TextDraw empties the buffer of", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const list = build([make("a", { text: "AB" }), ...sprites, make("late", { font: EFont.SPRITE, text: "hud:radardisc", useBox: true })]);

      expect(runsOf(list).slice(200)).toEqual(["late box", "a text x2"]);
      expect(list.flushes).toEqual([{ cause: EFlushCause.SHEET, start: 201, end: 203 }, { cause: EFlushCause.END, start: 203, end: 203 }]);
    });

    it("should paint a box of 8 pixels for a TextDraw without a slot whose text ends in a space, and leave the font buffer alone", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const list = build([make("a", { text: "AB" }), ...sprites, make("late", { font: EFont.SPRITE, text: "hud:radardisc ", useBox: true, textSize: { x: 100, y: 0 } })]);

      expect(list.commands.at(200)).toMatchObject({ kind: ECommandKind.RECTANGLE, textdrawId: "late", rectangle: { left: 6, top: 46, right: 104, bottom: 54 } });
      expect(list.flushes).toEqual([{ cause: EFlushCause.END, start: 201, end: 203 }]);
    });

    it("should paint the buttons of the text of a TextDraw without a slot when the buffer is emptied of it", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const list = build([...sprites, make("late", { font: EFont.PREVIEW, text: "AB~u~" }), make("b", { text: "_", useBox: true })]);

      expect(runsOf(list).slice(200)).toEqual(["b box", "late button"]);
      expect(list.commands.at(201)).toMatchObject({ kind: ECommandKind.BUTTON, button: EButton.UP, rectangle: { left: 10, top: 51, right: 18.5, bottom: 59.5 } });
      expect(list.flushes).toEqual([{ cause: EFlushCause.SHEET, start: 201, end: 202 }, { cause: EFlushCause.END, start: 202, end: 202 }]);
    });

    it("should store the click area of text for a TextDraw without a slot, and none when its text is empty", () => {
      const sprites = many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" });
      const init = { font: EFont.SPRITE, selectable: true, position: { x: 320, y: 200 }, textSize: { x: 20, y: 100 }, alignment: EAlignment.CENTER };
      const list = build([make("held", { ...init, text: "hud:radardisc" }), ...sprites.slice(1), make("late", { ...init, text: "hud:radardisc" }), make("empty", { ...init, text: "" }), make("plain", { ...init, text: "hud:radardisc", selectable: false })]);

      expect(list.textdraws.at(0)).toEqual({ id: "held", clickArea: { left: 320, top: 200, right: 340, bottom: 300 }, slotless: false });
      expect(list.textdraws.at(-3)).toEqual({ id: "late", clickArea: { left: 270, top: 200, right: 370, bottom: 220 }, slotless: true });
      expect(list.textdraws.at(-2)).toEqual({ id: "empty", clickArea: null, slotless: true });
      expect(list.textdraws.at(-1)).toEqual({ id: "plain", clickArea: null, slotless: true });
    });

    it("should give no slot to a sprite the client does not create, which leaves it to the next one", () => {
      const list = build([make("long", { font: EFont.SPRITE, text: `hud:${"a".repeat(796)}` }), ...many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" })]);

      expect(list.commands).toHaveLength(200);
      expect(list.textdraws.some(textdraw => textdraw.slotless)).toBe(false);
    });
  });

  describe("for the click areas", () => {
    it("should store the click area of every selectable TextDraw, in the order the game draws them", () => {
      const list = build([
        make("p", { scope: EScope.PLAYER, text: "A", selectable: true, position: { x: 100, y: 50 }, textSize: { x: 300, y: 20 } }),
        make("a", { text: "A", selectable: true, position: { x: 320, y: 200 }, textSize: { x: 20, y: 100 }, alignment: EAlignment.CENTER }),
        make("b", { text: "A", selectable: false, position: { x: 100, y: 50 }, textSize: { x: 300, y: 20 } }),
        make("c", { font: EFont.PREVIEW, selectable: true, position: { x: 100, y: 50 }, textSize: { x: 30, y: 40 } }),
      ]);

      expect(list.textdraws).toEqual([
        { id: "a", clickArea: { left: 270, top: 200, right: 370, bottom: 220 }, slotless: false },
        { id: "b", clickArea: null, slotless: false },
        { id: "c", clickArea: { left: 100, top: 50, right: 130, bottom: 90 }, slotless: false },
        { id: "p", clickArea: { left: 100, top: 50, right: 300, bottom: 70 }, slotless: false },
      ]);
    });
  });

  describe("for what it is given", () => {
    it("should change nothing of it", () => {
      const textdraws = Object.freeze([
        Object.freeze(make("a", { text: "A~u~B~n~C", useBox: true, shadow: 2, selectable: true })),
        Object.freeze(make("b", { font: EFont.SPRITE, text: "hud:radardisc" })),
        Object.freeze(make("c", { scope: EScope.PLAYER, font: EFont.PREVIEW })),
      ]);

      expect(() => buildDisplayList(textdraws, Object.freeze(DATA), Object.freeze(CANVAS), Object.freeze({ PED_SPRINT: "SPACE" }))).not.toThrow();
    });

    it("should give the same list for the same TextDraws, every time", () => {
      const textdraws = [make("a", { text: "A~u~B~n~C", useBox: true, shadow: 2 }), make("b", { font: EFont.SPRITE, text: "hud:radardisc" }), make("c", { text: TWENTY, outline: 2 })];

      expect(build(textdraws)).toEqual(build(textdraws));
    });

    it("should give a list that is plain data", () => {
      const list = build([make("a", { text: "A~u~B", useBox: true, shadow: 2, selectable: true }), make("b", { font: EFont.SPRITE, text: "hud:radardisc" }), make("c", { font: EFont.PREVIEW })]);

      expect(JSON.parse(JSON.stringify(list))).toEqual(list);
    });
  });
});

describe("summarizeDisplayList", () => {
  it("should count nothing for a screen with nothing on it", () => {
    expect(summarizeDisplayList(build([]))).toEqual({ quads: 0, flushes: 0, textdraws: [] });
  });

  it("should count one quad for a box, a sprite and a model preview, and one for each glyph", () => {
    const list = build([
      make("a", { text: "_", useBox: true }),
      make("b", { font: EFont.SPRITE, text: "hud:radardisc" }),
      make("c", { font: EFont.PREVIEW }),
      make("d", { text: "ABC" }),
    ]);

    expect(summarizeDisplayList(list)).toEqual({
      quads: 6,
      flushes: 1,
      textdraws: [{ id: "a", quads: 1 }, { id: "b", quads: 1 }, { id: "c", quads: 1 }, { id: "d", quads: 3 }],
    });
  });

  it("should count two quads for a glyph with a shadow, nine with an outline, and one for a button", () => {
    const list = build([make("a", { text: "AB", shadow: 2 }), make("b", { text: "AB", outline: 1 }), make("c", { text: "A~u~B", shadow: 2 })]);

    expect(summarizeDisplayList(list).textdraws).toEqual([{ id: "a", quads: 4 }, { id: "b", quads: 18 }, { id: "c", quads: 5 }]);
  });

  it("should count the five TextDraws of the reference: 41 quads each, and the buffer emptied twice", () => {
    const list = build(["1", "2", "3", "4", "5"].map(id => make(id, { text: TWENTY, useBox: true, shadow: 2 })));

    expect(summarizeDisplayList(list)).toEqual({
      quads: 205,
      flushes: 2,
      textdraws: [{ id: "1", quads: 41 }, { id: "2", quads: 41 }, { id: "3", quads: 41 }, { id: "4", quads: 41 }, { id: "5", quads: 41 }],
    });
  });

  it("should list the TextDraws the game paints nothing for, with no quad", () => {
    const list = build([
      make("empty", { text: "", useBox: true }),
      make("star", { text: "*AB", useBox: true }),
      make("blank", { text: "_" }),
      make("long", { text: "A".repeat(800) }),
      make("unnamed", { font: EFont.SPRITE, text: "no colon" }),
    ]);

    expect(summarizeDisplayList(list)).toEqual({
      quads: 0,
      flushes: 1,
      textdraws: [{ id: "empty", quads: 0 }, { id: "star", quads: 0 }, { id: "blank", quads: 0 }, { id: "long", quads: 0 }, { id: "unnamed", quads: 0 }],
    });
  });

  it("should count no quad for a sprite that holds no texture slot, and the time the buffer is emptied of its text", () => {
    const summary = summarizeDisplayList(build(many(201, "s", { font: EFont.SPRITE, text: "hud:radardisc" })));

    expect(summary.quads).toBe(200);
    expect(summary.flushes).toBe(1);
    expect(summary.textdraws.at(199)).toEqual({ id: "s199", quads: 1 });
    expect(summary.textdraws.at(200)).toEqual({ id: "s200", quads: 0 });
  });

  it("should count the box and the buttons of a sprite that holds no texture slot", () => {
    const summary = summarizeDisplayList(build([...many(200, "s", { font: EFont.SPRITE, text: "hud:radardisc" }), make("late", { font: EFont.SPRITE, text: "A~u~B~d~", useBox: true })]));

    expect(summary.textdraws.at(200)).toEqual({ id: "late", quads: 3 });
  });

  it("should list the TextDraws in the order the game draws them", () => {
    const list = build([make("p", { scope: EScope.PLAYER, text: "AB" }), make("g", { text: "A" })]);

    expect(summarizeDisplayList(list).textdraws).toEqual([{ id: "g", quads: 1 }, { id: "p", quads: 2 }]);
  });

  it("should count every time the buffer is emptied, also when the prints it held draw nothing", () => {
    const list = build([make("a", { text: "_" }), make("b", { text: "_", font: EFont.GOTHIC }), make("c", { text: "_" })]);

    expect(summarizeDisplayList(list)).toMatchObject({ quads: 0, flushes: 3 });
  });

  it("should not change the list it is given", () => {
    const list = build([make("a", { text: "AB", useBox: true })]);
    const before = JSON.stringify(list);

    summarizeDisplayList(Object.freeze(list));

    expect(JSON.stringify(list)).toBe(before);
  });
});
