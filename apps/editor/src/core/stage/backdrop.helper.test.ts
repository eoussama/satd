import type { IContextCall } from "../../test/context.ts";
import type { IBackdropPicture, IBackground } from "../types/background.type.ts";

import { describe, expect, it } from "vitest";

import { createRecordingContext } from "../../test/context.ts";
import { TEST_THEME } from "../../test/theme.ts";
import { EBackground } from "../enums/background.enum.ts";
import { paintBackdrop } from "./backdrop.helper.ts";



const BOARD = { x: 20, y: 30, width: 320, height: 224 };
const PIXELS = { width: 1000, height: 700 };
const PICTURE: IBackdropPicture = { name: "server.png", width: 1920, height: 1080, image: {} as CanvasImageSource };

/**
 * @description
 * Paint what a screen shows behind the TextDraws on a context of its own
 *
 * @param background - What the screen shows
 * @param change - What differs from a screen that lies whole on the canvas of a display that gives a pixel one device pixel
 * @param change.board - Where the screen lies on the canvas
 * @param change.ratio - How many device pixels a CSS pixel takes
 * @param change.picture - The picture the project is laid over
 * @returns Every call the painting made, in order
 */
function paint(background: IBackground, change: { board?: typeof BOARD; ratio?: number; picture?: IBackdropPicture | null } = {}): Array<IContextCall> {
  const { context, calls } = createRecordingContext();

  paintBackdrop(context, change.board ?? BOARD, PIXELS, change.ratio ?? 1, background, change.picture ?? null, TEST_THEME);

  return calls;
}

/**
 * @description
 * Pick what a painting filled, with the color each was filled in
 *
 * @param calls - The calls of the painting
 * @returns Each rectangle that was filled, after its color
 */
function fills(calls: ReadonlyArray<IContextCall>): Array<ReadonlyArray<unknown>> {
  return calls.filter(call => call.method === "fillRect").map(call => [call.state.fillStyle, ...call.args]);
}

describe("what the game's screen shows behind the TextDraws", () => {
  it("should be white for white, whatever color is kept", () => {
    expect(fills(paint({ kind: EBackground.WHITE, color: 0x736FEEFF }))).toEqual([["rgb(255 255 255 / 1)", 20, 30, 320, 224]]);
  });

  it("should be the black of the screen for black", () => {
    expect(fills(paint({ kind: EBackground.BLACK, color: 0x736FEEFF }))).toEqual([["screen", 20, 30, 320, 224]]);
  });

  it("should be the color for a color, solid whatever its alpha", () => {
    expect(fills(paint({ kind: EBackground.COLOR, color: 0x736FEEFF }))).toEqual([["rgb(115 111 238 / 1)", 20, 30, 320, 224]]);
    expect(fills(paint({ kind: EBackground.COLOR, color: 0x736FEE00 }))).toEqual([["rgb(115 111 238 / 1)", 20, 30, 320, 224]]);
  });

  it("should paint only the part of the screen the canvas shows", () => {
    const calls = paint({ kind: EBackground.BLACK, color: 0 }, { board: { x: -100, y: 600, width: 2000, height: 1000 } });

    expect(fills(calls)).toEqual([["screen", 0, 600, 1000, 100]]);
  });

  it("should paint nothing of a screen the canvas shows none of", () => {
    expect(paint({ kind: EBackground.CHECKERBOARD, color: 0 }, { board: { x: 1200, y: 30, width: 320, height: 224 } })).toEqual([]);
    expect(paint({ kind: EBackground.BLACK, color: 0 }, { board: { x: 20, y: -500, width: 320, height: 224 } })).toEqual([]);
  });

  describe("a checkerboard", () => {
    it("should be the darker shade all over, then every other square in the lighter one, filled at once", () => {
      const calls = paint({ kind: EBackground.CHECKERBOARD, color: 0 }, { board: { x: 20, y: 30, width: 16, height: 16 } });
      const squares = calls.filter(call => call.method === "rect").map(call => call.args);

      expect(fills(calls)).toEqual([["checker-dark", 20, 30, 16, 16]]);
      expect(squares).toEqual([[20, 30, 8, 8], [28, 38, 8, 8]]);
      expect(calls.filter(call => call.method === "fill")).toHaveLength(1);
      expect(calls.at(-1)).toMatchObject({ method: "fill", state: { fillStyle: "checker-light" } });
    });

    it("should count its squares from the corner of the screen, so that they follow it, and cut them at the edge of the canvas", () => {
      const calls = paint({ kind: EBackground.CHECKERBOARD, color: 0 }, { board: { x: -4, y: -12, width: 20, height: 20 } });
      const squares = calls.filter(call => call.method === "rect").map(call => call.args);

      // The squares start at -4 and 4 across, at -12, -4 and 4 down. What is left of the canvas of each is drawn.
      expect(squares).toEqual([[4, 0, 8, 4], [0, 4, 4, 4], [12, 4, 4, 4]]);
    });

    it("should have squares as large at every zoom, in whole device pixels", () => {
      const calls = paint({ kind: EBackground.CHECKERBOARD, color: 0 }, { board: { x: 0, y: 0, width: 24, height: 12 }, ratio: 1.5 });

      expect(calls.filter(call => call.method === "rect").map(call => call.args)).toEqual([[0, 0, 12, 12]]);
    });
  });

  describe("a picture", () => {
    it("should be stretched over the whole screen, whatever its shape", () => {
      const calls = paint({ kind: EBackground.PICTURE, color: 0 }, { picture: PICTURE });
      const drawn = calls.find(call => call.method === "drawImage");

      expect(drawn?.args).toEqual([PICTURE.image, 20, 30, 320, 224]);
      expect(drawn?.state).toMatchObject({ imageSmoothingEnabled: true, imageSmoothingQuality: "high" });
    });

    it("should be drawn over black, and kept to the part of the screen the canvas shows", () => {
      const calls = paint({ kind: EBackground.PICTURE, color: 0 }, { picture: PICTURE, board: { x: 900, y: 30, width: 320, height: 224 } });
      const methods = calls.map(call => call.method);

      expect(fills(calls)).toEqual([["screen", 900, 30, 100, 224]]);
      expect(calls.find(call => call.method === "rect")?.args).toEqual([900, 30, 100, 224]);
      expect(methods.indexOf("clip")).toBeLessThan(methods.indexOf("drawImage"));
      expect(methods.at(-1)).toBe("restore");
    });

    it("should be black alone while the project has no picture in this browser", () => {
      const calls = paint({ kind: EBackground.PICTURE, color: 0 });

      expect(fills(calls)).toEqual([["screen", 20, 30, 320, 224]]);
      expect(calls.some(call => call.method === "drawImage")).toBe(false);
    });

    it("should not show while the screen shows something else", () => {
      expect(paint({ kind: EBackground.COLOR, color: 0xFF }, { picture: PICTURE }).some(call => call.method === "drawImage")).toBe(false);
    });
  });

  it("should cover the screen with the middle of a picture of San Andreas, where one of the user's own is stretched over it", () => {
    const board = { x: 10, y: 20, width: 800, height: 600 };
    const background = { kind: EBackground.PICTURE, color: 0xFF, scene: "desert" };
    const [cover, stretched] = [{ ...PICTURE, isCover: true }, PICTURE].map(picture => paint(background, { board, picture }).find(call => call.method === "drawImage")?.args);

    expect(cover).toEqual([PICTURE.image, 240, 0, 1440, 1080, 10, 20, 800, 600]);
    expect(stretched).toEqual([PICTURE.image, 10, 20, 800, 600]);
  });
});
