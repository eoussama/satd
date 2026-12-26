import type { ITextDraw } from "@satd/model";

import type { IScreenLayout } from "../types/layout.type.ts";

import { findTopTextDraw } from "@satd/layout";
import { createTextDraw, EFont, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { createLayouter } from "../layout/layouter.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { findTextDrawAt, findTextDrawsAt } from "./hit.helper.ts";



// A screen as large as the canvas: a canvas unit is a pixel of it, so a place in units is the same place in the world.
const SCREEN = { width: 640, height: 448 };
const none = (): boolean => false;

/**
 * @description
 * Make a sprite, whose rectangle is its position and its text size
 *
 * @param id - The id of the sprite
 * @param x - Its left
 * @param y - Its top
 * @param width - Its width
 * @param height - Its height
 * @param scope - Its scope
 * @param text - Its text, which names a texture unless given
 * @returns The sprite
 */
function sprite(id: string, x: number, y: number, width: number, height: number, scope: ITextDraw["scope"] = EScope.GLOBAL, text: string = "hud:radardisc"): ITextDraw {
  return createTextDraw({ id, name: id, font: EFont.SPRITE, text, position: { x, y }, textSize: { x: width, y: height }, scope });
}

/**
 * @description
 * Lay TextDraws out on the screen of the tests
 *
 * @param textdraws - The TextDraws
 * @returns Their layout
 */
function layOut(textdraws: ReadonlyArray<ITextDraw>): IScreenLayout {
  return createLayouter().layout(textdraws, new Set(), TEST_FONT_DATA, SCREEN);
}

/**
 * @description
 * Find the TextDraw a place is over among some TextDraws, laid out on the screen of the tests
 *
 * @param textdraws - The TextDraws
 * @param x - The x of the place
 * @param y - The y of the place
 * @param slack - How far outside a rectangle the place may be, nothing unless given
 * @param isSkipped - Tells of a TextDraw the pointer does not find, none unless given
 * @returns The id of the TextDraw the place is over, or null
 */
function find(textdraws: ReadonlyArray<ITextDraw>, x: number, y: number, slack: number = 0, isSkipped: (id: string) => boolean = none): string | null {
  return findTextDrawAt(layOut(textdraws), textdraws, { x, y }, slack, isSkipped);
}

describe("the TextDraw a place of the screen is over", () => {
  it("should be the one whose rectangle holds the place", () => {
    const textdraws = [sprite("a", 0, 0, 10, 10), sprite("b", 100, 100, 10, 10)];

    expect(find(textdraws, 105, 105)).toBe("b");
    expect(find(textdraws, 5, 5)).toBe("a");
  });

  it("should be none where there is no TextDraw", () => {
    expect(find([sprite("a", 0, 0, 10, 10)], 50, 50)).toBeNull();
    expect(find([], 0, 0)).toBeNull();
  });

  it("should be the one created last where two of a scope overlap, since the game draws it over the other", () => {
    expect(find([sprite("a", 0, 0, 20, 20), sprite("b", 10, 10, 20, 20)], 15, 15)).toBe("b");
  });

  it("should be a player's own over a global one, though the global one was created later", () => {
    expect(find([sprite("a", 0, 0, 20, 20, EScope.PLAYER), sprite("b", 0, 0, 20, 20)], 5, 5)).toBe("a");
  });

  it("should be the text the game paints over a box that was created after it, since text is painted later than it is drawn", () => {
    const text = createTextDraw({ id: "text", name: "text", text: "WWWW", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 }, shadow: 0 });
    const box = createTextDraw({ id: "box", name: "box", text: "_", useBox: true, position: { x: 50, y: 90 }, textSize: { x: 400, y: 0 }, letterSize: { x: 1, y: 8 } });

    expect(find([text, box], 110, 110)).toBe("text");
    expect(find([text, box], 60, 95)).toBe("box");
  });

  it("should not be a text beside its last letter, where the game paints the empty part of the cell the letter is cut from", () => {
    const box = createTextDraw({ id: "box", name: "box", text: "_", useBox: true, position: { x: 50, y: 90 }, textSize: { x: 400, y: 0 }, letterSize: { x: 1, y: 8 } });
    const text = createTextDraw({ id: "text", name: "text", text: "111", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 }, shadow: 0, scope: EScope.PLAYER });
    const textdraws = [box, text];
    const layout = layOut(textdraws);
    const { x, width } = getTextDrawBounds(text, layout);
    const beside = { x: x + width + 4, y: 110 };

    expect(findTopTextDraw(layout.list, beside)).toBe("text");
    expect(findTextDrawAt(layout, textdraws, beside, 0, none)).toBe("box");
    expect(findTextDrawsAt(layout, textdraws, beside, 0, none)).toEqual(["box"]);
    expect(find(textdraws, x + width - 1, 110)).toBe("text");
    expect(find([text], beside.x, beside.y)).toBeNull();
  });

  it("should be the one that fills the pixel the place is in, however near the edge of its rectangle that is", () => {
    // The game fills the pixels from 11 to 30 for a rectangle from 10.4 to 30.4.
    const textdraws = [sprite("under", 0, 0, 100, 100), sprite("over", 10.4, 10.4, 20, 20)];

    expect(find(textdraws, 10.9, 20)).toBe("under");
    expect(find(textdraws, 11, 20)).toBe("over");
    expect(find(textdraws, 30.9, 30.9)).toBe("over");
    expect(find(textdraws, 31, 20)).toBe("under");
  });

  it("should pass over a TextDraw that is skipped, to the one under it", () => {
    const textdraws = [sprite("a", 0, 0, 20, 20), sprite("b", 0, 0, 20, 20)];

    expect(find(textdraws, 5, 5, 0, id => id === "b")).toBe("a");
    expect(find(textdraws, 5, 5, 0, () => true)).toBeNull();
  });

  it("should find a rectangle told from its far side, with a size below zero", () => {
    expect(find([sprite("a", 20, 20, -10, -10)], 15, 15)).toBe("a");
  });

  it("should find by its rectangle a sprite the game paints nothing for, whose text names no texture", () => {
    const textdraws = [sprite("a", 0, 0, 20, 20), sprite("b", 10, 10, 20, 20, EScope.GLOBAL, "_")];

    expect(find(textdraws, 25, 25)).toBe("b");
    expect(find(textdraws, 15, 15)).toBe("a");
  });

  it("should give a rectangle slack on every side where the game paints nothing", () => {
    const thin = [sprite("a", 10, 10, 0, 40)];

    expect(find(thin, 12, 20)).toBeNull();
    expect(find(thin, 12, 20, 3)).toBe("a");
    expect(find(thin, 12, 52, 1)).toBeNull();
    expect(find(thin, 12, 52, 2)).toBe("a");
  });
});

