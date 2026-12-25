import type { IFontData } from "@satd/fonts";
import type { ITextDraw, TTextDrawInit } from "@satd/model";

import type { IDisplayList } from "../../src/types/display-list.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";

import { createTextDraw, EAlignment, EFont, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { buildDisplayList } from "../../src/helpers/display.helper.ts";
import { findClickedTextDraw, findPaintedTextDraws, findTopTextDraw } from "../../src/helpers/hit.helper.ts";
import { isPointInRectangle, normalizeRectangle } from "../../src/helpers/rectangle.helper.ts";
import { createRandom, randomTextDraw } from "../builders/random.builder.ts";



/**
 * @description
 * A screen the size of the canvas, where a unit is a pixel
 */
const CANVAS: IScreen = { width: 640, height: 448 };

/**
 * @description
 * Font data with made-up widths, which are nothing like the game's.
 * In the second table, which font 1 reads: A and B are 19 and 24.
 */
const DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 23 + 4), unproportional: 26, replacementSpace: 9 },
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 19 + 6), unproportional: 21, replacementSpace: 14 },
  ],
};

/**
 * @description
 * What makes a TextDraw a box that the game paints from (6, 46) to (304, 63): one blank at (10, 50),
 * with a text size that ends at 300
 */
const BOX: Partial<TTextDrawInit> = { text: "_", useBox: true, position: { x: 10, y: 50 }, textSize: { x: 300, y: 20 } };

/**
 * @description
 * What makes a TextDraw the text AB at (100, 50): the game paints its two glyphs from (100, 50) to (132, 60)
 * and from (119, 50) to (151, 60). Made selectable, its click area runs from (100, 50) to (300, 70).
 */
const TEXT: Partial<TTextDrawInit> = { text: "AB", position: { x: 100, y: 50 }, textSize: { x: 300, y: 20 } };

/**
 * @description
 * Make a TextDraw with a letter size of 1 by 1 and no shadow, unless told otherwise
 *
 * @param id - Its id
 * @param init - Whatever differs from that
 * @returns The TextDraw
 */
function make(id: string, init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id, name: id, letterSize: { x: 1, y: 1 }, shadow: 0, ...init });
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

