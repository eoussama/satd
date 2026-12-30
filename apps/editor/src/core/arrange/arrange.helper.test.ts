import type { IDocument, ITextDraw, TTextDrawInit } from "@satd/model";

import { createDocument, createTextDraw, EAlignment, EFont } from "@satd/model";
import { EAxis, ERectAlignment } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { alignTextDraws, distributeTextDraws, flipParts, flipTextDraws, getAlignTarget } from "./arrange.helper.ts";



const { SELECTION, SCREEN } = EAlignTarget;

/**
 * @description
 * Make a document of sprites, each told by its position and its size
 *
 * @param sprites - The x, the y, the width and the height of each
 * @returns The document
 */
function documentOf(...sprites: ReadonlyArray<readonly [x: number, y: number, width: number, height: number]>): IDocument {
  return createDocument({
    name: "Test",
    textdraws: sprites.map(([x, y, width, height], index) => createTextDraw({ id: `s${index}`, name: `S${index}`, font: EFont.SPRITE, text: "hud:radardisc", position: { x, y }, textSize: { x: width, y: height } })),
  });
}

/**
 * @description
 * Take every TextDraw of a document by itself, as where no group is selected
 *
 * @param document - The document
 * @returns The TextDraws, each as a thing of its own
 */
function each(document: IDocument): Array<Array<ITextDraw>> {
  return document.textdraws.map(textdraw => [textdraw]);
}

/**
 * @description
 * Read where the TextDraws of a document are on one axis
 *
 * @param document - The document
 * @param axis - The axis
 * @returns The positions, to four decimals
 */
function places(document: IDocument, axis: "x" | "y"): Array<number> {
  return document.textdraws.map(textdraw => Number(textdraw.position[axis].toFixed(4)));
}

/**
 * @description
 * Create a text or a box of the tests
 *
 * @param init - What differs from the defaults
 * @returns The TextDraw
 */
function make(init: Partial<TTextDrawInit> & { readonly id: string }): ITextDraw {
  return createTextDraw({ name: init.id, shadow: 0, ...init });
}

