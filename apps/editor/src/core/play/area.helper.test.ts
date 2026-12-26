import type { ITextDraw } from "@satd/model";

import { findClickedTextDraw } from "@satd/layout";
import { createTextDraw, EAlignment, EFont, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { findPointed, listAreas } from "./area.helper.ts";



const SCREEN = { width: 1920, height: 1080 };

/**
 * @description
 * Make a TextDraw a player can select
 *
 * @param id - Its id, which is its name too
 * @param init - What differs from a new one
 * @returns The TextDraw
 */
function button(id: string, init: Partial<ITextDraw> = {}): ITextDraw {
  return createTextDraw({ id, name: id, text: "Buy", selectable: true, position: { x: 100, y: 100 }, textSize: { x: 200, y: 20 }, ...init });
}

/**
 * @description
 * List where the cursor is tested for some TextDraws on a screen of 1920 by 1080
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @param hidden - The ids of the ones that are hidden in the editor
 * @returns The rectangles
 */
function areasOf(textdraws: ReadonlyArray<ITextDraw>, hidden: ReadonlyArray<string> = []): ReturnType<typeof listAreas> {
  return listAreas(layOut(textdraws, { screen: SCREEN, hidden: new Set(hidden) }).list);
}

describe("where a player selects", () => {
  // The rows of the example in docs/rendering/selection.md.
  it.each([
    ["text on the left", button("a"), { left: 300, top: 241, right: 600, bottom: 301 }],
    ["text in the center", button("a", { alignment: EAlignment.CENTER, position: { x: 320, y: 200 }, textSize: { x: 20, y: 100 } }), { left: 810, top: 482, right: 1110, bottom: 542 }],
    ["text on the right", button("a", { alignment: EAlignment.RIGHT, position: { x: 500, y: 100 }, textSize: { x: 600, y: 20 } }), { left: 1200, top: 241, right: 1500, bottom: 301 }],
    ["a sprite", button("a", { font: EFont.SPRITE, text: "hud:radardisc", textSize: { x: 50, y: 50 } }), { left: 300, top: 241, right: 450, bottom: 361 }],
    ["a model preview", button("a", { font: EFont.PREVIEW, text: "_", textSize: { x: 50, y: 50 } }), { left: 300, top: 241, right: 450, bottom: 361 }],
  ])("should be the rectangle the client stores for %s", (_, textdraw, rectangle) => {
    expect(areasOf([textdraw])).toEqual([{ id: "a", rectangle }]);
  });

  it("should be the same whether the box is on, and however long the text is", () => {
    expect(areasOf([button("a", { useBox: true, text: "A much longer text than that" })])).toEqual(areasOf([button("a")]));
  });

  it("should be nowhere for what is not selectable, and for what is hidden in the editor", () => {
    expect(areasOf([button("a", { selectable: false }), button("b")], ["b"])).toEqual([]);
  });

  it("should come in the order of the ids, a player's own after every global one", () => {
    expect(areasOf([button("mine", { scope: EScope.PLAYER }), button("one"), button("two")]).map(({ id }) => id)).toEqual(["one", "two", "mine"]);
  });
});

describe("what the cursor points at", () => {
  it("should be hit from the left and the top edge up to the right and the bottom one, and not on those", () => {
    const areas = areasOf([button("a")]);

    expect([[300, 241], [599, 300], [599.9, 300.9]].map(([x = 0, y = 0]) => findPointed(areas, { x, y }))).toEqual([["a"], ["a"], ["a"]]);
    expect([[299, 241], [300, 240], [600, 241], [300, 301]].map(([x = 0, y = 0]) => findPointed(areas, { x, y }))).toEqual([[], [], [], []]);
  });

  it("should be every one whose rectangle holds it, with the one a click names last", () => {
    const textdraws = [button("mine", { scope: EScope.PLAYER }), button("one"), button("beside", { position: { x: 400, y: 100 }, textSize: { x: 500, y: 20 } }), button("two", { position: { x: 150, y: 100 } })];
    const { list } = layOut(textdraws, { screen: SCREEN });
    const cursor = { x: 500, y: 250 };

    expect(findPointed(listAreas(list), cursor)).toEqual(["one", "two", "mine"]);
    expect(findClickedTextDraw(list, cursor)).toBe("mine");
  });

  it("should never be one whose text size is nothing, or turns its rectangle around", () => {
    const areas = areasOf([button("flat", { textSize: { x: 200, y: 0 } }), button("turned", { textSize: { x: 50, y: 20 } })]);

    expect(areas).toHaveLength(2);
    expect(findPointed(areas, { x: 300, y: 241 })).toEqual([]);
    expect(findPointed(areas, { x: 200, y: 250 })).toEqual([]);
  });
});