describe("every TextDraw a place of the screen is over", () => {
  /**
   * @description
   * Find the stack a place is over among some TextDraws, laid out on the screen of the tests
   *
   * @param textdraws - The TextDraws
   * @param x - The x of the place
   * @param y - The y of the place
   * @param isSkipped - Tells of a TextDraw the pointer does not find, none unless given
   * @returns The ids of the TextDraws, from the one on top down
   */
  function stack(textdraws: ReadonlyArray<ITextDraw>, x: number, y: number, isSkipped: (id: string) => boolean = none): Array<string> {
    return findTextDrawsAt(layOut(textdraws), textdraws, { x, y }, 0, isSkipped);
  }

  it("should come from the one the game draws last to the one it draws first, a player's own over the global ones", () => {
    const textdraws = [sprite("player", 0, 0, 20, 20, EScope.PLAYER), sprite("a", 0, 0, 20, 20), sprite("b", 0, 0, 20, 20), sprite("away", 90, 0, 20, 20)];

    expect(stack(textdraws, 5, 5)).toEqual(["player", "b", "a"]);
  });

  it("should have a text over the box that was created after it, as the game paints them", () => {
    const text = createTextDraw({ id: "text", name: "text", text: "WWWW", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 }, shadow: 2 });
    const box = createTextDraw({ id: "box", name: "box", text: "_", useBox: true, position: { x: 50, y: 90 }, textSize: { x: 400, y: 0 }, letterSize: { x: 1, y: 8 } });

    expect(stack([text, box], 110, 110)).toEqual(["text", "box"]);
  });

  it("should have what the game paints nothing of under what it paints", () => {
    expect(stack([sprite("a", 0, 0, 20, 20), sprite("nothing", 0, 0, 20, 20, EScope.GLOBAL, "_")], 5, 5)).toEqual(["a", "nothing"]);
  });

  it("should leave out what is skipped, and be empty over nothing", () => {
    expect(stack([sprite("a", 0, 0, 20, 20), sprite("b", 0, 0, 20, 20)], 5, 5, id => id === "b")).toEqual(["a"]);
    expect(stack([sprite("a", 0, 0, 20, 20)], 50, 50)).toEqual([]);
  });

  it("should start with the one the pointer is over", () => {
    const textdraws = [sprite("a", 0, 0, 60, 60), sprite("b", 10, 10, 20, 20, EScope.PLAYER, "_"), sprite("c", 15, 15, 30, 30)];

    for (const place of [5, 12, 18, 40, 59]) {
      expect(stack(textdraws, place, place)[0]).toBe(find(textdraws, place, place));
    }
  });
});
