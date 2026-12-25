import type { ITextDraw } from "@satd/model";

import { createTextDraw, EFont, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { findTextDrawAt } from "./hit.helper.ts";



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
 * @returns The sprite
 */
function sprite(id: string, x: number, y: number, width: number, height: number, scope: ITextDraw["scope"] = EScope.GLOBAL): ITextDraw {
  return createTextDraw({ id, name: id, font: EFont.SPRITE, text: "hud:radardisc", position: { x, y }, textSize: { x: width, y: height }, scope });
}

const NO_SLACK = { x: 0, y: 0 };
const none = (): boolean => false;

describe("the TextDraw a place of the canvas is over", () => {
  it("should be the one whose rectangle holds the place", () => {
    const textdraws = [sprite("a", 0, 0, 10, 10), sprite("b", 100, 100, 10, 10)];

    expect(findTextDrawAt(textdraws, { x: 105, y: 105 }, NO_SLACK, none)?.id).toBe("b");
    expect(findTextDrawAt(textdraws, { x: 5, y: 5 }, NO_SLACK, none)?.id).toBe("a");
  });

  it("should be none where there is no TextDraw", () => {
    expect(findTextDrawAt([sprite("a", 0, 0, 10, 10)], { x: 50, y: 50 }, NO_SLACK, none)).toBeNull();
    expect(findTextDrawAt([], { x: 0, y: 0 }, NO_SLACK, none)).toBeNull();
  });

  it("should be the one created last where two of a scope overlap, since the game draws it over the other", () => {
    const textdraws = [sprite("a", 0, 0, 20, 20), sprite("b", 10, 10, 20, 20)];

    expect(findTextDrawAt(textdraws, { x: 15, y: 15 }, NO_SLACK, none)?.id).toBe("b");
  });

  it("should be a player's own over a global one, though the global one was created later", () => {
    const textdraws = [sprite("a", 0, 0, 20, 20, EScope.PLAYER), sprite("b", 0, 0, 20, 20)];

    expect(findTextDrawAt(textdraws, { x: 5, y: 5 }, NO_SLACK, none)?.id).toBe("a");
  });

  it("should pass over a TextDraw that is skipped, to the one under it", () => {
    const textdraws = [sprite("a", 0, 0, 20, 20), sprite("b", 0, 0, 20, 20)];

    expect(findTextDrawAt(textdraws, { x: 5, y: 5 }, NO_SLACK, textdraw => textdraw.id === "b")?.id).toBe("a");
    expect(findTextDrawAt(textdraws, { x: 5, y: 5 }, NO_SLACK, () => true)).toBeNull();
  });

  it("should find a rectangle told from its far side, with a size below zero", () => {
    expect(findTextDrawAt([sprite("a", 20, 20, -10, -10)], { x: 15, y: 15 }, NO_SLACK, none)?.id).toBe("a");
  });

  it("should give a rectangle slack on every side, each axis by itself", () => {
    const thin = [sprite("a", 10, 10, 0, 40)];

    expect(findTextDrawAt(thin, { x: 12, y: 20 }, NO_SLACK, none)).toBeNull();
    expect(findTextDrawAt(thin, { x: 12, y: 20 }, { x: 3, y: 0 }, none)?.id).toBe("a");
    expect(findTextDrawAt(thin, { x: 12, y: 52 }, { x: 3, y: 1 }, none)).toBeNull();
    expect(findTextDrawAt(thin, { x: 12, y: 52 }, { x: 3, y: 2 }, none)?.id).toBe("a");
  });
});
