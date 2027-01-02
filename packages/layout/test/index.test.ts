import type { IFontTable } from "@satd/fonts";
import type { TTextDrawInit } from "@satd/model";

import type {
  IBox,
  IButtonCommand,
  ICheckedText,
  IColoredText,
  IDisplayList,
  IDisplaySummary,
  IDrawnTextDraw,
  IFlush,
  IFontBuffer,
  IFontState,
  IGlyphCommand,
  IGlyphRun,
  IGlyphSet,
  IHeldPrint,
  ILaidTextDraw,
  ILine,
  ILineSpan,
  IPlacedButton,
  IPlacedGlyph,
  IPlacedGlyphs,
  IPreviewCommand,
  IPreviewLayout,
  IPrint,
  IReadText,
  IRectangle,
  IRectangleCommand,
  IScreen,
  IScreenLayout,
  ISpan,
  ISpriteCommand,
  ISpriteLayout,
  ISpriteName,
  IStep,
  ITextCode,
  ITextDrawQuads,
  ITextExtent,
  ITextLayout,
  ITextPiece,
  ITextPlace,
  ITextShade,
  ITextTrace,
  IToken,
  ITracedLine,
  IWalk,
  TButton,
  TColoringProblem,
  TCommand,
  TCommandKind,
  TFlushCause,
  TKeyNames,
  TLayout,
  TLayoutKind,
  TPrintKind,
  TPrintSheet,
  TRun,
  TSpriteSource,
  TTextColor,
  TTokenKind,
} from "../src/index.ts";

import { isObject } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA, APPROXIMATE_WIDTH, parseFontData } from "@satd/fonts";
import { createDocument, createTextDraw, DEFAULT_TEXTDRAW, EAlignment, EFont, EScope, parseDocument, serializeDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import * as layout from "../src/index.ts";



/**
 * @description
 * Two tables of made-up widths, which are nothing like the game's
 */
const TABLES: readonly [IFontTable, IFontTable] = [
  { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 23 + 4), unproportional: 26, replacementSpace: 9 },
  { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 19 + 6), unproportional: 21, replacementSpace: 14 },
];

/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * Freeze a value and everything it holds, so that changing any of it throws
 *
 * @param value - The value to freeze
 * @returns The same value, frozen
 */
function freeze<T>(value: T): T {
  if (isObject(value) || Array.isArray(value)) {
    Object.values(value).forEach(freeze);
  }

  return Object.freeze(value);
}

/**
 * @description
 * List every place a layout gives out, in pixels: where its lines and its prints start, and the edges of every
 * rectangle it holds. Its click area is left out, since the client stores that one in whole pixels.
 *
 * @param result - The layout
 * @returns The places, in no order that matters
 */
function placesOf(result: TLayout): Array<number> {
  if (result.kind !== layout.ELayoutKind.TEXT) {
    return [...Object.values(result.rectangle), ...Object.values(result.bounds)];
  }

  return [
    ...result.lines.flatMap(line => [line.x, line.y, line.width]),
    ...result.prints.flatMap(print => [print.x, print.y]),
    ...result.prints.flatMap(print => [...print.glyphs, ...print.buttons]).flatMap(drawn => Object.values(drawn.rectangle)),
    ...Object.values(result.box?.rectangle ?? {}),
    ...Object.values(result.bounds ?? {}),
  ];
}

/**
 * @description
 * Write a fonts.dat that holds two tables, in the shape of the game's own
 *
 * @param tables - The tables to write
 * @returns The bytes of the file
 */
function writeFile(tables: readonly [IFontTable, IFontTable]): Uint8Array {
  const lines = tables.flatMap((table, id) => [
    "[FONT_ID]",
    `${id}`,
    "[PROP]",
    ...Array.from({ length: 26 }, (_, row) => table.widths.slice(row * 8, row * 8 + 8).join("  ")),
    "[UNPROP]",
    `${table.unproportional}`,
    "[REPLACEMENT_SPACE_CHAR]",
    `${table.replacementSpace}`,
    "",
  ]);

  return Uint8Array.from(["# made up for the tests", "[TOTAL_FONTS]", "2", "", ...lines].join("\r\n"), character => character.charCodeAt(0));
}