describe("findTopTextDraw", () => {
  it("should find nothing on a screen with nothing on it", () => {
    expect(findTopTextDraw(build([]), { x: 100, y: 50 })).toBeNull();
  });

  it("should find the TextDraw whose box is painted at the point, and nothing off the box", () => {
    const list = build([make("a", BOX)]);

    expect(findTopTextDraw(list, { x: 150, y: 55 })).toBe("a");
    expect(findTopTextDraw(list, { x: 6, y: 46 })).toBe("a");
    expect(findTopTextDraw(list, { x: 303.5, y: 62.5 })).toBe("a");
    expect(findTopTextDraw(list, { x: 304, y: 55 })).toBeNull();
    expect(findTopTextDraw(list, { x: 150, y: 63 })).toBeNull();
    expect(findTopTextDraw(list, { x: 5.5, y: 55 })).toBeNull();
    expect(findTopTextDraw(list, { x: 150, y: 45.5 })).toBeNull();
  });

  it("should take a glyph for the whole rectangle it is drawn in", () => {
    const list = build([make("a", TEXT)]);

    expect(findTopTextDraw(list, { x: 100, y: 50 })).toBe("a");
    expect(findTopTextDraw(list, { x: 150.5, y: 59.5 })).toBe("a");
    expect(findTopTextDraw(list, { x: 151, y: 55 })).toBeNull();
    expect(findTopTextDraw(list, { x: 125, y: 60 })).toBeNull();
  });

  it("should find the TextDraw drawn last where two boxes overlap", () => {
    const list = build([make("a", BOX), make("b", { ...BOX, position: { x: 200, y: 50 }, textSize: { x: 400, y: 20 } })]);

    expect(findTopTextDraw(list, { x: 100, y: 55 })).toBe("a");
    expect(findTopTextDraw(list, { x: 250, y: 55 })).toBe("b");
    expect(findTopTextDraw(list, { x: 350, y: 55 })).toBe("b");
  });

  it("should find the text of a TextDraw over the box of a TextDraw drawn after it", () => {
    const list = build([make("a", TEXT), make("b", BOX)]);

    expect(findTopTextDraw(list, { x: 110, y: 55 })).toBe("a");
    expect(findTopTextDraw(list, { x: 200, y: 55 })).toBe("b");
    expect(findTopTextDraw(list, { x: 110, y: 61 })).toBe("b");
  });

  it("should find the box over that text once the font buffer was emptied between the two", () => {
    const list = build([make("a", TEXT), make("s", { text: "AB", font: EFont.GOTHIC, position: { x: 100, y: 200 } }), make("b", { ...BOX, font: EFont.GOTHIC })]);

    expect(findTopTextDraw(list, { x: 110, y: 55 })).toBe("b");
    expect(findTopTextDraw(list, { x: 110, y: 205 })).toBe("s");
  });

  it("should find text over a sprite and a model preview drawn after it", () => {
    const picture = { position: { x: 90, y: 40 }, textSize: { x: 100, y: 100 } };
    const list = build([make("a", TEXT), make("b", { ...picture, font: EFont.SPRITE, text: "hud:radardisc" }), make("c", { ...picture, font: EFont.PREVIEW })]);

    expect(findTopTextDraw(list, { x: 110, y: 55 })).toBe("a");
    expect(findTopTextDraw(list, { x: 110, y: 100 })).toBe("c");
  });

  it("should find a player's own TextDraw over a global one a script creates later", () => {
    const list = build([make("p", { ...BOX, scope: EScope.PLAYER }), make("g", BOX)]);

    expect(findTopTextDraw(list, { x: 150, y: 55 })).toBe("p");
  });

  it("should take a rectangle that is turned around for the place it covers", () => {
    const list = build([make("a", { font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: -50, y: -40 } })]);

    expect(findTopTextDraw(list, { x: 75, y: 80 })).toBe("a");
    expect(findTopTextDraw(list, { x: 50, y: 60 })).toBe("a");
    expect(findTopTextDraw(list, { x: 100, y: 80 })).toBeNull();
    expect(findTopTextDraw(list, { x: 125, y: 120 })).toBeNull();
  });

  it("should take a color that shows nothing like any other", () => {
    const list = build([make("a", BOX), make("b", { ...BOX, boxColor: 0x00000000 })]);

    expect(findTopTextDraw(list, { x: 150, y: 55 })).toBe("b");
  });

  it("should not find a TextDraw the game paints nothing for", () => {
    const hidden = { position: { x: 100, y: 50 }, textSize: { x: 300, y: 20 }, useBox: true, selectable: true };
    const list = build([make("a", { ...hidden, text: "" }), make("b", { ...hidden, text: "*AB" }), make("c", { ...hidden, font: EFont.SPRITE, text: "no colon" })]);

    expect(findTopTextDraw(list, { x: 110, y: 55 })).toBeNull();
  });

  it("should not find a sprite the client has no texture slot left for", () => {
    const sprite = { font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 50 }, textSize: { x: 50, y: 50 } };
    const sprites = Array.from({ length: 200 }, (_, index) => make(`s${index}`, { ...sprite, position: { x: 400, y: 300 } }));

    expect(findTopTextDraw(build([...sprites, make("late", sprite)]), { x: 110, y: 55 })).toBeNull();
    expect(findTopTextDraw(build([...sprites.slice(1), make("late", sprite)]), { x: 110, y: 55 })).toBe("late");
  });
});

