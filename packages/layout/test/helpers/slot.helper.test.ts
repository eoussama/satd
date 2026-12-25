import type { ITextDraw, TFont, TTextDrawInit } from "@satd/model";

import { createTextDraw, EFont, MAX_TEXTURES } from "@satd/model";
import { describe, expect, it } from "vitest";

import { findSlotless } from "../../src/helpers/slot.helper.ts";



/**
 * @description
 * Make TextDraws of one font, each with an id of its own
 *
 * @param count - How many to make
 * @param font - Their font
 * @param prefix - What their ids start with, before their number
 * @param init - Whatever else differs from the defaults
 * @returns The TextDraws
 */
function many(count: number, font: TFont, prefix: string, init: Partial<TTextDrawInit> = {}): Array<ITextDraw> {
  return Array.from({ length: count }, (_, index) => createTextDraw({ id: `${prefix}${index}`, name: `${prefix}${index}`, font, text: "hud:radardisc", ...init }));
}

/**
 * @description
 * List the ids of TextDraws, in the order they are in
 *
 * @param textdraws - The TextDraws
 * @returns Their ids
 */
function idsOf(textdraws: ReadonlyArray<ITextDraw>): Array<string> {
  return textdraws.map(textdraw => textdraw.id);
}

describe("findSlotless", () => {
  it("should hold 200 slots", () => {
    expect(MAX_TEXTURES).toBe(200);
  });

  it("should leave no TextDraw without a slot on a screen that has none to serve", () => {
    expect(findSlotless([])).toEqual([]);
    expect(findSlotless(many(300, EFont.SUBTITLES, "t"))).toEqual([]);
  });

  it("should serve 200 sprites", () => {
    expect(findSlotless(many(200, EFont.SPRITE, "s"))).toEqual([]);
  });

  it("should leave the sprite after the 200th without a slot", () => {
    expect(idsOf(findSlotless(many(201, EFont.SPRITE, "s")))).toEqual(["s200"]);
    expect(idsOf(findSlotless(many(203, EFont.SPRITE, "s")))).toEqual(["s200", "s201", "s202"]);
  });

  it("should leave the model preview after the 200th without a slot", () => {
    expect(findSlotless(many(200, EFont.PREVIEW, "p"))).toEqual([]);
    expect(idsOf(findSlotless(many(201, EFont.PREVIEW, "p")))).toEqual(["p200"]);
  });

  it("should serve sprites and model previews from the same 200 slots", () => {
    expect(findSlotless([...many(120, EFont.SPRITE, "s"), ...many(80, EFont.PREVIEW, "p")])).toEqual([]);
    expect(idsOf(findSlotless([...many(120, EFont.SPRITE, "s"), ...many(81, EFont.PREVIEW, "p")]))).toEqual(["p80"]);
  });

  it("should serve every sprite before any model preview, wherever the model previews are drawn", () => {
    const [first, ...previews] = many(11, EFont.PREVIEW, "p");
    const sprites = many(195, EFont.SPRITE, "s");

    expect(idsOf(findSlotless([first!, ...sprites, ...previews]))).toEqual(["p5", "p6", "p7", "p8", "p9", "p10"]);
    expect(idsOf(findSlotless([...many(1, EFont.PREVIEW, "p"), ...many(200, EFont.SPRITE, "s")]))).toEqual(["p0"]);
  });

  it("should not count the TextDraws that draw text", () => {
    const textdraws = [...many(100, EFont.GOTHIC, "a"), ...many(200, EFont.SPRITE, "s"), ...many(100, EFont.PRICEDOWN, "b")];

    expect(findSlotless(textdraws)).toEqual([]);
  });

  it("should give a sprite a slot whatever its text names", () => {
    const textdraws = [...many(1, EFont.SPRITE, "none", { text: "no colon" }), ...many(1, EFont.SPRITE, "empty", { text: "" }), ...many(199, EFont.SPRITE, "s")];

    expect(idsOf(findSlotless(textdraws))).toEqual(["s198"]);
  });

  it("should give no slot to a TextDraw the client does not create, for a text of 800 bytes or more", () => {
    const long = many(1, EFont.SPRITE, "long", { text: "a".repeat(800) });
    const longest = many(1, EFont.SPRITE, "longest", { text: "a".repeat(799) });

    expect(findSlotless([...long, ...many(200, EFont.SPRITE, "s")])).toEqual([]);
    expect(idsOf(findSlotless([...longest, ...many(200, EFont.SPRITE, "s")]))).toEqual(["s199"]);
  });

  it("should list the TextDraws themselves, in the order the game draws them", () => {
    const previews = many(2, EFont.PREVIEW, "p");
    const sprites = many(200, EFont.SPRITE, "s");
    const [early, late] = previews;
    const slotless = findSlotless([early!, ...sprites, late!]);

    expect(slotless).toHaveLength(2);
    expect(slotless[0]).toBe(early);
    expect(slotless[1]).toBe(late);
  });

  it("should leave the list it is given as it is", () => {
    const textdraws = Object.freeze(many(201, EFont.SPRITE, "s"));

    expect(idsOf(findSlotless(textdraws))).toEqual(["s200"]);
    expect(textdraws).toHaveLength(201);
  });
});