/**
 * @description
 * A few TextDraws of every kind, with values that are not round numbers
 */
const TEXTDRAWS: ReadonlyArray<Partial<TTextDrawInit>> = [
  { text: "Hello ~r~World~n~~h~and ~u~ more", position: { x: 12.3, y: 45.6 }, letterSize: { x: 0.37, y: 1.61 }, useBox: true, textSize: { x: 97.7, y: 33.3 } },
  { text: "Centered text that wraps", alignment: EAlignment.CENTER, position: { x: 333.3, y: 222.2 }, textSize: { x: 11.1, y: 77.7 }, outline: 1, useBox: true },
  { text: "Right aligned text that wraps", alignment: EAlignment.RIGHT, position: { x: 111.1, y: 99.9 }, font: EFont.PRICEDOWN, shadow: 3 },
  { text: "LD_SPAC:white", font: EFont.SPRITE, position: { x: 7.7, y: 8.8 }, textSize: { x: -33.3, y: 44.4 } },
  { text: "_", font: EFont.PREVIEW, position: { x: 500.5, y: 300.3 }, textSize: { x: 66.6, y: 77.7 } },
];

describe("the layout", () => {
  it("should export its constants, enums and helpers, and nothing else", () => {
    expect(Object.keys(layout).sort()).toEqual([
      "BOX_LINE_COUNTS",
      "BOX_PADDING",
      "BUTTON_BOTTOM",
      "BUTTON_TOP",
      "BUTTON_WIDTH",
      "DEFAULT_KEY_NAMES",
      "EButton",
      "EColoringProblem",
      "ECommandKind",
      "EFlushCause",
      "ELayoutKind",
      "EMPTY_FONT_BUFFER",
      "EPrintKind",
      "ESpriteSource",
      "ETextColor",
      "ETokenKind",
      "FONT_BUFFER_ROOM",
      "GLYPH_BATCH_SIZE",
      "GLYPH_RUN",
      "LIGHTER_SCALE",
      "LIGHTER_TOKEN",
      "LINE_GAP",
      "LONG_KEY_TEXT",
      "MAX_MEASURED_LENGTH",
      "NEW_LINE_TOKEN",
      "NO_KEY_NAMES",
      "OUTLINE_DIRECTIONS",
      "PRINT_ALIGNMENT",
      "PRINT_STATE_SIZE",
      "RIGHT_JUSTIFY_WRAP",
      "SHADOW_DIRECTIONS",
      "SMALL_ONLY_TOKEN",
      "SPRITE_LIBRARIES",
      "TOKEN_BUTTONS",
      "TOKEN_COLORS",
      "TOKEN_LENGTH",
      "UNIT_X",
      "UNIT_Y",
      "UNMATCHED_TILDE_TEXT",
      "applyToken",
      "breakLines",
      "buildDisplayList",
      "checkText",
      "colorText",
      "countCommands",
      "createDisplayList",
      "createSpan",
      "cutPieces",
      "findClickedTextDraw",
      "findEmptied",
      "findNearestShade",
      "findPaintedTextDraws",
      "findShade",
      "findSlotless",
      "findTopTextDraw",
      "getAdvance",
      "getBoxRectangle",
      "getClickArea",
      "getCopyDirections",
      "getGlyphShare",
      "getLinePitch",
      "getNextShade",
      "getPixelsPerUnit",
      "getRuns",
      "getShadeDistance",
      "getTextBounds",
      "getTextExtent",
      "growSpan",
      "insertKeyNames",
      "isFontBufferEmptied",
      "isFontSheet",
      "isKeyToken",
      "isMovedTextDraw",
      "isOnScreen",
      "isPointInRectangle",
      "isSameShade",
      "isTextPrinted",
      "layoutScreenFrom",
      "layoutTextDraw",
      "layoutTextDrawFrom",
      "layoutWhole",
      "listCodes",
      "listLetterColors",
      "listPrints",
      "listShades",
      "measurePiece",
      "normalizeRectangle",
      "paintPrints",
      "paintTextDraws",
      "parseSpriteName",
      "parseToken",
      "placeGlyphs",
      "printLine",
      "readCut",
      "readGlyphs",
      "readPens",
      "readPlace",
      "readText",
      "readWalks",
      "standText",
      "summarizeDisplayList",
      "toBytePlaces",
      "toDrawOrder",
      "toFontBuffer",
      "toFontState",
      "toGlyphRun",
      "toGlyphScale",
      "toLighter",
      "toOrigins",
      "toPrintedText",
      "toShadeColor",
      "toSpanRectangle",
      "toSpriteRectangle",
      "toTextLayout",
      "toTextPosition",
      "toTextWidth",
      "traceText",
      "writeFontBuffer",
      "writeShade",
    ]);
  });

  it("should export its types", () => {
    expectType<IBox>();
    expectType<IButtonCommand>();
    expectType<ICheckedText>();
    expectType<IColoredText>();
    expectType<IDisplayList>();
    expectType<IDisplaySummary>();
    expectType<IDrawnTextDraw>();
    expectType<IFlush>();
    expectType<IFontBuffer>();
    expectType<IFontState>();
    expectType<IGlyphCommand>();
    expectType<IGlyphRun>();
    expectType<IGlyphSet>();
    expectType<IHeldPrint>();
    expectType<ILaidTextDraw>();
    expectType<ILine>();
    expectType<ILineSpan>();
    expectType<IPlacedButton>();
    expectType<IPlacedGlyph>();
    expectType<IPlacedGlyphs>();
    expectType<IPreviewCommand>();
    expectType<IPreviewLayout>();
    expectType<IPrint>();
    expectType<IReadText>();
    expectType<IRectangle>();
    expectType<IRectangleCommand>();
    expectType<IScreen>();
    expectType<IScreenLayout>();
    expectType<ISpan>();
    expectType<ISpriteCommand>();
    expectType<ISpriteLayout>();
    expectType<ISpriteName>();
    expectType<IStep>();
    expectType<ITextCode>();
    expectType<ITextDrawQuads>();
    expectType<ITextExtent>();
    expectType<ITextLayout>();
    expectType<ITextPiece>();
    expectType<ITextPlace>();
    expectType<ITextShade>();
    expectType<ITextTrace>();
    expectType<IToken>();
    expectType<ITracedLine>();
    expectType<IWalk>();
    expectType<TButton>();
    expectType<TColoringProblem>();
    expectType<TCommand>();
    expectType<TCommandKind>();
    expectType<TFlushCause>();
    expectType<TKeyNames>();
    expectType<TLayout>();
    expectType<TLayoutKind>();
    expectType<TPrintKind>();
    expectType<TPrintSheet>();
    expectType<TRun>();
    expectType<TSpriteSource>();
    expectType<TTextColor>();
    expectType<TTokenKind>();
  });

  it("should lay a text out with the font data read from a file", () => {
    const [error, parsed] = parseFontData(writeFile(TABLES));
    const textdraw = createTextDraw({ id: "a", name: "a", text: "AB CD", position: { x: 100, y: 50 }, letterSize: { x: 1, y: 1 }, shadow: 0 });
    const result = layout.layoutTextDraw(textdraw, parsed!.data, { width: 640, height: 448 });

    expect(error).toBeNull();
    expect(result).toMatchObject({
      kind: layout.ELayoutKind.TEXT,
      lines: [{ bytes: [65, 66, 32, 67, 68], x: 100, y: 50, width: 174 }],
      bounds: { left: 100, top: 50, right: 191, bottom: 60 },
    });
  });

  it("should lay a text out before any file is given, with the stand-in font data", () => {
    const textdraw = createTextDraw({ id: "a", name: "a", text: "AB CD", position: { x: 100, y: 50 }, letterSize: { x: 1, y: 1 }, shadow: 0 });
    const result = layout.layoutTextDraw(textdraw, APPROXIMATE_FONT_DATA, { width: 640, height: 448 });

    expect(result).toMatchObject({ lines: [{ x: 100, y: 50, width: 100 + 5 * APPROXIMATE_WIDTH }] });
  });

  it("should lay out the TextDraw a script creates and sets nothing of: a blank with a shadow, and no box", () => {
    const textdraw = createTextDraw({ id: "a", name: "a" });
    const result = layout.layoutTextDraw(textdraw, { tables: TABLES }, { width: 1920, height: 1080 });

    expect(DEFAULT_TEXTDRAW.text).toBe("_");
    expect(result).toMatchObject({
      kind: layout.ELayoutKind.TEXT,
      lines: [{ bytes: [95], x: 0, y: 0 }],
      prints: [{ kind: layout.EPrintKind.SHADOW, x: 6, glyphs: [] }, { kind: layout.EPrintKind.LINE, x: 0, y: 0, glyphs: [] }],
      box: null,
      clickArea: null,
      bounds: null,
    });
  });

  it("should lay the texts of a screen out one after the other, each from the font buffer the one before it left", () => {
    const screen = { width: 640, height: 448 };
    const title = createTextDraw({ id: "a", name: "a", text: "~y~~h~Rules of the server~n~Read them all", outline: 1 });
    const sprite = createTextDraw({ id: "b", name: "b", text: "hud:radardisc", font: EFont.SPRITE });
    const footer = createTextDraw({ id: "c", name: "c", text: "~n~Page 1", font: EFont.MENU, shadow: 0 });
    const first = layout.layoutTextDraw(title, { tables: TABLES }, screen);
    const second = layout.layoutTextDraw(sprite, { tables: TABLES }, screen);

    expect(first).toMatchObject({ kind: layout.ELayoutKind.TEXT, buffer: { used: 340, sheet: "font1", emptiedOnCopy: true } });
    expect(second).toMatchObject({ kind: layout.ELayoutKind.SPRITE });
    expect(second).not.toHaveProperty("buffer");

    const third = layout.layoutTextDraw(footer, { tables: TABLES }, screen, {}, first?.kind === layout.ELayoutKind.TEXT ? first.buffer : layout.EMPTY_FONT_BUFFER);
    const alone = layout.layoutTextDraw(footer, { tables: TABLES }, screen);

    expect(third).toMatchObject({ prints: [{ emptiesBuffer: true, glyphs: [] }, { emptiesBuffer: false }], buffer: { used: 108, sheet: "font2", emptiedOnCopy: false } });
    expect(alone).toMatchObject({ prints: [{ emptiesBuffer: false, glyphs: [] }, { emptiesBuffer: false }], buffer: { used: 108, sheet: "font2", emptiedOnCopy: false } });
  });

  it("should list what the game paints for the TextDraws of a document, and tell what is on top and what a click lands on", () => {
    const screen = { width: 640, height: 448 };
    const document = createDocument({
      name: "Menu",
      textdraws: [
        createTextDraw({ id: "hint", name: "hint", scope: EScope.PLAYER, text: "Press ~k~~PED_SPRINT~", position: { x: 20, y: 300 }, shadow: 0 }),
        createTextDraw({ id: "title", name: "title", text: "Menu", position: { x: 20, y: 20 }, letterSize: { x: 1, y: 2 }, shadow: 0, selectable: true, textSize: { x: 200, y: 30 } }),
        createTextDraw({ id: "panel", name: "panel", text: "_", position: { x: 10, y: 10 }, letterSize: { x: 1, y: 10 }, useBox: true, textSize: { x: 300, y: 0 } }),
        createTextDraw({ id: "icon", name: "icon", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 250, y: 20 }, textSize: { x: 40, y: 40 }, selectable: true }),
      ],
    });
    const list = layout.buildDisplayList(document.textdraws, APPROXIMATE_FONT_DATA, screen, { PED_SPRINT: "SPACE" });

    expect(list.textdraws.map(textdraw => textdraw.id)).toEqual(["title", "panel", "icon", "hint"]);
    expect(list.commands.map(command => `${command.textdrawId} ${command.kind}`)).toEqual([
      `panel ${layout.ECommandKind.RECTANGLE}`,
      `icon ${layout.ECommandKind.SPRITE}`,
      ...Array.from({ length: 4 }).fill(`title ${layout.ECommandKind.GLYPH}`),
      ...Array.from({ length: 10 }).fill(`hint ${layout.ECommandKind.GLYPH}`),
    ]);
    expect(list.flushes).toEqual([{ cause: layout.EFlushCause.END, start: 2, end: 16 }]);
    expect(layout.findTopTextDraw(list, { x: 30, y: 30 })).toBe("title");
    expect(layout.findTopTextDraw(list, { x: 200, y: 80 })).toBe("panel");
    expect(layout.findTopTextDraw(list, { x: 260, y: 30 })).toBe("icon");
    expect(layout.findClickedTextDraw(list, { x: 30, y: 30 })).toBe("title");
    expect(layout.findClickedTextDraw(list, { x: 260, y: 30 })).toBe("icon");
    expect(layout.findClickedTextDraw(list, { x: 200, y: 80 })).toBeNull();
    expect(layout.summarizeDisplayList(list)).toEqual({
      quads: 16,
      flushes: 1,
      textdraws: [{ id: "title", quads: 4 }, { id: "panel", quads: 1 }, { id: "icon", quads: 1 }, { id: "hint", quads: 10 }],
    });
  });

  it("should list the same for a document that was saved and opened again", () => {
    const screen = { width: 1366, height: 768 };
    const document = createDocument({ name: "Screen", textdraws: TEXTDRAWS.map((init, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, selectable: true, ...init })) });
    const [error, opened] = parseDocument(serializeDocument(document));

    expect(error).toBeNull();
    expect(layout.buildDisplayList(opened!.textdraws, { tables: TABLES }, screen)).toEqual(layout.buildDisplayList(document.textdraws, { tables: TABLES }, screen));
  });

  it("should paint every place of a display list in 32-bit floats, as the game does", () => {
    const textdraws = TEXTDRAWS.map((init, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, ...init }));

    for (const screen of [{ width: 640, height: 480 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 2560, height: 1080 }]) {
      const places = layout.buildDisplayList(textdraws, { tables: TABLES }, screen).commands.flatMap(command => Object.values(command.rectangle));

      expect(places.length).toBeGreaterThan(0);
      expect(places.filter(place => Math.fround(place) !== place)).toEqual([]);
    }
  });

  it("should change nothing of what it is given", () => {
    const data = freeze({ tables: TABLES });
    const screen = freeze({ width: 1366, height: 768 });
    const names = freeze({ PED_SPRINT: "SPACE" });

    for (const init of TEXTDRAWS) {
      const textdraw = freeze(createTextDraw({ id: "a", name: "a", selectable: true, ...init }));

      expect(() => layout.layoutTextDraw(textdraw, data, screen, names)).not.toThrow();
    }
  });

  it("should give the same layout for the same TextDraw, every time", () => {
    for (const init of TEXTDRAWS) {
      const textdraw = createTextDraw({ id: "a", name: "a", selectable: true, ...init });
      const screen = { width: 1366, height: 768 };

      expect(layout.layoutTextDraw(textdraw, { tables: TABLES }, screen)).toEqual(layout.layoutTextDraw(textdraw, { tables: TABLES }, screen));
    }
  });

  it("should work every place it gives out in 32-bit floats, as the game does", () => {
    for (const init of TEXTDRAWS) {
      for (const screen of [{ width: 640, height: 480 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 2560, height: 1080 }]) {
        const result = layout.layoutTextDraw(createTextDraw({ id: "a", name: "a", selectable: true, ...init }), { tables: TABLES }, screen);
        const places = placesOf(result!);

        expect(places.length).toBeGreaterThan(0);
        expect(places.filter(place => Math.fround(place) !== place)).toEqual([]);
      }
    }
  });

  it("should not lay a text out the same on two screens of another shape", () => {
    const textdraw = createTextDraw({ id: "a", name: "a", text: "Hello World", position: { x: 320, y: 224 }, useBox: true, textSize: { x: 400, y: 0 } });
    const narrow = layout.layoutTextDraw(textdraw, { tables: TABLES }, { width: 640, height: 480 });
    const wide = layout.layoutTextDraw(textdraw, { tables: TABLES }, { width: 1920, height: 1080 });

    expect(narrow).toMatchObject({ box: { rectangle: { left: 316, right: 404 } } });
    expect(wide).toMatchObject({ box: { rectangle: { left: 956, right: 1204 } } });
  });
});
