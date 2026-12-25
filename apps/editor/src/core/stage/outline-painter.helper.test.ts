import type { ITextDraw } from "@satd/model";

import type { IContextCall } from "../../test/context.ts";
import type { IContentFrame } from "../types/frame.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { createDocument, createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { createRecordingContext, getRecording } from "../../test/context.ts";
import { createOutlinePainter, paintOutline } from "./outline-painter.helper.ts";



const THEME: IStageTheme = {
  surround: "surround",
  screen: "screen",
  frame: "frame",
  label: "label",
  outline: "outline",
  text: "text",
  grid: "grid",
  ruler: "ruler",
  edge: "edge",
  mark: "mark",
  font: "Inter",
};

/**
 * @description
 * Make a frame that shows the game's screen at half its size, from (20, 30) of a canvas of 1000 by 700
 *
 * @param textdraws - The TextDraws of its document
 * @param change - What differs from that frame
 * @returns The frame
 */
function frame(textdraws: ReadonlyArray<ITextDraw> = [], change: Partial<IContentFrame> = {}): IContentFrame {
  return {
    document: createDocument({ name: "Untitled", textdraws }),
    camera: { x: -40, y: -60, zoom: 0.5 },
    screen: { width: 1920, height: 1080 },
    pixels: { width: 1000, height: 700 },
    ratio: 1,
    ...change,
  };
}

/**
 * @description
 * Paint a frame on a recording context
 *
 * @param painted - The frame to paint
 * @returns Every call the painting made, in order
 */
function paint(painted: IContentFrame): Array<IContextCall> {
  const { context, calls } = createRecordingContext();

  paintOutline(context, painted, THEME);

  return calls;
}

/**
 * @description
 * Pick the rectangles a painting filled in one color
 *
 * @param calls - The calls of the painting
 * @param fillStyle - The color
 * @returns The rectangles, each as x, y, width and height
 */
function fills(calls: ReadonlyArray<IContextCall>, fillStyle: string): Array<ReadonlyArray<unknown>> {
  return calls.filter(call => call.method === "fillRect" && call.state.fillStyle === fillStyle).map(call => call.args);
}

/**
 * @description
 * Pick the texts a painting drew
 *
 * @param calls - The calls of the painting
 * @returns The calls that drew text
 */
function texts(calls: ReadonlyArray<IContextCall>): Array<IContextCall> {
  return calls.filter(call => call.method === "fillText");
}

const SPRITE = createTextDraw({ id: "a", name: "Logo", font: EFont.SPRITE, position: { x: 100, y: 100 }, textSize: { x: 64, y: 64 } });

