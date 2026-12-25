import type { ITextDraw } from "@satd/model";

import type { IContextCall } from "../../test/context.ts";
import type { IContentFrame } from "../types/frame.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { createDocument, createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { getRecording } from "../../test/context.ts";
import { createOutlinePainter } from "./outline-painter.helper.ts";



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
  select: "select",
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
    hidden: new Set<string>(),
    camera: { x: -40, y: -60, zoom: 0.5 },
    screen: { width: 1920, height: 1080 },
    pixels: { width: 1000, height: 700 },
    ratio: 1,
    ...change,
  };
}

/**
 * @description
 * Paint a frame on a canvas of its own, with a painter that has painted nothing before
 *
 * @param painted - The frame to paint
 * @returns Every call the painting made, in order
 */
function paint(painted: IContentFrame): Array<IContextCall> {
  const canvas = document.createElement("canvas");

  createOutlinePainter(canvas, THEME).paint(painted);

  return getRecording(canvas).calls;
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

/**
 * @description
 * Read the numbers a call was made with
 *
 * @param call - The call, or nothing when no such call was made
 * @returns What it was called with, as numbers, which is nothing for no call
 */
function numbers(call: IContextCall | undefined): Array<number> {
  return (call?.args ?? []).map(Number);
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

    it("should not be drawn at all while it is hidden in the editor, neither its rectangle nor its name", () => {
      const other = { ...SPRITE, id: "b", name: "Badge", position: { x: 300, y: 100 } };
      const calls = paint(frame([SPRITE, other], { hidden: new Set(["a"]) }));

      expect(fills(calls, "outline")).toHaveLength(4);
      expect(texts(calls).some(call => call.args[0] === "Logo")).toBe(false);
      expect(texts(calls).some(call => call.args[0] === "Badge")).toBe(true);
    });

    it("should have its name over its corner, whole while its rectangle is as wide as the name", () => {
      const calls = paint(frame([SPRITE]));
      const name = texts(calls).find(call => call.args[0] === "Logo");

      expect(name?.args).toEqual(["Logo", 170, 147]);
      expect(name?.state).toMatchObject({ fillStyle: "label", font: "500 10px Inter", textAlign: "left", textBaseline: "alphabetic" });
      expect(calls.some(call => call.method === "clip")).toBe(false);
    });

    it("should shorten a name its rectangle is narrower than, to the letters that fit before an ellipsis", () => {
      // 65 units are 98 pixels wide here, and a letter of the name is 6: fifteen of them and the ellipsis fit.
      const long = { ...SPRITE, name: "Background of the menu", textSize: { x: 65, y: 64 } };
      const [, name] = texts(paint(frame([long])));

      expect(name?.args).toEqual(["Background of t…", 170, 147]);
    });

    it("should shorten a name again when the room it has changes", () => {
      const canvas = document.createElement("canvas");
      const painter = createOutlinePainter(canvas, THEME);
      const long = { ...SPRITE, name: "Background of the menu", textSize: { x: 65, y: 64 } };

      painter.paint(frame([long]));
      painter.paint(frame([long], { camera: { x: -40, y: -60, zoom: 0.25 } }));
      painter.paint(frame([long]));

      expect(texts(getRecording(canvas).calls).map(call => call.args[0]).filter(text => String(text).endsWith("…"))).toEqual([
        "Background of t…",
        "Backgro…",
        "Background of t…",
      ]);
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
      expect(calls.some(call => call.method === "clip")).toBe(false);
    });

    it("should set every text in the one size its letters were measured at, with the canvas scaled to the size it shows at", () => {
      // The rectangle is 150 by 48 pixels from (170, 151): a row of 48 takes letters of 34.56, a quarter of that from its left.
      const textdraw = createTextDraw({ id: "a", name: "Title", text: "Hello", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 } });
      const calls = paint(frame([textdraw]));
      const at = calls.findIndex(call => call.method === "fillText" && call.args[0] === "Hello");
      const [scale = 0, , , , x = 0, y = 0] = numbers(calls.slice(0, at).findLast(call => call.method === "setTransform"));
      const [, left, middle = 0] = numbers(calls[at]);

      expect(calls[at]?.state.font).toBe("100px Inter");
      expect(scale).toBeCloseTo(0.3456, 6);
      expect([x, y]).toEqual([178.64, 151]);
      expect(left).toBe(0);
      expect(y + middle * scale).toBeCloseTo(151 + 24, 6);
    });

    it("should leave the canvas counting in its own pixels again once the texts are drawn, for the names that follow", () => {
      const textdraw = createTextDraw({ id: "a", name: "Title", text: "Hello", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 } });
      const calls = paint(frame([textdraw]));
      const name = calls.findIndex(call => call.method === "fillText" && call.args[0] === "Title");

      expect(calls.slice(0, name).findLast(call => call.method === "setTransform")?.args).toEqual([1, 0, 0, 1, 0, 0]);
      expect(calls[name]?.args).toEqual(["Title", 170, 147]);
    });

    it("should cut at its rectangle the text that would cross it, and no other", () => {
      // Letters a tenth as wide as they are tall make a rectangle far narrower than the text set in the interface font.
      const narrow = createTextDraw({ id: "a", name: "Narrow", text: "Hello", position: { x: 100, y: 100 }, letterSize: { x: 0.1, y: 4 } });
      const wide = createTextDraw({ id: "b", name: "Wide", text: "World", position: { x: 300, y: 100 }, letterSize: { x: 1, y: 4 } });
      const calls = paint(frame([narrow, wide]));
      const clipAt = calls.findIndex(call => call.method === "clip");
      const restoreAt = calls.findIndex(call => call.method === "restore");
      const at = (text: string): number => calls.findIndex(call => call.method === "fillText" && call.args[0] === text);

      const [left = 0, top = 0, width = 0, height = 0] = numbers(calls.find(call => call.method === "rect"));
      const [scale = 0, , , , x = 0, y = 0] = numbers(calls.slice(0, clipAt).findLast(call => call.method === "setTransform"));

      // The rectangle the text is cut at is the one of the TextDraw, 15 by 48 pixels from (170, 151), as the scaled canvas counts it.
      expect(calls.filter(call => call.method === "clip")).toHaveLength(1);
      expect(calls.filter(call => call.method === "rect")).toHaveLength(1);
      expect([x + left * scale, y + top * scale, width * scale, height * scale].map(value => Math.round(value * 1e6) / 1e6)).toEqual([170, 151, 15, 48]);
      expect(clipAt).toBeLessThan(at("Hello"));
      expect(at("Hello")).toBeLessThan(restoreAt);
      expect(restoreAt).toBeLessThan(at("World"));
      expect(calls[at("World")]?.state).toMatchObject({ fillStyle: "text", textBaseline: "middle" });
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

      // The diagonals of every picture are one path, stroked once.
      expect(calls.filter(call => call.method === "stroke")).toHaveLength(1);
      expect(calls.filter(call => call.method === "moveTo")).toHaveLength(4);
      expect(calls.filter(call => call.method === "moveTo").map(call => call.args)).toContainEqual([170, 151]);
      expect(calls.filter(call => call.method === "lineTo").map(call => call.args)).toContainEqual([266, 228]);
      expect(texts(calls).map(call => call.args[0])).toEqual(["1920 × 1080 · 16:9", "Logo", "Car"]);
    });

    it("should stroke nothing when the document has no picture", () => {
      const textdraw = createTextDraw({ id: "a", name: "Title", text: "Hello", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 } });

      expect(paint(frame([textdraw])).some(call => call.method === "stroke")).toBe(false);
    });

    it("should be drawn in the order of the document, which is the order the game draws in", () => {
      const names = ["First", "Second", "Third"].map((name, index) => ({ ...SPRITE, id: name, name, position: { x: 100 + index * 10, y: 100 } }));
      const calls = paint(frame(names));

      expect(texts(calls).slice(1).map(call => call.args[0])).toEqual(["First", "Second", "Third"]);
      expect(fills(calls, "outline").filter((_, index) => index % 4 === 0).map(rect => rect[0])).toEqual([170, 185, 200]);
    });

    it("should be painted kind by kind: every rectangle, then the diagonals, then the texts, then the names", () => {
      const title = createTextDraw({ id: "t", name: "Title", text: "Hello", position: { x: 300, y: 100 }, letterSize: { x: 1, y: 4 } });
      const calls = paint(frame([SPRITE, title]));
      const last = (method: string, fillStyle: string): number => calls.findLastIndex(call => call.method === method && call.state.fillStyle === fillStyle);
      const first = (method: string, fillStyle: string): number => calls.findIndex(call => call.method === method && call.state.fillStyle === fillStyle);
      const stroke = calls.findIndex(call => call.method === "stroke");

      expect(last("fillRect", "outline")).toBeLessThan(stroke);
      expect(stroke).toBeLessThan(first("fillText", "text"));
      expect(last("fillText", "text")).toBeLessThan(calls.findIndex(call => call.method === "fillText" && call.args[0] === "Logo"));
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

    it("should work out what it draws of a TextDraw once, and only place it in the frames that follow", () => {
      const canvas = document.createElement("canvas");
      const painter = createOutlinePainter(canvas, THEME);
      let reads = 0;

      // A TextDraw that counts how many times its text is read.
      const counted = Object.defineProperty({ ...SPRITE, font: EFont.SUBTITLES }, "text", {
        get: () => {
          reads += 1;

          return "Hello";
        },
      });

      painter.paint(frame([counted]));

      const first = reads;

      painter.paint(frame([counted], { camera: { x: -30, y: -60, zoom: 0.75 } }));
      painter.paint(frame([counted]));

      expect(first).toBeGreaterThan(0);
      expect(reads).toBe(first);
      expect(texts(getRecording(canvas).calls).filter(call => call.args[0] === "Hello")).toHaveLength(3);
    });

    it("should measure each letter once, however many TextDraws and frames it is in", () => {
      const canvas = document.createElement("canvas");
      const painter = createOutlinePainter(canvas, THEME);
      const measured = (): Array<unknown> => getRecording(canvas).calls.filter(call => call.method === "measureText").map(call => call.args[0]);

      painter.paint(frame([SPRITE, { ...SPRITE, id: "b", name: "Gogo" }]));

      // The letters of the two names, and the ellipsis a shortened name ends with.
      expect(measured()).toEqual(["L", "o", "g", "G", "…"]);

      painter.paint(frame([SPRITE, { ...SPRITE, id: "c", name: "Logo" }], { camera: { x: -30, y: -60, zoom: 0.5 } }));

      expect(measured()).toHaveLength(5);
    });

    it("should measure the letters of a name and those of a text each in the font they are drawn in", () => {
      const canvas = document.createElement("canvas");
      const title = createTextDraw({ id: "t", name: "A", text: "A", position: { x: 300, y: 100 }, letterSize: { x: 1, y: 4 } });

      createOutlinePainter(canvas, THEME).paint(frame([title]));

      const fonts = getRecording(canvas).calls.filter(call => call.method === "measureText" && call.args[0] === "A").map(call => call.state.font);

      expect(fonts).toEqual(["100px Inter", "500 100px Inter"]);
    });

    it("should have room for as many TextDraws as a frame shows, and show none of an earlier frame in a later one", () => {
      const canvas = document.createElement("canvas");
      const painter = createOutlinePainter(canvas, THEME);
      const many = Array.from({ length: 600 }, (_, index) => ({ ...SPRITE, id: `s${index}`, position: { x: index, y: 100 } }));

      painter.paint(frame(many));

      expect(fills(getRecording(canvas).calls, "outline")).toHaveLength(600 * 4);

      getRecording(canvas).calls.length = 0;
      painter.paint(frame([SPRITE]));

      expect(fills(getRecording(canvas).calls, "outline")).toHaveLength(4);
      expect(getRecording(canvas).calls.filter(call => call.method === "moveTo")).toHaveLength(2);
      expect(texts(getRecording(canvas).calls).map(call => call.args[0])).toEqual(["1920 × 1080 · 16:9", "Logo"]);
    });
  });
});
