import type { ITextDraw } from "@satd/model";

import type { ILaidTextDraw } from "../../src/types/laid-textdraw.type.ts";
import type { ITextLayout, TLayout } from "../../src/types/layout.type.ts";

import { invariant } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { createTextDraw, EAlignment, EFont, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EMPTY_FONT_BUFFER } from "../../src/consts/buffer.const.ts";
import { ECommandKind } from "../../src/enums/command-kind.enum.ts";
import { ELayoutKind } from "../../src/enums/layout-kind.enum.ts";
import { isMovedTextDraw, layoutTextDrawFrom } from "../../src/helpers/laid.helper.ts";
import { layoutTextDraw } from "../../src/helpers/layout.helper.ts";
import { cutPieces, toGlyphRun } from "../../src/helpers/piece.helper.ts";
import { findDifference } from "../builders/difference.builder.ts";
import { layoutPlainly } from "../builders/plain.builder.ts";
import { createRandom, FONT_DATA, MADE_UP_FONT_DATA, moveTextDraw, pick, randomFontBuffer, randomTextDraw, SCREENS } from "../builders/random.builder.ts";



/**
 * @description
 * How many texts and pictures are moved at random, eight times each
 */
const ROUNDS = 3000;

const SCREEN = { width: 1920, height: 1080 };

/**
 * @description
 * A buffer that holds some text of the first sheet
 */
const FILLED = { used: 104, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: false };

/**
 * @description
 * Make a text at (10, 20) that says "Text" unless told otherwise
 *
 * @param init - Whatever differs from that
 * @returns The TextDraw
 */
function make(init: Partial<ITextDraw> = {}): ITextDraw {
  return createTextDraw({ id: "a", name: "a", text: "Text", position: { x: 10, y: 20 }, textSize: { x: 200, y: 30 }, ...init });
}

/**
 * @description
 * Take the layout of a TextDraw that is drawn as text
 *
 * @param laid - The TextDraw, as it was laid out
 * @returns Its layout
 */
function textOf(laid: ILaidTextDraw): ITextLayout {
  invariant(laid.layout?.kind === ELayoutKind.TEXT, "the TextDraw is drawn as text");

  return laid.layout;
}

/**
 * @description
 * Take what shows of a text out of its layout, which the plain way of laying it out does not work out
 *
 * @param layout - The layout
 * @returns The rest of it
 */
function withoutExtent(layout: TLayout | null): unknown {
  return layout?.kind === ELayoutKind.TEXT ? Object.fromEntries(Object.entries(layout).filter(([key]) => key !== "extent")) : layout;
}

/**
 * @description
 * Count the glyphs of a layout
 *
 * @param layout - The layout
 * @returns How many glyphs its prints draw, which is none for a picture
 */
function countGlyphs(layout: TLayout | null): number {
  return layout?.kind === ELayoutKind.TEXT ? layout.prints.reduce((count, print) => count + print.glyphs.length, 0) : 0;
}

describe("isMovedTextDraw", () => {
  it("should hold for a TextDraw that was only moved, with the edge its lines wrap at, whatever it is called", () => {
    const text = make();

    expect(isMovedTextDraw(text, { ...text, position: { x: 15, y: 17 }, textSize: { x: 205, y: 30 } })).toBe(true);
    expect(isMovedTextDraw(text, { ...text, id: "b", name: "b", scope: EScope.PLAYER })).toBe(true);
  });

  it("should not hold for one that anything else of was changed", () => {
    const text = make();
    const others: ReadonlyArray<Partial<ITextDraw>> = [
      { text: "Other" },
      { font: EFont.MENU },
      { alignment: EAlignment.RIGHT },
      { letterSize: { x: 1, y: text.letterSize.y } },
      { letterSize: { x: text.letterSize.x, y: 3 } },
      { textSize: { x: 200, y: 31 } },
      { color: 1 },
      { useBox: true },
      { boxColor: 1 },
      { shadow: 1 },
      { outline: 1 },
      { backgroundColor: 1 },
      { proportional: false },
      { selectable: true },
      { preview: { ...text.preview, model: 1 } },
    ];

    for (const other of others) {
      expect(isMovedTextDraw(text, { ...text, ...other })).toBe(false);
    }
  });

  it("should not hold for a picture whose width was changed, which is no place", () => {
    const sprite = make({ font: EFont.SPRITE });

    expect(isMovedTextDraw(sprite, { ...sprite, position: { x: 15, y: 20 } })).toBe(true);
    expect(isMovedTextDraw(sprite, { ...sprite, textSize: { x: 201, y: 30 } })).toBe(false);
  });
});

