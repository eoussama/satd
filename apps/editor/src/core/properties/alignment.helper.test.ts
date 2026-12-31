import type { IRectangle } from "@satd/layout";
import type { ITextDraw } from "@satd/model";

import { ELayoutKind, getClickArea, layoutTextDraw } from "@satd/layout";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { alignText } from "./alignment.helper.ts";



const SCREEN = { width: 1920, height: 1080 };

/** A button: a word in a box, which a click lands on as high as the box is */
const BUTTON = createTextDraw({ id: "login", name: "login", text: "Login", useBox: true, selectable: true, position: { x: 205, y: 282 }, letterSize: { x: 0.4, y: 1.6 }, textSize: { x: 306, y: 12 } });

/**
 * @description
 * Tell where the game draws the box of a text
 *
 * @param textdraw - The text
 * @returns The rectangle of its box, in whole pixels
 */
function readBox(textdraw: ITextDraw): ReadonlyArray<number> {
  const layout = layoutTextDraw(textdraw, TEST_FONT_DATA, SCREEN);

  return toEdges(layout?.kind === ELayoutKind.TEXT ? layout.box!.rectangle : null!);
}

/**
 * @description
 * Tell what of the box of a text shows on the screen
 *
 * @param textdraw - The text
 * @returns The left and the right of its box, in whole pixels, none of them beside the screen
 */
