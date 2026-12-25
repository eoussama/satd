import type { ITextDraw, TTextDrawInit } from "@satd/model";
import type { THandle } from "@satd/snap";
import type { IPoint, IRect, ISize } from "@satd/viewport";

import type { IResizeChange, IResizeFrame } from "../types/resize.type.ts";

import { ELayoutKind, layoutTextDraw } from "@satd/layout";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { EHandle, HANDLE_SIDES, resizeRect } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { layOut } from "../../test/layout.ts";
import { getFrameRect, getResizeFrame } from "./frame.helper.ts";
import { locksRatio, resizeTextDraw } from "./resize.helper.ts";



const SCREEN = { width: 1920, height: 1080 };
const UNIT = { x: 1920 / 640, y: 1080 / 448 };

/**
 * @description
 * What a drag of the tests holds to, and what its numbers are rounded to
 */
interface IDragInit {

  /**
   * @description
   * What the drag holds to, nothing unless given
   */
  readonly change?: Partial<IResizeChange>;

  /**
   * @description
   * The step numbers are rounded to, or null for none, which it is unless given
   */
  readonly step?: number | null;

  /**
   * @description
   * The target screen, 1920 by 1080 unless given
   */
  readonly screen?: ISize;
}

/**
 * @description
 * Name each handle, for the title of a test
 */
const NAMES: Record<THandle, string> = {
  [EHandle.TOP_LEFT]: "top left",
  [EHandle.TOP]: "top",
  [EHandle.TOP_RIGHT]: "top right",
  [EHandle.RIGHT]: "right",
  [EHandle.BOTTOM_RIGHT]: "bottom right",
  [EHandle.BOTTOM]: "bottom",
  [EHandle.BOTTOM_LEFT]: "bottom left",
  [EHandle.LEFT]: "left",
};

/**
 * @description
 * Create the TextDraw of a test
 *
 * @param init - What differs from the defaults
 * @returns The TextDraw
 */
function make(init: Partial<TTextDrawInit>): ITextDraw {
  return createTextDraw({ id: "a", name: "A", shadow: 0, ...init });
}

/**
 * @description
 * Read the frame of a TextDraw on a screen
 *
 * @param textdraw - The TextDraw
 * @param screen - The screen
 * @returns The frame, which the test counts on being there
 */
function frameOf(textdraw: ITextDraw, screen: ISize = SCREEN): IResizeFrame {
  const frame = getResizeFrame(textdraw, layOut([textdraw], { data: TEST_FONT_DATA, screen }));

  expect(frame).not.toBeNull();

  return frame!;
}

/**
 * @description
 * Drag a handle of a TextDraw, the way the pointer does
 *
 * @param textdraw - The TextDraw
 * @param handle - The handle
 * @param delta - How far it is dragged, in pixels of the screen
 * @param init - What the drag holds to, and what its numbers are rounded to
 * @returns The resized TextDraw
 */
function drag(textdraw: ITextDraw, handle: THandle, delta: IPoint, init: IDragInit = {}): ITextDraw {
  const { change = {}, step = null, screen = SCREEN } = init;
  const frame = frameOf(textdraw, screen);
  const rect = resizeRect(frame.rect, handle, delta, { keepRatio: locksRatio(frame, change.keepRatio === true) });

  return resizeTextDraw(textdraw, frame, { handle, rect, keepRatio: false, fromCenter: false, caught: { x: false, y: false }, ...change }, { screen, data: TEST_FONT_DATA, step });
}

/**
 * @description
 * Check that two rectangles are the same, up to what nothing on a screen shows
 *
 * @param actual - The rectangle there is
 * @param expected - The rectangle there should be
 */
function expectRect(actual: IRect, expected: IRect): void {
  expect(actual.x).toBeCloseTo(expected.x, 1);
  expect(actual.y).toBeCloseTo(expected.y, 1);
  expect(actual.x + actual.width).toBeCloseTo(expected.x + expected.width, 1);
  expect(actual.y + actual.height).toBeCloseTo(expected.y + expected.height, 1);
}

/**
 * @description
 * Count the lines the game breaks a text into
 *
 * @param textdraw - The text
 * @returns How many there are
 */
function countLines(textdraw: ITextDraw): number {
  const layout = layoutTextDraw(textdraw, TEST_FONT_DATA, SCREEN);

  return layout?.kind === ELayoutKind.TEXT ? layout.lines.length : 0;
}

/**
 * @description
 * Read the numbers a resize changes, rounded to what a script would tell apart
 *
 * @param textdraw - The TextDraw
 * @returns Its position, its letter size and its text size, six numbers in all
 */
function numbers(textdraw: ITextDraw): Array<number> {
  const { position, letterSize, textSize } = textdraw;

  return [position.x, position.y, letterSize.x, letterSize.y, textSize.x, textSize.y].map(value => Number(value.toFixed(3)));
}