describe("findPaintedTextDraws", () => {
  it("should find every TextDraw that paints something at the point, the one on top first, each once", () => {
    const list = build([make("under", BOX), make("text", { ...TEXT, shadow: 2 }), make("over", BOX), make("beside", { ...BOX, position: { x: 400, y: 50 }, textSize: { x: 500, y: 0 } })]);

    // The text is painted after every box, since nothing makes the game empty its font buffer before the end.
    expect(findPaintedTextDraws(list, { x: 125, y: 55 })).toEqual(["text", "over", "under"]);
    expect(findPaintedTextDraws(list, { x: 200, y: 55 })).toEqual(["over", "under"]);
    expect(findPaintedTextDraws(list, { x: 350, y: 55 })).toEqual([]);
  });

  it("should agree with the commands of the list, whichever way the rectangles are turned", () => {
    const random = createRandom(31);
    const list = buildDisplayList(Array.from({ length: 120 }, (_, index) => randomTextDraw(random, `t${index}`)), DATA, CANVAS);

    for (let round = 0; round < 400; round++) {
      const point = { x: Math.floor(random() * 640) + 0.5, y: Math.floor(random() * 448) + 0.5 };
      const ids = list.commands.filter(command => isPointInRectangle(normalizeRectangle(command.rectangle), point)).map(command => command.textdrawId).reverse();

      expect(findPaintedTextDraws(list, point)).toEqual([...new Set(ids)]);
      expect(findTopTextDraw(list, point)).toBe(ids[0] ?? null);
    }
  });
});

