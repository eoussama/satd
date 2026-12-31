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
