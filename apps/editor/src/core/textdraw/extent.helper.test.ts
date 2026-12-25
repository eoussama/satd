import type { ITextLayout } from "@satd/layout";
import type { ITextDraw } from "@satd/model";

import { ELayoutKind, EPrintKind, layoutTextDraw } from "@satd/layout";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { getTextExtent } from "./extent.helper.ts";
import { toDrawnRectangles, unite } from "./letters.helper.ts";



const SCREEN = { width: 1920, height: 1080 };

/**
 * @description
 * Lay a text out by itself
 *
 * @param init - What it is besides a text
 * @returns Its layout
 */
function layOut(init: Partial<ITextDraw>): ITextLayout {
  const layout = layoutTextDraw(createTextDraw({ id: "a", name: "A", text: "Hello world", position: { x: 100, y: 100 }, ...init }), TEST_FONT_DATA, SCREEN);

  return layout?.kind === ELayoutKind.TEXT ? layout : expect.fail("a text was expected");
}

describe("what a text takes on a screen", () => {
  describe("getTextExtent", () => {
    it("should reach around the letters of every line with their outline", () => {
      const layout = layOut({ text: "One~n~and two~n~~r~three", outline: 2 });

      expect(getTextExtent(layout).bounds).toEqual(unite(layout.prints.flatMap(print => toDrawnRectangles(print, EFont.SUBTITLES, TEST_FONT_DATA))));
    });

    it("should tell each line without its outline", () => {
      const layout = layOut({ text: "One~n~and two~n~~r~three", outline: 2 });
      const lines = layout.prints.filter(print => print.kind === EPrintKind.LINE).map(print => unite(toDrawnRectangles(print, EFont.SUBTITLES, TEST_FONT_DATA)));

      expect(lines).toHaveLength(3);
      expect(getTextExtent(layout).lines).toEqual(lines);
    });

    it("should tell of a line the game draws nothing of that there is nothing", () => {
      expect(getTextExtent(layOut({ text: "One~n~_~n~three" })).lines.map(line => line === null)).toEqual([false, true, false]);
    });

    it("should count a button as wide as it is", () => {
      const layout = layOut({ text: "~u~", alignment: EAlignment.LEFT, shadow: 0 });
      const [button] = layout.prints.flatMap(print => print.buttons);

      expect(getTextExtent(layout).bounds).toEqual(unite([button!.rectangle]));
    });

    it("should count the box, and leave out letters with no width beside it", () => {
      const layout = layOut({ text: "box", useBox: true, letterSize: { x: 0, y: 4 }, textSize: { x: 300, y: 0 } });

      expect(getTextExtent(layout).bounds).toEqual(unite([layout.box!.rectangle]));
    });

    it("should count letters with no width where there is nothing else", () => {
      const layout = layOut({ text: "box", letterSize: { x: 0, y: 4 }, shadow: 0 });

      expect(getTextExtent(layout).bounds).toMatchObject({ width: 0 });
    });

    it("should be nothing for a text the game draws nothing of", () => {
      expect(getTextExtent(layOut({ text: "" }))).toEqual({ bounds: null, lines: [] });
    });

    it("should be worked out once for each layout", () => {
      const layout = layOut({});

      expect(getTextExtent(layout)).toBe(getTextExtent(layout));
    });

    it("should be nothing for a box that lies past what a number holds", () => {
      expect(getTextExtent(layOut({ useBox: true, alignment: EAlignment.CENTER, position: { x: 3e38, y: 100 } })).bounds).toBeNull();
    });
  });
});