describe("findClickedTextDraw", () => {
  it("should find nothing on a screen with nothing on it", () => {
    expect(findClickedTextDraw(build([]), { x: 100, y: 50 })).toBeNull();
  });

  it("should find nothing where no TextDraw is selectable", () => {
    expect(findClickedTextDraw(build([make("a", TEXT), make("b", BOX)]), { x: 110, y: 55 })).toBeNull();
  });

  it("should find a selectable TextDraw from the left and top edges of its click area up to its right and bottom ones", () => {
    const list = build([make("a", { ...TEXT, selectable: true })]);

    expect(findClickedTextDraw(list, { x: 100, y: 50 })).toBe("a");
    expect(findClickedTextDraw(list, { x: 299, y: 69 })).toBe("a");
    expect(findClickedTextDraw(list, { x: 300, y: 60 })).toBeNull();
    expect(findClickedTextDraw(list, { x: 200, y: 70 })).toBeNull();
    expect(findClickedTextDraw(list, { x: 99, y: 60 })).toBeNull();
    expect(findClickedTextDraw(list, { x: 200, y: 49 })).toBeNull();
  });

  it("should take a point between two pixels for the pixel it lies in", () => {
    const list = build([make("a", { ...TEXT, selectable: true })]);

    expect(findClickedTextDraw(list, { x: 299.9, y: 69.9 })).toBe("a");
    expect(findClickedTextDraw(list, { x: 99.9, y: 60 })).toBeNull();
  });

  it("should go by the click area, which is not the box and not the text", () => {
    const list = build([make("a", { text: "AB", useBox: true, selectable: true, position: { x: 100, y: 50 }, textSize: { x: 300, y: 100 } })]);

    expect(findTopTextDraw(list, { x: 98, y: 48 })).toBe("a");
    expect(findClickedTextDraw(list, { x: 98, y: 48 })).toBeNull();
    expect(findTopTextDraw(list, { x: 200, y: 140 })).toBeNull();
    expect(findClickedTextDraw(list, { x: 200, y: 140 })).toBe("a");
  });

  it("should find the TextDraw with the highest id where two click areas overlap", () => {
    const list = build([make("a", { ...TEXT, selectable: true }), make("b", { ...BOX, selectable: true })]);

    expect(findClickedTextDraw(list, { x: 110, y: 55 })).toBe("b");
    expect(findClickedTextDraw(list, { x: 50, y: 55 })).toBe("b");
    expect(findClickedTextDraw(build([make("b", { ...BOX, selectable: true }), make("a", { ...TEXT, selectable: true })]), { x: 110, y: 55 })).toBe("a");
  });

  it("should not go by what is painted on top", () => {
    const list = build([make("a", { ...TEXT, selectable: true }), make("b", { ...BOX, selectable: true })]);

    expect(findTopTextDraw(list, { x: 110, y: 55 })).toBe("a");
    expect(findClickedTextDraw(list, { x: 110, y: 55 })).toBe("b");
  });

  it("should pass over a TextDraw that is not selectable, whatever its id", () => {
    const list = build([make("a", { ...TEXT, selectable: true }), make("b", BOX)]);

    expect(findClickedTextDraw(list, { x: 110, y: 55 })).toBe("a");
  });

  it("should find a player's own TextDraw over a global one a script creates later", () => {
    const list = build([make("p", { ...TEXT, scope: EScope.PLAYER, selectable: true }), make("g", { ...TEXT, selectable: true })]);

    expect(findClickedTextDraw(list, { x: 110, y: 55 })).toBe("p");
  });

  it("should not find a TextDraw whose text size leaves nothing to click", () => {
    const none = make("a", { ...TEXT, selectable: true, textSize: { x: 300, y: 0 } });
    const behind = make("b", { ...TEXT, selectable: true, textSize: { x: 50, y: 20 } });
    const sprite = make("c", { font: EFont.SPRITE, text: "hud:radardisc", selectable: true, position: { x: 100, y: 50 }, textSize: { x: -50, y: 20 } });

    expect(findClickedTextDraw(build([none]), { x: 110, y: 50 })).toBeNull();
    expect(findClickedTextDraw(build([behind]), { x: 75, y: 55 })).toBeNull();
    expect(findClickedTextDraw(build([sprite]), { x: 75, y: 55 })).toBeNull();
  });

  it("should find a TextDraw far from what it shows, with the default text size", () => {
    const list = build([make("a", { text: "AB", selectable: true, position: { x: 100, y: 50 } })]);

    expect(findClickedTextDraw(list, { x: 639, y: 447 })).toBe("a");
  });

  it("should find centered text around its position", () => {
    const list = build([make("a", { text: "AB", selectable: true, position: { x: 320, y: 200 }, textSize: { x: 20, y: 100 }, alignment: EAlignment.CENTER })]);

    expect(findClickedTextDraw(list, { x: 270, y: 200 })).toBe("a");
    expect(findClickedTextDraw(list, { x: 369, y: 219 })).toBe("a");
    expect(findClickedTextDraw(list, { x: 370, y: 210 })).toBeNull();
    expect(findClickedTextDraw(list, { x: 320, y: 220 })).toBeNull();
  });

  it("should find a sprite and a model preview over their width and their height", () => {
    const picture = { selectable: true, position: { x: 100, y: 50 }, textSize: { x: 30, y: 40 } };

    expect(findClickedTextDraw(build([make("a", { ...picture, font: EFont.SPRITE, text: "hud:radardisc" })]), { x: 129, y: 89 })).toBe("a");
    expect(findClickedTextDraw(build([make("a", { ...picture, font: EFont.PREVIEW })]), { x: 129, y: 89 })).toBe("a");
    expect(findClickedTextDraw(build([make("a", { ...picture, font: EFont.PREVIEW })]), { x: 130, y: 89 })).toBeNull();
  });

  it("should not find a TextDraw with an empty text, which the client stores no click area for", () => {
    expect(findClickedTextDraw(build([make("a", { ...TEXT, text: "", selectable: true })]), { x: 110, y: 55 })).toBeNull();
  });

  it("should find a TextDraw whose text starts with an asterisk, though the game paints nothing of it", () => {
    const list = build([make("a", { ...TEXT, text: "*AB", selectable: true })]);

    expect(findTopTextDraw(list, { x: 110, y: 55 })).toBeNull();
    expect(findClickedTextDraw(list, { x: 110, y: 55 })).toBe("a");
  });

  it("should find a sprite that holds no texture slot by the click area of text", () => {
    const sprite = { font: EFont.SPRITE, text: "hud:radardisc", selectable: true, position: { x: 100, y: 50 }, textSize: { x: 300, y: 20 } };
    const sprites = Array.from({ length: 200 }, (_, index) => make(`s${index}`, { font: EFont.SPRITE, text: "hud:radardisc", position: { x: 400, y: 300 }, textSize: { x: 10, y: 10 } }));
    const held = build([...sprites.slice(1), make("a", sprite)]);
    const late = build([...sprites, make("a", sprite)]);

    expect(findClickedTextDraw(held, { x: 350, y: 60 })).toBe("a");
    expect(findClickedTextDraw(held, { x: 250, y: 69 })).toBe("a");
    expect(findClickedTextDraw(late, { x: 350, y: 60 })).toBeNull();
    expect(findClickedTextDraw(late, { x: 250, y: 69 })).toBe("a");
    expect(findClickedTextDraw(late, { x: 250, y: 70 })).toBeNull();
  });
});