describe("the outline painter", () => {
  describe("the stage", () => {
    it("should cover the whole canvas with the surround before anything else", () => {
      const [first] = paint(frame());

      expect(first).toMatchObject({ method: "fillRect", args: [0, 0, 1000, 700], state: { fillStyle: "surround", globalAlpha: 1 } });
    });

    it("should draw the game's screen where the camera shows it, as large as the target screen at that zoom", () => {
      expect(fills(paint(frame()), "screen")).toEqual([[20, 30, 960, 540]]);
    });

    it("should draw a frame of one pixel around the screen, which covers none of it", () => {
      const calls = paint(frame());
      const frameAt = calls.findIndex(call => call.state.fillStyle === "frame");
      const screenAt = calls.findIndex(call => call.state.fillStyle === "screen");

      expect(fills(calls, "frame")).toEqual([[19, 29, 962, 542]]);
      expect(frameAt).toBeLessThan(screenAt);
    });

    it("should label the screen with its resolution and its shape, over its corner", () => {
      const [label] = texts(paint(frame()));

      expect(label?.args).toEqual(["1920 × 1080 · 16:9", 20, 24]);
      expect(label?.state).toMatchObject({ fillStyle: "label", font: "500 11px Inter", textAlign: "left" });
    });

    it("should follow the target screen, in size and in what the label says", () => {
      const calls = paint(frame([], { screen: { width: 640, height: 480 } }));

      expect(fills(calls, "screen")).toEqual([[20, 30, 320, 240]]);
      expect(texts(calls)[0]?.args[0]).toBe("640 × 480 · 4:3");
    });

    it("should put the corner of the screen on a whole pixel wherever the camera is", () => {
      const [screen] = fills(paint(frame([], { camera: { x: -40.37, y: -60.81, zoom: 0.4479 } })), "screen");

      expect(screen?.every(value => Number.isInteger(value))).toBe(true);
    });
  });

  describe("a TextDraw", () => {
    it("should be drawn as the rectangle its bounds give it, stretched as the screen stretches a unit", () => {
      // 64 units square from (100, 100) are 192 by 154.29 pixels from (300, 241.07) at 1920 by 1080, shown at half that.
      expect(fills(paint(frame([SPRITE])), "outline")).toEqual([
        [170, 151, 96, 1],
        [170, 227, 96, 1],
        [170, 151, 1, 77],
        [265, 151, 1, 77],
      ]);
    });

    it("should have its name over its corner, cut where its rectangle ends", () => {
      const calls = paint(frame([SPRITE]));
      const name = texts(calls).find(call => call.args[0] === "Logo");
      const clip = calls.filter(call => call.method === "rect").at(-1);

      expect(name?.args).toEqual(["Logo", 170, 147]);
      expect(name?.state).toMatchObject({ fillStyle: "label", font: "500 10px Inter", textAlign: "left" });
      expect(clip?.args).toEqual([170, 135, 96, 16]);
    });

    it("should not be named once its rectangle is too narrow for the name to say anything", () => {
      const calls = paint(frame([SPRITE], { camera: { x: -40, y: -60, zoom: 0.1 } }));

      // 64 units are 19 pixels at this zoom: the rectangle is drawn, and no letter or two over it.
      expect(fills(calls, "outline")).toHaveLength(4);
      expect(texts(calls).map(call => call.args[0])).toEqual(["1920 × 1080 · 16:9"]);
    });

    it("should show the text of a text TextDraw inside its rectangle, in the interface font", () => {
      const textdraw = createTextDraw({ id: "a", name: "Title", text: "Hello", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 } });
      const calls = paint(frame([textdraw]));
      const text = texts(calls).find(call => call.args[0] === "Hello");

      expect(text?.state).toMatchObject({ fillStyle: "text", textAlign: "left", textBaseline: "middle" });
      expect(String(text?.state.font)).toMatch(/px Inter$/);
      expect(calls.some(call => call.method === "clip")).toBe(true);
    });

    it("should set the text in one row for each line it breaks into, tokens and all", () => {
      const textdraw = createTextDraw({ id: "a", name: "Stats", text: "~r~Health~n~100", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 } });
      const rows = texts(paint(frame([textdraw]))).filter(call => call.state.fillStyle === "text");

      expect(rows.map(call => call.args[0])).toEqual(["~r~Health", "100"]);
      expect(Number(rows[1]?.args[2])).toBeGreaterThan(Number(rows[0]?.args[2]));
    });

    it.each([
      [EAlignment.LEFT, "left"],
      [EAlignment.CENTER, "center"],
      [EAlignment.RIGHT, "right"],
    ])("should set the text on the side the TextDraw is aligned to (%s)", (alignment, align) => {
      const textdraw = createTextDraw({ id: "a", name: "Title", text: "Hello", alignment, position: { x: 320, y: 100 }, letterSize: { x: 1, y: 4 } });
      const text = texts(paint(frame([textdraw]))).find(call => call.args[0] === "Hello");

      expect(text?.state.textAlign).toBe(align);
    });

    it("should leave the text out once its letters would be specks, and keep the rectangle and the name", () => {
      const textdraw = createTextDraw({ id: "a", name: "Title", text: "Hello, San Andreas", position: { x: 100, y: 100 } });
      const calls = paint(frame([textdraw], { camera: { x: -40, y: -60, zoom: 0.1 } }));

      expect(texts(calls).map(call => call.args[0])).toEqual(["1920 × 1080 · 16:9", "Title"]);
      expect(fills(calls, "outline")).toHaveLength(4);
    });

    it("should mark a sprite and a model preview with the two diagonals of a picture, and show no text of theirs", () => {
      const preview = createTextDraw({ id: "b", name: "Car", font: EFont.PREVIEW, position: { x: 300, y: 100 }, textSize: { x: 64, y: 64 } });
      const calls = paint(frame([{ ...SPRITE, text: "LD_SPAC:white" }, preview]));

      expect(calls.filter(call => call.method === "stroke")).toHaveLength(2);
      expect(calls.filter(call => call.method === "moveTo").map(call => call.args)).toContainEqual([170, 151]);
      expect(calls.filter(call => call.method === "lineTo").map(call => call.args)).toContainEqual([266, 228]);
      expect(texts(calls).map(call => call.args[0])).toEqual(["1920 × 1080 · 16:9", "Logo", "Car"]);
    });

    it("should be drawn in the order of the document, which is the order the game draws in", () => {
      const names = ["First", "Second", "Third"].map((name, index) => ({ ...SPRITE, id: name, name, position: { x: 100 + index * 10, y: 100 } }));

      expect(texts(paint(frame(names))).slice(1).map(call => call.args[0])).toEqual(["First", "Second", "Third"]);
    });

    it("should not be drawn at all when it is nowhere on the canvas", () => {
      const far = [
        { ...SPRITE, id: "left", position: { x: -500, y: 100 } },
        { ...SPRITE, id: "right", position: { x: 2000, y: 100 } },
        { ...SPRITE, id: "above", position: { x: 100, y: -500 } },
        { ...SPRITE, id: "below", position: { x: 100, y: 2000 } },
      ];
      const calls = paint(frame(far));

      expect(fills(calls, "outline")).toEqual([]);
      expect(texts(calls)).toHaveLength(1);
    });

    it("should be drawn when only a part of it is on the canvas", () => {
      const calls = paint(frame([{ ...SPRITE, position: { x: -40, y: 100 } }]));

      expect(fills(calls, "outline")).toHaveLength(4);
    });

    it("should be a single line when its rectangle has no width", () => {
      const empty = createTextDraw({ id: "a", name: "Empty", text: "", position: { x: 100, y: 100 } });
      const [top] = fills(paint(frame([empty])), "outline");

      expect(top?.[2]).toBe(1);
    });

    it("should be drawn from its near corner when its size is told from the far one", () => {
      const flipped = { ...SPRITE, position: { x: 164, y: 164 }, textSize: { x: -64, y: -64 } };

      expect(fills(paint(frame([flipped])), "outline")).toEqual(fills(paint(frame([SPRITE])), "outline"));
    });
  });

  describe("a dense display", () => {
    it("should draw lines and words as many device pixels larger as the display has to a pixel", () => {
      const calls = paint(frame([SPRITE], { pixels: { width: 2000, height: 1400 }, ratio: 2 }));

      expect(fills(calls, "screen")).toEqual([[40, 60, 1920, 1080]]);
      expect(fills(calls, "frame")).toEqual([[38, 58, 1924, 1084]]);
      expect(fills(calls, "outline")[0]).toEqual([340, 301, 192, 2]);
      expect(texts(calls)[0]?.state.font).toBe("500 22px Inter");
    });

    it("should keep lines one device pixel thick where a pixel takes one and a half, as the borders of the interface are", () => {
      const calls = paint(frame([SPRITE], { pixels: { width: 1500, height: 1050 }, ratio: 1.5 }));

      expect(fills(calls, "screen")).toEqual([[30, 45, 1440, 810]]);
      expect(fills(calls, "frame")).toEqual([[29, 44, 1442, 812]]);
      expect(fills(calls, "outline")[0]?.[3]).toBe(1);
    });
  });

  describe("the painter", () => {
    it("should paint on the canvas it was created for", () => {
      const canvas = document.createElement("canvas");
      const painter = createOutlinePainter(canvas, THEME);

      painter.paint(frame());

      expect(fills(getRecording(canvas).calls, "screen")).toEqual([[20, 30, 960, 540]]);
    });
  });
});