describe("layoutTextDrawFrom", () => {
  it("should lay out what was moved as it is laid out with nothing to go by, wherever it is moved to and whatever the font buffer holds", () => {
    const random = createRandom(11);
    let moves = 0;
    let wrapped = 0;
    let cut = 0;
    let gone = 0;

    for (let round = 0; round < ROUNDS; round++) {
      const data = pick(random, FONT_DATA);
      const screen = pick(random, SCREENS);
      const hasSlot = random() < 0.9;
      const keyNames = pick(random, [{}, { PED_FIREWEAPON: "LMB" }]);
      let textdraw = randomTextDraw(random, "a");
      let laid = layoutTextDrawFrom(null, textdraw, data, screen, keyNames, randomFontBuffer(random), hasSlot);

      // It is moved on from where it was moved to, as a drag does. Now and then only the font buffer is another one.
      for (let step = 0; step < 8; step++) {
        const far = random() < 0.4 ? 500 : 6;
        const buffer = randomFontBuffer(random);
        const before = laid.layout;

        textdraw = random() < 0.9 ? moveTextDraw(random, textdraw, { x: (random() - 0.5) * far, y: (random() - 0.5) * far }) : textdraw;
        laid = layoutTextDrawFrom(laid, textdraw, data, screen, keyNames, buffer, hasSlot);

        const plain = layoutPlainly(textdraw, data, screen, keyNames, buffer, hasSlot);

        expect(findDifference(withoutExtent(laid.layout), plain)).toBeNull();
        moves++;
        wrapped += before?.kind === ELayoutKind.TEXT && textOf(laid).lines.length !== before.lines.length ? 1 : 0;
        cut += countGlyphs(laid.layout) === countGlyphs(before) ? 0 : 1;
        gone += countGlyphs(laid.layout) === 0 && countGlyphs(before) > 0 ? 1 : 0;
      }
    }

    // What it was moved through is what there is to prove: over the edges its lines wrap at, partly off the screen, and all the way off it.
    expect(moves).toBe(ROUNDS * 8);
    expect(wrapped).toBeGreaterThan(150);
    expect(cut).toBeGreaterThan(1500);
    expect(gone).toBeGreaterThan(400);
  }, 120_000);

  it("should give a TextDraw back as it was laid out when nothing of it changed, nor of what it is laid out from", () => {
    const text = make();
    const laid = layoutTextDrawFrom(null, text, MADE_UP_FONT_DATA, SCREEN);

    expect(layoutTextDrawFrom(laid, text, MADE_UP_FONT_DATA, { ...SCREEN })).toBe(laid);
    expect(layoutTextDrawFrom(laid, text, MADE_UP_FONT_DATA, SCREEN, undefined, { ...EMPTY_FONT_BUFFER })).toBe(laid);
  });

  it("should work out what a text leaves in the font buffer for whatever tells the buffer it finds from the last one", () => {
    const text = make();
    const laid = layoutTextDrawFrom(null, text, MADE_UP_FONT_DATA, SCREEN, undefined, FILLED);

    for (const other of [{ used: 108 }, { sheet: EFontSheet.FONT2 }, { endsOnCopy: true }, { emptiedOnCopy: true }]) {
      const buffer = { ...FILLED, ...other };

      expect(layoutTextDrawFrom(laid, text, MADE_UP_FONT_DATA, SCREEN, undefined, buffer).layout).toEqual(layoutTextDraw(text, MADE_UP_FONT_DATA, SCREEN, {}, buffer));
    }
  });

  it("should keep the layout of a TextDraw that is only called something else", () => {
    const text = make();
    const laid = layoutTextDrawFrom(null, text, MADE_UP_FONT_DATA, SCREEN);
    const named = { ...text, name: "Title" };
    const again = layoutTextDrawFrom(laid, named, MADE_UP_FONT_DATA, SCREEN);

    expect(again.layout).toBe(laid.layout);
    expect(again.textdraw).toBe(named);
  });

  it("should lay a TextDraw out afresh for other widths, another screen, other names of keys, or without its texture slot", () => {
    const text = make({ text: "Press ~k~~PED_FIREWEAPON~" });
    const laid = layoutTextDrawFrom(null, text, MADE_UP_FONT_DATA, SCREEN);
    const sprite = make({ font: EFont.SPRITE, text: "hud:radardisc" });
    const screen = { width: 640, height: 480 };
    const keyNames = { PED_FIREWEAPON: "LMB" };
    const [, approximate] = FONT_DATA;

    expect(layoutTextDrawFrom(laid, text, approximate!, SCREEN).layout).toEqual(layoutTextDraw(text, approximate!, SCREEN));
    expect(layoutTextDrawFrom(laid, text, MADE_UP_FONT_DATA, screen).layout).toEqual(layoutTextDraw(text, MADE_UP_FONT_DATA, screen));
    expect(layoutTextDrawFrom(laid, text, MADE_UP_FONT_DATA, SCREEN, keyNames).layout).toEqual(layoutTextDraw(text, MADE_UP_FONT_DATA, SCREEN, keyNames));
    expect(layoutTextDrawFrom(layoutTextDrawFrom(null, sprite, MADE_UP_FONT_DATA, SCREEN), sprite, MADE_UP_FONT_DATA, SCREEN, undefined, undefined, false).layout?.kind).toBe(ELayoutKind.TEXT);
  });

  it("should keep the lines and the glyphs of a text without tokens that finds another font buffer, and work out what it leaves there", () => {
    const text = make({ text: "Some words", outline: 1 });
    const laid = layoutTextDrawFrom(null, text, MADE_UP_FONT_DATA, SCREEN);
    const again = layoutTextDrawFrom(laid, text, MADE_UP_FONT_DATA, SCREEN, undefined, FILLED);

    expect(again.place).toBe(laid.place);
    expect(again.layout).toEqual(layoutTextDraw(text, MADE_UP_FONT_DATA, SCREEN, {}, FILLED));
  });

  it("should do so for a text whose last line alone has tokens, which color nothing after them", () => {
    const text = make({ text: "Online~n~~g~24 ~w~of 50" });
    const other = make({ text: "~g~Online~n~24" });
    const laid = layoutTextDrawFrom(null, text, MADE_UP_FONT_DATA, SCREEN);
    const again = layoutTextDrawFrom(laid, text, MADE_UP_FONT_DATA, SCREEN, undefined, FILLED);

    expect(again.place).toBe(laid.place);
    expect(again.layout).toEqual(layoutTextDraw(text, MADE_UP_FONT_DATA, SCREEN, {}, FILLED));

    // A color goes on to the next line or not by what the buffer held, so a text with one in an earlier line is laid out again.
    const colored = layoutTextDrawFrom(null, other, MADE_UP_FONT_DATA, SCREEN);

    expect(layoutTextDrawFrom(colored, other, MADE_UP_FONT_DATA, SCREEN, undefined, FILLED).place).not.toBe(colored.place);
  });

  it("should have a text that finds another font buffer painted by the runs and the box it was painted by, cut elsewhere or not", () => {
    const text = make({ text: "Some words", shadow: 2, useBox: true });
    const laid = layoutTextDrawFrom(null, text, MADE_UP_FONT_DATA, SCREEN);
    const cut = layoutTextDrawFrom(laid, text, MADE_UP_FONT_DATA, SCREEN, undefined, { ...FILLED, used: 400 });

    expect(cutPieces(laid)).toHaveLength(1);
    expect(cutPieces(cut).map(piece => piece.count)).toEqual([9, 9]);
    expect(toGlyphRun(cut, 0, 18)).toBe(toGlyphRun(laid, 0, 18));
    expect(cut.immediate).toBe(laid.immediate);
  });

  it("should not read a text again that was only moved", () => {
    const text = make({ alignment: EAlignment.CENTER });
    const laid = layoutTextDrawFrom(null, text, MADE_UP_FONT_DATA, SCREEN);
    const moved = layoutTextDrawFrom(laid, { ...text, position: { x: 300, y: 200 } }, MADE_UP_FONT_DATA, SCREEN);

    expect(moved.place?.read).toBe(laid.place?.read);
    expect(moved.place?.walks).toBe(laid.place?.walks);
  });

  it("should tell what the game paints at once: the box of a text, a sprite that names a texture, or a model preview", () => {
    const box = make({ useBox: true, boxColor: 0x11223344 });
    const sprite = make({ font: EFont.SPRITE, text: "hud:radardisc" });
    const preview = make({ font: EFont.PREVIEW });

    expect(layoutTextDrawFrom(null, box, MADE_UP_FONT_DATA, SCREEN).immediate).toMatchObject({ kind: ECommandKind.RECTANGLE, textdrawId: "a", color: 0x11223344 });
    expect(layoutTextDrawFrom(null, make(), MADE_UP_FONT_DATA, SCREEN).immediate).toBeNull();
    expect(layoutTextDrawFrom(null, sprite, MADE_UP_FONT_DATA, SCREEN).immediate).toMatchObject({ kind: ECommandKind.SPRITE, name: { library: "hud", texture: "radardisc" } });
    expect(layoutTextDrawFrom(null, { ...sprite, text: "nothing" }, MADE_UP_FONT_DATA, SCREEN).immediate).toBeNull();
    expect(layoutTextDrawFrom(null, preview, MADE_UP_FONT_DATA, SCREEN).immediate).toMatchObject({ kind: ECommandKind.PREVIEW });
  });

  it("should go on giving nothing for a text of 800 bytes or more, wherever it is moved to", () => {
    const long = make({ text: "a".repeat(800) });
    const laid = layoutTextDrawFrom(null, long, MADE_UP_FONT_DATA, SCREEN);

    expect(laid).toMatchObject({ layout: null, immediate: null, place: null, drawn: { id: "a", clickArea: null, slotless: false } });
    expect(layoutTextDrawFrom(laid, { ...long, position: { x: 1, y: 2 } }, MADE_UP_FONT_DATA, SCREEN).layout).toBeNull();
  });
});