const PICTURE = { text: "hud:radardisc", position: { x: 100, y: 50 }, textSize: { x: 60, y: 40 } };
const PLAIN = { text: "_", useBox: true, position: { x: 100, y: 50 }, letterSize: { x: 0, y: 5 } };
const LABEL = { text: "Hello big world", useBox: true, position: { x: 100, y: 50 }, letterSize: { x: 0.5, y: 2 } };
const WORDS = { text: "Hello big world", position: { x: 100, y: 50 }, letterSize: { x: 0.5, y: 2 } };

const PICTURES: ReadonlyArray<readonly [string, Partial<TTextDrawInit>]> = [
  ["a sprite", { ...PICTURE, font: EFont.SPRITE }],
  ["a model preview", { ...PICTURE, font: EFont.PREVIEW }],
  ["a sprite turned around on both axes", { ...PICTURE, font: EFont.SPRITE, textSize: { x: -60, y: -40 } }],
];

const BOXES: ReadonlyArray<readonly [string, Partial<TTextDrawInit>]> = [
  ["a plain box", { ...PLAIN, textSize: { x: 200, y: 0 } }],
  ["a plain box from its right to its left, as other editors write them", { ...PLAIN, position: { x: 200, y: 50 }, textSize: { x: 100, y: 0 } }],
  ["a plain box around its position", { ...PLAIN, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 100 } }],
  ["a plain box with a word whose letters have no width", { ...PLAIN, text: "box", textSize: { x: 200, y: 0 } }],
  ["a plain box of three lines", { ...PLAIN, text: "_~n~_~n~_", letterSize: { x: 0, y: 2 }, textSize: { x: 200, y: 0 } }],
];

const LABELS: ReadonlyArray<readonly [string, Partial<TTextDrawInit>]> = [
  ["a text in a box, aligned to the left", { ...LABEL, textSize: { x: 300, y: 0 } }],
  ["a text in a box, on several lines", { ...LABEL, textSize: { x: 150, y: 0 } }],
  ["a centered text in a box", { ...LABEL, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 200 } }],
  ["a text with no box that wraps, aligned to the left", { ...WORDS, textSize: { x: 150, y: 0 } }],
  ["a centered text with no box that wraps", { ...WORDS, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 60 } }],
  ["an outlined text with no box that wraps", { ...WORDS, outline: 1, textSize: { x: 160, y: 0 } }],
];

const LETTERS: ReadonlyArray<readonly [string, Partial<TTextDrawInit>]> = [
  ["letters aligned to the left", WORDS],
  ["centered letters", { ...WORDS, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER }],
  ["letters aligned to the right", { ...WORDS, position: { x: 500, y: 50 }, alignment: EAlignment.RIGHT }],
  ["letters with a shadow", { ...WORDS, shadow: 2 }],
  ["letters with an outline", { ...WORDS, outline: 1 }],
  ["letters of font 3 on two lines", { ...WORDS, text: "Hello~n~world", font: EFont.PRICEDOWN }],
  ["letters under an empty line", { ...WORDS, text: "~n~Hello" }],
];