describe("arranging TextDraws", () => {
  describe("aligning", () => {
    const document = documentOf([100, 50, 40, 20], [200, 90, 60, 40], [130, 200, 20, 60]);

    it.each([
      [ERectAlignment.LEFT, "x", [100, 100, 100]],
      [ERectAlignment.CENTER, "x", [160, 150, 170]],
      [ERectAlignment.RIGHT, "x", [220, 200, 240]],
      [ERectAlignment.TOP, "y", [50, 50, 50]],
      [ERectAlignment.MIDDLE, "y", [145, 135, 125]],
      [ERectAlignment.BOTTOM, "y", [240, 220, 200]],
    ] as const)("should put them on one line of the rectangle around them, for alignment %s", (alignment, axis, expected) => {
      const aligned = alignTextDraws(document, each(document), layOut(document.textdraws), alignment, SELECTION);

      expect(places(aligned, axis)).toEqual(expected);
      expect(places(aligned, axis === "x" ? "y" : "x")).toEqual(places(document, axis === "x" ? "y" : "x"));
    });

    it("should put them on one line of the screen when asked, and one alone always", () => {
      const layout = layOut(document.textdraws);

      expect(places(alignTextDraws(document, each(document), layout, ERectAlignment.RIGHT, SCREEN), "x")).toEqual([600, 580, 620]);
      expect(places(alignTextDraws(document, each(document).slice(0, 1), layout, ERectAlignment.CENTER, SELECTION), "x")).toEqual([300, 200, 130]);
    });

    it("should go by what the game draws, not by the positions", () => {
      const textdraws = [
        make({ id: "box", text: "_", useBox: true, position: { x: 100, y: 50 }, letterSize: { x: 0, y: 5 }, textSize: { x: 200, y: 0 } }),
        make({ id: "text", text: "Hello", position: { x: 400, y: 60 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 1280 } }),
      ];
      const aligned = alignTextDraws(createDocument({ name: "Test", textdraws }), textdraws.map(textdraw => [textdraw]), layOut(textdraws), ERectAlignment.LEFT, SELECTION);
      const layout = layOut(aligned.textdraws);
      const [first, second] = aligned.textdraws.map(textdraw => getTextDrawBounds(textdraw, layout));

      expect(second?.x).toBeCloseTo(first?.x ?? 0, 1);
      expect(aligned.textdraws[0]).toBe(textdraws[0]);
    });

    it("should be the same document when they are aligned already", () => {
      const aligned = documentOf([100, 50, 40, 20], [100, 90, 60, 40]);

      expect(alignTextDraws(aligned, each(aligned), layOut(aligned.textdraws), ERectAlignment.LEFT, SELECTION)).toBe(aligned);
    });
  });

  describe("distributing", () => {
    it("should leave gaps as wide as each other between the first and the last", () => {
      const document = documentOf([100, 0, 20, 10], [130, 0, 40, 10], [300, 0, 20, 10], [140, 0, 20, 10]);
      const spread = distributeTextDraws(document, each(document), layOut(document.textdraws), EAxis.X, SELECTION);

      // 220 units from side to side, 100 of them taken, are three gaps of 40.
      expect(places(spread, "x")).toEqual([100, 160, 300, 240]);
    });

    it("should do so down the screen", () => {
      const document = documentOf([0, 10, 10, 20], [0, 20, 10, 20], [0, 110, 10, 20]);

      expect(places(distributeTextDraws(document, each(document), layOut(document.textdraws), EAxis.Y, SELECTION), "y")).toEqual([10, 60, 110]);
    });

    it("should go from edge to edge over the screen, in the order they come in", () => {
      const document = documentOf([300, 0, 40, 10], [100, 0, 100, 10], [500, 0, 20, 10]);

      // 640 units less 160 are two gaps of 240.
      expect(places(distributeTextDraws(document, each(document), layOut(document.textdraws), EAxis.X, SCREEN), "x")).toEqual([340, 0, 620]);
    });

    it("should leave two among themselves where they are", () => {
      const document = documentOf([300, 0, 40, 10], [100, 0, 100, 10]);

      expect(distributeTextDraws(document, each(document), layOut(document.textdraws), EAxis.X, SELECTION)).toBe(document);
    });
  });

  describe("flipping", () => {
    it("should mirror a picture where it is, and mirror it back", () => {
      const document = documentOf([100, 50, 40, 20]);
      const flipped = flipTextDraws(document, ["s0"], EAxis.X);

      expect(flipped.textdraws[0]).toMatchObject({ position: { x: 140, y: 50 }, textSize: { x: -40, y: 20 } });
      expect(getTextDrawBounds(flipped.textdraws[0]!, layOut(flipped.textdraws))).toEqual(getTextDrawBounds(document.textdraws[0]!, layOut(document.textdraws)));
      expect(flipTextDraws(flipped, ["s0"], EAxis.X)).toEqual(document);
      expect(flipTextDraws(document, ["s0"], EAxis.Y).textdraws[0]).toMatchObject({ position: { x: 100, y: 70 }, textSize: { x: 40, y: -20 } });
    });

    it("should leave alone what the game cannot mirror", () => {
      const textdraws = [make({ id: "text", text: "Hello" }), make({ id: "box", text: "_", useBox: true })];
      const document = createDocument({ name: "Test", textdraws });

      expect(flipTextDraws(document, ["text", "box"], EAxis.X)).toBe(document);
    });
  });

  describe("a group among them", () => {
    // The first two are held together: 100 to 200 across, 50 to 90 down.
    const document = documentOf([100, 50, 40, 20], [160, 70, 40, 20], [300, 200, 20, 10], [500, 10, 40, 10]);
    const [first, second, third, fourth] = document.textdraws as [ITextDraw, ITextDraw, ITextDraw, ITextDraw];
    const parts = [[first, second], [third], [fourth]];
    const layout = layOut(document.textdraws);

    it("should be aligned as one, by the rectangle around all of it", () => {
      expect(places(alignTextDraws(document, parts, layout, ERectAlignment.RIGHT, SELECTION), "x")).toEqual([440, 500, 520, 500]);
      expect(places(alignTextDraws(document, parts, layout, ERectAlignment.MIDDLE, SELECTION), "y")).toEqual([90, 110, 105, 105]);
    });

    it("should be aligned to the screen when it is alone", () => {
      expect(places(alignTextDraws(document, parts.slice(0, 1), layout, ERectAlignment.LEFT, SELECTION), "x")).toEqual([0, 60, 300, 500]);
    });

    it("should be spread as one", () => {
      // 440 units from side to side, 160 of them taken, are two gaps of 140.
      expect(places(distributeTextDraws(document, parts, layout, EAxis.X, SELECTION), "x")).toEqual([100, 160, 340, 500]);
    });

    it("should be mirrored as a whole: what is in it changes sides, and its pictures are mirrored", () => {
      const flipped = flipParts(document, parts.slice(0, 1), layout, EAxis.X);
      const bounds = flipped.textdraws.map(textdraw => getTextDrawBounds(textdraw, layOut(flipped.textdraws)));

      expect(bounds.map(({ x }) => Number(x.toFixed(3)))).toEqual([160, 100, 300, 500].map(x => x * 3));
      expect(flipped.textdraws.map(({ textSize }) => textSize.x)).toEqual([-40, -40, 20, 40]);
      expect(places(flipParts(flipped, [flipped.textdraws.slice(0, 2)], layOut(flipped.textdraws), EAxis.X), "x")).toEqual([100, 160, 300, 500]);
    });

    it("should keep the distances in it to the last digit, wherever it goes", () => {
      const odd = documentOf([10.1, 0, 7, 7], [33.35, 0, 9, 7], [401.7, 0, 3, 7]);
      const [one, two, three] = odd.textdraws as [ITextDraw, ITextDraw, ITextDraw];
      const aligned = alignTextDraws(odd, [[one, two], [three]], layOut(odd.textdraws), ERectAlignment.CENTER, SELECTION);

      expect(places(aligned, "x")[1]! - places(aligned, "x")[0]!).toBeCloseTo(23.25, 3);
    });
  });

  it("should be against the screen for one alone, whatever was chosen", () => {
    expect([getAlignTarget(SELECTION, 1), getAlignTarget(SELECTION, 2), getAlignTarget(SCREEN, 2)]).toEqual([SCREEN, SELECTION, SCREEN]);
  });
});