function readShown(textdraw: ITextDraw): ReadonlyArray<number> {
  const [left, , right] = readBox(textdraw);

  return [Math.max(left!, 0), Math.min(right!, SCREEN.width)];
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
 * List the edges of a rectangle, in whole pixels
 *
 * @param rectangle - The rectangle
 * @returns Its left, top, right and bottom
 */
function toEdges(rectangle: IRectangle): ReadonlyArray<number> {
  return [rectangle.left, rectangle.top, rectangle.right, rectangle.bottom].map(Math.round);
}

describe("aligning a text to a side", () => {
  it("should leave the box and the area a click lands on where they are as a button is centered", () => {
    const centered = alignText(BUTTON, EAlignment.CENTER);

    expect(centered).toEqual({ ...BUTTON, alignment: EAlignment.CENTER, position: { x: 255.5, y: 282 }, textSize: { x: 12, y: 101 } });
    expect(readBox(centered)).toEqual(readBox(BUTTON));
    expect(toEdges(getClickArea(centered, SCREEN)!)).toEqual(toEdges(getClickArea(BUTTON, SCREEN)!));
  });

  it("should end a text aligned to the right where its box ended, with the same area a click lands on", () => {
    const right = alignText(BUTTON, EAlignment.RIGHT);

    expect(right.position).toEqual({ x: 306, y: 282 });
    expect(toEdges(getClickArea(right, SCREEN)!)).toEqual(toEdges(getClickArea(BUTTON, SCREEN)!));
  });

  it.each([EAlignment.CENTER, EAlignment.RIGHT])("should have every number back as it was once a text is aligned to the left again, from side %i", (side) => {
    const textdraw = { ...BUTTON, position: { x: Math.fround(205.33), y: 282 } };

    expect(alignText(alignText(textdraw, side), EAlignment.LEFT)).toEqual(textdraw);
  });

  it.each<readonly [string, Partial<ITextDraw>]>([
    ["with the decimals of a script", { position: { x: Math.fround(205.666671), y: 282 }, textSize: { x: Math.fround(306.333343), y: 12.5 } }],
    ["with three decimals", { position: { x: Math.fround(205.123), y: 282 }, textSize: { x: Math.fround(306.456), y: 12 } }],
    ["with a box turned around", { position: { x: 306, y: 282 }, textSize: { x: 205, y: 12 } }],
    ["with an edge before it", { useBox: false, position: { x: 306, y: 282 }, textSize: { x: 205, y: 12 } }],
    ["with no size at all", { useBox: false, textSize: { x: 0, y: 0 } }],
    ["whose size was never set", { textSize: { x: 1280, y: 1280 } }],
    ["beside the screen", { position: { x: -50, y: -10 }, textSize: { x: 20, y: 12 } }],
    ["in the middle, with no width", { alignment: EAlignment.CENTER, textSize: { x: 12, y: 0 } }],
    ["at the right, with no room for a click", { alignment: EAlignment.RIGHT, position: { x: 500, y: 282 }, textSize: { x: 100, y: 12 } }],
  ])("should have every number of a text back at the side it was at, by any way there: one %s", (_, init) => {
    const textdraw = { ...BUTTON, ...init };
    const { CENTER, LEFT, RIGHT } = EAlignment;

    for (const way of [[LEFT], [CENTER], [RIGHT], [LEFT, CENTER], [LEFT, RIGHT], [CENTER, LEFT], [CENTER, RIGHT], [RIGHT, LEFT], [RIGHT, CENTER]]) {
      const there = way.reduce(alignText, textdraw);

      expect(alignText({ ...there, color: 0xFF0000FF }, textdraw.alignment)).toEqual({ ...textdraw, color: 0xFF0000FF });
    }
  });

  it("should go by where a text is by now once it was moved since", () => {
    const { position, textSize, ...centered } = alignText(BUTTON, EAlignment.CENTER);
    const moved = { ...centered, position: { x: position.x + 10, y: position.y }, textSize };

    expect(alignText(moved, EAlignment.LEFT)).toMatchObject({ position: { x: 215, y: 282 }, textSize: { x: 316, y: 12 } });
  });

  it.each([EAlignment.CENTER, EAlignment.RIGHT])("should leave what shows of a box whose edge was never set, from side %i", (alignment) => {
    const title = { ...BUTTON, alignment, position: { x: 320, y: 282 }, textSize: { x: 1280, y: 1280 } };

    expect(readShown(alignText(title, EAlignment.LEFT))).toEqual(readShown(title));
    expect(readShown(alignText({ ...title, alignment: EAlignment.LEFT }, EAlignment.CENTER))).toEqual(readShown({ ...title, alignment: EAlignment.LEFT }));
  });

  it.each([0, 100])("should keep the line and the box of a text aligned to the right that no click lands on, with a text size of %i", (size) => {
    const label = { ...BUTTON, text: "Press any key to go on", alignment: EAlignment.RIGHT, position: { x: 500, y: 282 }, textSize: { x: size, y: 12 } };

    for (const side of [EAlignment.LEFT, EAlignment.CENTER]) {
      expect(readBox(alignText(label, side))).toEqual(readBox(label));
      expect(countLines(alignText({ ...label, useBox: false }, side))).toBe(1);
      expect(alignText({ ...label, useBox: false }, side).position).toEqual(label.position);
    }
  });

  it("should leave a text whose lines have no room with none, where each word stands on one of its own and no click lands", () => {
    const label = { ...BUTTON, text: "Press any key to go on", useBox: false, position: { x: 306, y: 282 }, textSize: { x: 205, y: 12 } };
    const centered = alignText(label, EAlignment.CENTER);
    const { left, right } = getClickArea(centered, SCREEN)!;

    expect(centered.position).toEqual(label.position);
    expect(countLines(centered)).toBe(countLines(label));
    expect(right).toBe(left);
  });

  it("should know the whole width of the screen from a text size that was never set, though the number is the same", () => {
    const { position, textSize, ...right } = alignText({ ...BUTTON, useBox: false, position: { x: 0, y: 282 }, textSize: { x: 640, y: 12 } }, EAlignment.RIGHT);

    expect(textSize.x).toBe(1280);
    expect(alignText({ ...right, position: { ...position }, textSize }, EAlignment.LEFT)).toMatchObject({ position: { x: 0, y: 282 }, textSize: { x: 640, y: 12 } });
  });

  it("should keep the lines of a text with no box in the room it was given", () => {
    const label = createTextDraw({ id: "a", name: "a", text: "Password", position: { x: 100, y: 50 }, textSize: { x: 180, y: 1280 } });

    expect(alignText(label, EAlignment.CENTER)).toMatchObject({ position: { x: 140, y: 50 }, textSize: { x: 1280, y: 80 } });
  });

  it("should keep the position of a text that was given no edges, and how high it is to click", () => {
    const title = createTextDraw({ id: "a", name: "a", text: "Title", position: { x: 320, y: 50 }, textSize: { x: 1280, y: 20 } });
    const centered = alignText(title, EAlignment.CENTER);

    expect(centered).toMatchObject({ position: { x: 320, y: 50 }, textSize: { x: 20, y: 1280 } });
    expect(alignText(centered, EAlignment.LEFT)).toEqual(title);
    expect(alignText({ ...title, textSize: { x: 0, y: 0 } }, EAlignment.CENTER)).toMatchObject({ position: { x: 320, y: 50 }, textSize: { x: 0, y: 0 } });
  });

  it("should keep a box that is drawn from right to left between its two edges", () => {
    const turned = { ...BUTTON, position: { x: 306, y: 282 }, textSize: { x: 205, y: 12 } };

    expect(alignText(turned, EAlignment.CENTER)).toMatchObject({ position: { x: 255.5, y: 282 }, textSize: { x: 12, y: 101 } });
  });

  it("should write the side alone where the game reads none, and change nothing where it is the same", () => {
    const sprite = createTextDraw({ id: "s", name: "s", text: "hud:radardisc", font: EFont.SPRITE, position: { x: 10, y: 10 }, textSize: { x: 64, y: 32 } });

    expect(alignText(sprite, EAlignment.CENTER)).toEqual({ ...sprite, alignment: EAlignment.CENTER });
    expect(alignText(BUTTON, EAlignment.LEFT)).toEqual(BUTTON);
  });
});