describe("resizing a TextDraw by its handles", () => {
  describe("the rectangle that is dragged is the one the game draws", () => {
    for (const [name, init] of [...PICTURES, ...BOXES, ...LABELS, ...LETTERS]) {
      const textdraw = make(init);
      const frame = getResizeFrame(textdraw, layOut([textdraw], { data: TEST_FONT_DATA }))!;

      for (const handle of frame.handles) {
        const sides = HANDLE_SIDES[handle];

        // A side of a text changes the room of its lines, which can then break elsewhere: how high it is follows from that.
        const isFree = sides.y === 0 && frame.form !== "picture" && frame.form !== "blank";

        for (const delta of [{ x: 12, y: 9 }, { x: -11.4, y: -7.7 }]) {
          it(`should hold for ${name}, by the ${NAMES[handle]} handle, ${delta.x} and ${delta.y} pixels away`, () => {
            const before = getFrameRect(frame);
            const expected = resizeRect(before, handle, delta);
            const after = getFrameRect(frameOf(drag(textdraw, handle, delta)));

            if (isFree) {
              // A centered text with no room yet is given one around its position, so that it stays where it is.
              const isOpened = frame.form === "letters" && textdraw.alignment === EAlignment.CENTER;
              const edge = sides.x > 0 ? after.x + after.width : after.x;

              expect(edge).toBeCloseTo(sides.x > 0 ? expected.x + expected.width : expected.x, 1);
              expect(after.y).toBeCloseTo(before.y, 1);

              if (!isOpened) {
                expect(sides.x > 0 ? after.x : after.x + after.width).toBeCloseTo(sides.x > 0 ? before.x : before.x + before.width, 1);
              }
            }
            else {
              expectRect(after, expected);
            }
          });
        }
      }
    }
  });

  describe("the numbers a script would show", () => {
    // Each handle is dragged ten canvas units to the right and ten down, with numbers rounded to whole units:
    // position x and y, letter size x and y, text size x and y.
    const across = { x: 10 * UNIT.x, y: 10 * UNIT.y };

    // A box is 8 pixels higher than nine units for each line and letter size: 50 * 1080 / 448 is 120.54, and a unit 2.41 pixels.
    const cases: ReadonlyArray<readonly [string, Partial<TTextDrawInit>, ReadonlyArray<readonly [THandle, ReadonlyArray<number>]>]> = [
      ["a sprite", { ...PICTURE, font: EFont.SPRITE, letterSize: { x: 0.5, y: 1 } }, [
        [EHandle.TOP_LEFT, [110, 60, 0.5, 1, 50, 30]],
        [EHandle.TOP, [100, 60, 0.5, 1, 60, 30]],
        [EHandle.TOP_RIGHT, [100, 60, 0.5, 1, 70, 30]],
        [EHandle.RIGHT, [100, 50, 0.5, 1, 70, 40]],
        [EHandle.BOTTOM_RIGHT, [100, 50, 0.5, 1, 70, 50]],
        [EHandle.BOTTOM, [100, 50, 0.5, 1, 60, 50]],
        [EHandle.BOTTOM_LEFT, [110, 50, 0.5, 1, 50, 50]],
        [EHandle.LEFT, [110, 50, 0.5, 1, 50, 40]],
      ]],
      ["a sprite whose size is below zero, whose position is its bottom right corner", { ...PICTURE, font: EFont.SPRITE, letterSize: { x: 0.5, y: 1 }, textSize: { x: -60, y: -40 } }, [
        [EHandle.TOP_LEFT, [100, 50, 0.5, 1, -50, -30]],
        [EHandle.TOP, [100, 50, 0.5, 1, -60, -30]],
        [EHandle.TOP_RIGHT, [110, 50, 0.5, 1, -70, -30]],
        [EHandle.RIGHT, [110, 50, 0.5, 1, -70, -40]],
        [EHandle.BOTTOM_RIGHT, [110, 60, 0.5, 1, -70, -50]],
        [EHandle.BOTTOM, [100, 60, 0.5, 1, -60, -50]],
        [EHandle.BOTTOM_LEFT, [100, 60, 0.5, 1, -50, -50]],
        [EHandle.LEFT, [100, 50, 0.5, 1, -50, -40]],
      ]],
      ["a plain box aligned to the left", { ...PLAIN, textSize: { x: 200, y: 0 } }, [
        [EHandle.TOP_LEFT, [110, 60, 0, 3.889, 200, 0]],
        [EHandle.TOP, [100, 60, 0, 3.889, 200, 0]],
        [EHandle.TOP_RIGHT, [100, 60, 0, 3.889, 210, 0]],
        [EHandle.RIGHT, [100, 50, 0, 5, 210, 0]],
        [EHandle.BOTTOM_RIGHT, [100, 50, 0, 6.11, 210, 0]],
        [EHandle.BOTTOM, [100, 50, 0, 6.11, 200, 0]],
        [EHandle.BOTTOM_LEFT, [110, 50, 0, 6.11, 200, 0]],
        [EHandle.LEFT, [110, 50, 0, 5, 200, 0]],
      ]],
      ["a plain box written from its right to its left", { ...PLAIN, position: { x: 200, y: 50 }, textSize: { x: 100, y: 0 } }, [
        [EHandle.TOP_LEFT, [200, 60, 0, 3.889, 110, 0]],
        [EHandle.RIGHT, [210, 50, 0, 5, 100, 0]],
        [EHandle.BOTTOM_RIGHT, [210, 50, 0, 6.11, 100, 0]],
        [EHandle.LEFT, [200, 50, 0, 5, 110, 0]],
      ]],
      ["a plain box around its position", { ...PLAIN, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 100 } }, [
        [EHandle.TOP_LEFT, [325, 60, 0, 3.889, 0, 90]],
        [EHandle.TOP, [320, 60, 0, 3.889, 0, 100]],
        [EHandle.RIGHT, [325, 50, 0, 5, 0, 110]],
        [EHandle.BOTTOM_RIGHT, [325, 50, 0, 6.11, 0, 110]],
        [EHandle.LEFT, [325, 50, 0, 5, 0, 90]],
      ]],
      ["a plain box aligned to the right", { ...PLAIN, position: { x: 500, y: 50 }, alignment: EAlignment.RIGHT, textSize: { x: 520, y: 20 } }, [
        [EHandle.TOP, [500, 60, 0, 3.889, 520, 20]],
        [EHandle.TOP_RIGHT, [510, 60, 0, 3.889, 530, 20]],
        [EHandle.RIGHT, [510, 50, 0, 5, 530, 20]],
        [EHandle.BOTTOM_RIGHT, [510, 50, 0, 6.11, 530, 20]],
        [EHandle.BOTTOM, [500, 50, 0, 6.11, 520, 20]],
      ]],
      ["a text in a box aligned to the left", { ...LABEL, textSize: { x: 300, y: 0 } }, [
        [EHandle.TOP_LEFT, [110, 60, 0.475, 0.889, 300, 0]],
        [EHandle.TOP, [100, 60, 0.5, 0.889, 300, 0]],
        [EHandle.TOP_RIGHT, [100, 60, 0.525, 0.889, 310, 0]],
        [EHandle.RIGHT, [100, 50, 0.5, 2, 310, 0]],
        [EHandle.BOTTOM_RIGHT, [100, 50, 0.525, 3.11, 310, 0]],
        [EHandle.BOTTOM, [100, 50, 0.5, 3.11, 300, 0]],
        [EHandle.BOTTOM_LEFT, [110, 50, 0.475, 3.11, 300, 0]],
        [EHandle.LEFT, [110, 50, 0.5, 2, 300, 0]],
      ]],
      ["a centered text in a box", { ...LABEL, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 200 } }, [
        [EHandle.TOP_LEFT, [325, 60, 0.475, 0.889, 0, 190]],
        [EHandle.TOP, [320, 60, 0.5, 0.889, 0, 200]],
        [EHandle.TOP_RIGHT, [325, 60, 0.525, 0.889, 0, 210]],
        [EHandle.RIGHT, [325, 50, 0.5, 2, 0, 210]],
        [EHandle.BOTTOM_RIGHT, [325, 50, 0.525, 3.11, 0, 210]],
        [EHandle.BOTTOM, [320, 50, 0.5, 3.11, 0, 200]],
        [EHandle.BOTTOM_LEFT, [325, 50, 0.475, 3.11, 0, 190]],
        [EHandle.LEFT, [325, 50, 0.5, 2, 0, 190]],
      ]],
      ["a text in a box aligned to the right", { ...LABEL, position: { x: 500, y: 50 }, alignment: EAlignment.RIGHT, textSize: { x: 520, y: 20 } }, [
        [EHandle.TOP, [500, 60, 0.5, 0.889, 520, 20]],
        [EHandle.TOP_RIGHT, [510, 60, 0.5, 0.889, 530, 20]],
        [EHandle.RIGHT, [510, 50, 0.5, 2, 530, 20]],
        [EHandle.BOTTOM_RIGHT, [510, 50, 0.5, 3.11, 530, 20]],
        [EHandle.BOTTOM, [500, 50, 0.5, 3.11, 520, 20]],
      ]],
      // Its three lines are 56 units high, two of 18 and the last letters' cells of 20, for a letter size of 2.
      ["a text with no box that wraps at 150", { ...WORDS, textSize: { x: 150, y: 0 } }, [
        [EHandle.TOP_LEFT, [110, 60, 0.4, 1.643, 150, 0]],
        [EHandle.TOP, [100, 60, 0.5, 1.643, 150, 0]],
        [EHandle.TOP_RIGHT, [100, 60, 0.6, 1.643, 160, 0]],
        [EHandle.RIGHT, [100, 50, 0.5, 2, 160, 0]],
        [EHandle.BOTTOM_RIGHT, [100, 50, 0.6, 2.36, 160, 0]],
        [EHandle.BOTTOM, [100, 50, 0.5, 2.36, 150, 0]],
        [EHandle.BOTTOM_LEFT, [110, 50, 0.4, 2.36, 150, 0]],
        [EHandle.LEFT, [110, 50, 0.5, 2, 150, 0]],
      ]],
      // Its letters are 116 units wide and 20 high.
      ["letters aligned to the left, with nothing to wrap them", WORDS, [
        [EHandle.TOP_LEFT, [110, 60, 0.457, 1, 1280, 1280]],
        [EHandle.TOP, [100, 60, 0.5, 1, 1280, 1280]],
        [EHandle.TOP_RIGHT, [100, 60, 0.54, 1, 1280, 1280]],
        [EHandle.RIGHT, [100, 50, 0.5, 2, 226, 1280]],
        [EHandle.BOTTOM_RIGHT, [100, 50, 0.54, 3, 1280, 1280]],
        [EHandle.BOTTOM, [100, 50, 0.5, 3, 1280, 1280]],
        [EHandle.BOTTOM_LEFT, [110, 50, 0.457, 3, 1280, 1280]],
        [EHandle.LEFT, [110, 50, 0.5, 2, 216, 1280]],
      ]],
      ["centered letters, with nothing to wrap them", { ...WORDS, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER }, [
        [EHandle.TOP_LEFT, [324.64, 60, 0.46, 1, 1280, 1280]],
        [EHandle.TOP, [320, 60, 0.5, 1, 1280, 1280]],
        [EHandle.RIGHT, [320, 50, 0.5, 2, 1280, 136]],
        [EHandle.BOTTOM_RIGHT, [324.64, 50, 0.54, 3, 1280, 1280]],
        [EHandle.LEFT, [320, 50, 0.5, 2, 1280, 96]],
      ]],
      ["letters aligned to the right", { ...WORDS, position: { x: 500, y: 50 }, alignment: EAlignment.RIGHT }, [
        [EHandle.TOP_LEFT, [500, 60, 0.46, 1, 1280, 1280]],
        [EHandle.TOP, [500, 60, 0.5, 1, 1280, 1280]],
        [EHandle.TOP_RIGHT, [510, 60, 0.543, 1, 1280, 1280]],
        [EHandle.BOTTOM_RIGHT, [510, 50, 0.543, 3, 1280, 1280]],
        [EHandle.BOTTOM, [500, 50, 0.5, 3, 1280, 1280]],
        [EHandle.BOTTOM_LEFT, [500, 50, 0.46, 3, 1280, 1280]],
      ]],
    ];

    for (const [name, init, handles] of cases) {
      it.each(handles.map(([handle, expected]) => [NAMES[handle], handle, expected] as const))(`should be round for ${name}, by the %s handle`, (_, handle, expected) => {
        expect(numbers(drag(make(init), handle, across, { step: 1 }))).toEqual(expected);
      });
    }

    it("should be on the step asked for", () => {
      expect(numbers(drag(make({ ...PICTURE, font: EFont.SPRITE }), EHandle.BOTTOM_RIGHT, { x: 8 * UNIT.x, y: 1 * UNIT.y }, { step: 5 })).slice(4)).toEqual([70, 40]);
    });

    it("should have no more decimals than show when nothing is rounded", () => {
      const resized = drag(make({ ...PICTURE, font: EFont.SPRITE }), EHandle.BOTTOM_RIGHT, { x: 10, y: 10 });

      expect(numbers(resized).slice(4)).toEqual([63.33, 44.15]);
    });

    it("should be exact where the edge caught on something, whatever the step is", () => {
      const resized = drag(make({ ...PICTURE, font: EFont.SPRITE }), EHandle.BOTTOM_RIGHT, { x: 10, y: 10 }, { step: 1, change: { caught: { x: true, y: false } } });

      expect(numbers(resized).slice(4)).toEqual([63.33, 44]);
    });
  });

  describe("what the layout package makes of the numbers", () => {
    it("should be the box that was dragged, to the pixel, for a box around a text", () => {
      const text = make({ ...LABEL, textSize: { x: 150, y: 0 } });
      const before = layoutTextDraw(text, TEST_FONT_DATA, SCREEN);
      const after = layoutTextDraw(drag(text, EHandle.BOTTOM_RIGHT, { x: 31, y: 47 }), TEST_FONT_DATA, SCREEN);

      expect(before?.kind === ELayoutKind.TEXT && after?.kind === ELayoutKind.TEXT).toBe(true);

      if (before?.kind === ELayoutKind.TEXT && after?.kind === ELayoutKind.TEXT) {
        expect(after.box?.rectangle.left).toBeCloseTo(before.box?.rectangle.left ?? 0, 1);
        expect(after.box?.rectangle.top).toBeCloseTo(before.box?.rectangle.top ?? 0, 1);
        expect(after.box?.rectangle.right).toBeCloseTo((before.box?.rectangle.right ?? 0) + 31, 1);
        expect(after.box?.rectangle.bottom).toBeCloseTo((before.box?.rectangle.bottom ?? 0) + 47, 1);

        // The lines break where they did, since the letters scale with the room they are in.
        expect(after.lines.map(line => line.bytes)).toEqual(before.lines.map(line => line.bytes));
      }
    });

    it("should be the sprite that was dragged, to the pixel", () => {
      const after = layoutTextDraw(drag(make({ ...PICTURE, font: EFont.SPRITE }), EHandle.TOP_LEFT, { x: -30.5, y: 12.25 }), TEST_FONT_DATA, SCREEN);

      expect(after?.kind === ELayoutKind.SPRITE ? after.rectangle.left : 0).toBeCloseTo(300 - 30.5, 1);
      expect(after?.kind === ELayoutKind.SPRITE ? after.rectangle.top : 0).toBeCloseTo(50 * UNIT.y + 12.25, 1);
      expect(after?.kind === ELayoutKind.SPRITE ? after.rectangle.right : 0).toBeCloseTo(480, 1);
      expect(after?.kind === ELayoutKind.SPRITE ? after.rectangle.bottom : 0).toBeCloseTo(90 * UNIT.y, 1);
    });

    it("should break the lines of a text elsewhere when a side leaves them another room, and leave its letters alone", () => {
      const text = make({ ...WORDS, textSize: { x: 300, y: 0 } });
      const narrow = drag(text, EHandle.RIGHT, { x: -150 * UNIT.x, y: 0 });
      const layout = layoutTextDraw(narrow, TEST_FONT_DATA, SCREEN);

      expect(layout?.kind === ELayoutKind.TEXT ? layout.lines.length : 0).toBe(3);
      expect(narrow.letterSize).toEqual(text.letterSize);
    });

    it("should hold on every screen, whatever shape a unit has there", () => {
      for (const screen of [{ width: 640, height: 480 }, { width: 1366, height: 768 }, { width: 2560, height: 1080 }]) {
        for (const init of [{ ...PLAIN, textSize: { x: 200, y: 0 } }, { ...LABEL, textSize: { x: 180, y: 0 } }, WORDS]) {
          const text = make(init);
          const before = getFrameRect(frameOf(text, screen));
          const after = getFrameRect(frameOf(drag(text, EHandle.BOTTOM_RIGHT, { x: 17, y: 13 }, { screen }), screen));

          expectRect(after, { ...before, width: before.width + 17, height: before.height + 13 });
        }
      }
    });

    it("should hold for a text whose first letters are off the screen, which the game does not draw", () => {
      const text = make({ ...WORDS, position: { x: -30, y: 50 } });
      const before = getFrameRect(frameOf(text));
      const after = getFrameRect(frameOf(drag(text, EHandle.BOTTOM_RIGHT, { x: 40, y: 13 })));

      expect(before.x).toBeCloseTo(-90, 1);
      expectRect(after, { ...before, width: before.width + 40, height: before.height + 13 });
    });

    it("should be as wide as asked for a text with a button, which is as wide as the letters are tall", () => {
      const text = make({ ...WORDS, text: "Press ~u~ now" });
      const before = getFrameRect(frameOf(text));
      const after = getFrameRect(frameOf(drag(text, EHandle.BOTTOM_RIGHT, { x: 60, y: 30 })));

      expectRect(after, { ...before, width: before.width + 60, height: before.height + 30 });
    });
  });

  describe("dragged past the edge across", () => {
    it("should mirror a sprite, as the game mirrors one whose size is below zero", () => {
      const sprite = make({ ...PICTURE, font: EFont.SPRITE });

      expect(numbers(drag(sprite, EHandle.RIGHT, { x: -90 * UNIT.x, y: 0 }, { step: 1 }))).toEqual([100, 50, 0.48, 1.12, -30, 40]);
      expect(numbers(drag(sprite, EHandle.TOP_LEFT, { x: 70 * UNIT.x, y: 50 * UNIT.y }, { step: 1 }))).toEqual([170, 100, 0.48, 1.12, -10, -10]);
    });

    it("should turn a sprite that is mirrored the right way around again", () => {
      expect(numbers(drag(make({ ...PICTURE, font: EFont.SPRITE, textSize: { x: -60, y: 40 } }), EHandle.LEFT, { x: 90 * UNIT.x, y: 0 }, { step: 1 })).slice(4)).toEqual([30, 40]);
    });

    it("should never leave a sprite with no size, which could not be grabbed again", () => {
      const sprite = make({ ...PICTURE, font: EFont.SPRITE });

      expect(numbers(drag(sprite, EHandle.RIGHT, { x: -60 * UNIT.x, y: 0 }, { step: 1 }))[4]).toBe(1);
      expect(numbers(drag(sprite, EHandle.LEFT, { x: 60 * UNIT.x, y: 0 }, { step: 1 })).slice(4)).toEqual([1, 40]);
    });

    it("should turn a plain box around, which the game draws between the same two edges", () => {
      const after = drag(make({ ...PLAIN, textSize: { x: 200, y: 0 } }), EHandle.RIGHT, { x: -150 * UNIT.x, y: 0 }, { step: 1 });

      expect(numbers(after).slice(4)).toEqual([50, 0]);
      expect(getFrameRect(frameOf(after)).width).toBeCloseTo(50 * UNIT.x - 8, 1);
    });

    it("should leave letters readable: they stop at the smallest a letter can be", () => {
      const after = drag(make(WORDS), EHandle.BOTTOM_RIGHT, { x: -2000, y: -2000 });

      expect(after.letterSize.x).toBeGreaterThan(0);
      expect(after.letterSize.y).toBeGreaterThan(0);
      expect(after.position).toEqual({ x: 100, y: 50 });
    });

    it("should leave the lines of a text a room, however narrow", () => {
      const after = drag(make({ ...LABEL, textSize: { x: 200, y: 0 } }), EHandle.RIGHT, { x: -2000, y: 0 });

      expect(after.textSize.x).toBeGreaterThan(100);
    });
  });

  describe("a plain box", () => {
    it("should be able to be thinner than the pixels the game adds around it, as a line is", () => {
      for (const text of ["_", "box"]) {
        const line = drag(make({ ...PLAIN, text, textSize: { x: 200, y: 0 } }), EHandle.BOTTOM, { x: 0, y: -114.48 });
        const { height } = getFrameRect(frameOf(line));

        expect(height).toBeCloseTo(2, 1);
        expect(line.letterSize.y).toBeLessThan(0);
      }
    });
  });

  describe("a line that fills its room", () => {
    for (const step of [null, 1]) {
      it(`should stay whole as its text is given a room and is scaled with it, with ${step === null ? "nothing rounded" : "whole numbers"}`, () => {
        for (let size = 0.3; size < 0.5; size += 0.0037) {
          for (const handle of [EHandle.LEFT, EHandle.RIGHT]) {
            const roomy = drag(make({ ...WORDS, letterSize: { x: size, y: 2 } }), handle, { x: 0, y: 0 }, { step });

            expect(countLines(roomy)).toBe(1);
            expect(countLines(drag(roomy, EHandle.BOTTOM_RIGHT, { x: size * 100, y: size * 10 }, { step }))).toBe(1);
          }
        }
      });
    }

    it("should stay whole as a side of its room is dragged out by less than a step, and leave the other side where it is", () => {
      // The line is 116 units wide.
      const text = make({ ...WORDS, position: { x: 100.75, y: 50 }, textSize: { x: 217, y: 0 } });
      const [left, right] = [EHandle.LEFT, EHandle.RIGHT].map(handle => drag({ ...text, textSize: { x: 216.8, y: 0 } }, handle, { x: handle === EHandle.LEFT ? -0.3 : 0.3, y: 0 }, { step: 1 }));

      expect(numbers(left!)).toEqual([100, 50, 0.5, 2, 216.8, 0]);
      expect(numbers(right!)).toEqual([100.75, 50, 0.5, 2, 217, 0]);
      expect([left, right].map(resized => countLines(resized!))).toEqual([1, 1]);
    });

    it("should wrap once its room is made narrower than it", () => {
      expect(countLines(drag(make(WORDS), EHandle.RIGHT, { x: -10, y: 0 }))).toBe(2);
    });
  });

  describe("with the ratio kept", () => {
    const kept = { change: { keepRatio: true }, step: 1 };

    it("should keep the shape of a sprite", () => {
      expect(numbers(drag(make({ ...PICTURE, font: EFont.SPRITE }), EHandle.BOTTOM_RIGHT, { x: 30 * UNIT.x, y: 0 }, kept)).slice(4)).toEqual([90, 60]);
      expect(numbers(drag(make({ ...PICTURE, font: EFont.SPRITE }), EHandle.TOP_LEFT, { x: 30 * UNIT.x, y: 0 }, kept))).toEqual([130, 70, 0.48, 1.12, 30, 20]);
    });

    it("should keep the ratio of the letters, and break the lines of a text where they broke", () => {
      for (const init of [{ ...LABEL, textSize: { x: 150, y: 0 } }, { ...WORDS, textSize: { x: 150, y: 0 } }, WORDS, { ...WORDS, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER }]) {
        const text = make(init);

        for (const handle of [EHandle.TOP_LEFT, EHandle.RIGHT, EHandle.BOTTOM, EHandle.BOTTOM_RIGHT]) {
          const after = drag(text, handle, { x: 40, y: 20 }, kept);
          const [first, second] = [text, after].map(textdraw => layoutTextDraw(textdraw, TEST_FONT_DATA, SCREEN));

          expect(after.letterSize.y).not.toBe(text.letterSize.y);
          expect(after.letterSize.x / after.letterSize.y).toBeCloseTo(0.25, 2);
          expect(second?.kind === ELayoutKind.TEXT ? second.lines.length : 0).toBe(first?.kind === ELayoutKind.TEXT ? first.lines.length : -1);
        }
      }
    });

    it("should keep the ratio of the letters of a box aligned to the right, and leave its width to the pointer", () => {
      const text = make({ ...LABEL, position: { x: 500, y: 50 }, alignment: EAlignment.RIGHT, textSize: { x: 520, y: 20 } });

      expect(numbers(drag(text, EHandle.BOTTOM_RIGHT, { x: 10 * UNIT.x, y: 10 * UNIT.y }, kept)).slice(0, 4)).toEqual([510, 50, 0.777, 3.11]);
      expect(numbers(drag(text, EHandle.RIGHT, { x: 10 * UNIT.x, y: 0 }, kept)).slice(0, 4)).toEqual([510, 50, 0.5, 2]);
    });
  });

  describe("a text aligned to the right", () => {
    it("should stay on its line as it grows both ways, though it is wider then than there was room where it stood", () => {
      const text = make({ text: "Hello big world", position: { x: 200, y: 200 }, letterSize: { x: 0.5, y: 2 }, alignment: EAlignment.RIGHT });
      const { rect } = frameOf(text);
      const [width, height] = [rect.width * 1.9, rect.height * 1.9];

      // It wraps at the left of the screen, which is 600 pixels from where it is.
      expect(width).toBeGreaterThan(600);

      const resized = drag(text, EHandle.TOP, { x: 0, y: -rect.height * 0.9 }, { change: { keepRatio: true } });

      expectRect(frameOf(resized).rect, { x: rect.x - (width - rect.width) / 2, y: rect.y - (height - rect.height), width, height });
      expect(resized.letterSize.x / resized.letterSize.y).toBeCloseTo(0.25, 3);
    });

    it("should stop at the left of the screen, where the game would break it, by any handle that takes it past that", () => {
      const text = make({ text: "Hello big world", position: { x: 200, y: 200 }, letterSize: { x: 0.5, y: 2 }, alignment: EAlignment.RIGHT, outline: 1 });
      const { rect } = frameOf(text);
      const corner = drag(text, EHandle.TOP_LEFT, { x: -600, y: 0 });

      expect(countLines(corner)).toBe(1);
      expectRect(frameOf(corner).rect, { ...rect, x: 1, width: rect.x + rect.width - 1 });

      for (const handle of [EHandle.TOP_LEFT, EHandle.TOP, EHandle.BOTTOM_LEFT]) {
        const scaled = drag(text, handle, { x: -900, y: HANDLE_SIDES[handle].y * 400 }, { change: { keepRatio: true }, step: 1 });

        expect(countLines(scaled)).toBe(1);
        expect(frameOf(scaled).rect.x).toBeCloseTo(1, 1);
        expect(scaled.letterSize.x / scaled.letterSize.y).toBeCloseTo(0.25, 3);
      }
    });

    it("should leave the other side where it is with an outline, which ends its last letter a hair before its position", () => {
      const screen = { width: 640, height: 448 };
      const text = make({ text: "Hello big world", position: { x: 300, y: 50 }, letterSize: { x: 0.45, y: 2 }, alignment: EAlignment.RIGHT, outline: 1 });
      const { rect } = frameOf(text, screen);

      expect(rect.x + rect.width).toBeCloseTo(299.55, 4);
      expectRect(frameOf(drag(text, EHandle.TOP_RIGHT, { x: 50, y: 0 }, { screen }), screen).rect, { ...rect, width: rect.width + 50 });
    });
  });

  describe("around the middle", () => {
    /**
     * @description
     * Drag the right or the bottom edge of a TextDraw with its middle kept, which moves the edge across by as much
     *
     * @param textdraw - The TextDraw
     * @param handle - The handle
     * @param growth - How far the edge is dragged, in pixels
     * @returns The resized TextDraw
     */
    function spread(textdraw: ITextDraw, handle: THandle, growth: IPoint): ITextDraw {
      const frame = frameOf(textdraw);
      const { x, y, width, height } = frame.rect;
      const rect = { x: x - growth.x, y: y - growth.y, width: width + growth.x * 2, height: height + growth.y * 2 };

      return resizeTextDraw(textdraw, frame, { handle, rect, keepRatio: false, fromCenter: true, caught: { x: false, y: false } }, { screen: SCREEN, data: TEST_FONT_DATA, step: 1 });
    }

    it("should leave a centered text at its position, whichever part of it grows", () => {
      const label = make({ ...LABEL, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 200 } });
      const letters = make({ ...WORDS, position: { x: 320, y: 50 }, alignment: EAlignment.CENTER });

      expect(numbers(spread(label, EHandle.RIGHT, { x: 30, y: 0 }))).toEqual([320, 50, 0.5, 2, 0, 220]);
      expect(spread(letters, EHandle.BOTTOM_RIGHT, { x: 30, y: 24 }).position.x).toBe(320);
    });

    it("should grow a sprite on both sides", () => {
      expect(numbers(spread(make({ ...PICTURE, font: EFont.SPRITE }), EHandle.BOTTOM_RIGHT, { x: 30, y: 10 * UNIT.y }))).toEqual([90, 40, 0.48, 1.12, 80, 60]);
    });

    it("should leave the middle of a room and of a plain box where it is", () => {
      expect(numbers(spread(make({ ...LABEL, textSize: { x: 300, y: 0 } }), EHandle.RIGHT, { x: 30, y: 0 }))).toEqual([90, 50, 0.5, 2, 310, 0]);
      expect(numbers(spread(make({ ...PLAIN, textSize: { x: 200, y: 0 } }), EHandle.RIGHT, { x: 30, y: 0 }))).toEqual([90, 50, 0, 5, 210, 0]);
    });
  });

  it("should be the very same TextDraw when the handle is back where it was", () => {
    for (const [, init] of [...PICTURES, ...BOXES, ...LABELS, ...LETTERS]) {
      const textdraw = make(init);

      for (const handle of frameOf(textdraw).handles) {
        // A side of letters alone gives them a room the moment it is taken, which is what it is there for.
        if (frameOf(textdraw).form !== "letters" || HANDLE_SIDES[handle].y !== 0) {
          expect(drag(textdraw, handle, { x: 0, y: 0 })).toBe(textdraw);
        }
      }
    }
  });
});
