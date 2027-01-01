import type { ITextDraw } from "@satd/model";

import type { IContextCall } from "../../test/context.ts";
import type { IContentFrame } from "../types/frame.type.ts";

import { EHudPart } from "@satd/hud";
import { createDocument, createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { getRecording } from "../../test/context.ts";
import { sides } from "../../test/frame.ts";
import { layOut } from "../../test/layout.ts";
import { TEST_THEME } from "../../test/theme.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { createContentPainter } from "./content-painter.helper.ts";
import { createOutlinePainter } from "./outline-painter.helper.ts";



/**
 * @description
 * Make a frame that shows the game's screen at half its size, from (20, 30) of a canvas of 1000 by 700
 *
 * @param textdraws - The TextDraws of its document
 * @param change - What differs from that frame
 * @returns The frame
 */
function frame(textdraws: ReadonlyArray<ITextDraw> = [], change: Partial<IContentFrame> = {}): IContentFrame {
  const base = {
    document: createDocument({ name: "Untitled", textdraws }),
    hidden: new Set<string>(),
    mode: EViewMode.OUTLINE,
    revision: 0,
    background: DEFAULT_BACKGROUND,
    picture: null,
    hud: [],
    camera: { x: -40, y: -60, zoom: 0.5 },
    screen: { width: 1920, height: 1080 },
    pixels: { width: 1000, height: 700 },
    ratio: 1,
    ...change,
  };

  return { layout: layOut(textdraws, { screen: base.screen, hidden: base.hidden }), ...base };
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

  createContentPainter(canvas, TEST_THEME, createOutlinePainter(TEST_THEME)).paint(painted);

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

describe("the content painter", () => {
  describe("the stage", () => {
    it("should cover the whole canvas with the surround before anything else", () => {
      const [first] = paint(frame());

      expect(first).toMatchObject({ method: "fillRect", args: [0, 0, 1000, 700], state: { fillStyle: "surround", globalAlpha: 1 } });
    });

    it("should draw the game's screen where the camera shows it, as large as the target screen at that zoom", () => {
      expect(fills(paint(frame()), "screen")).toEqual([[20, 30, 960, 540]]);
    });

    it("should draw what the project shows behind its TextDraws on the screen", () => {
      const calls = paint(frame([], { background: { kind: EBackground.COLOR, color: 0x736FEEFF } }));

      expect(fills(calls, "screen")).toEqual([]);
      expect(fills(calls, "rgb(115 111 238 / 1)")).toEqual([[20, 30, 960, 540]]);
      expect(fills(paint(frame([], { background: { kind: EBackground.CHECKERBOARD, color: 0 } })), "checker-dark")).toEqual([[20, 30, 960, 540]]);
    });

    it("should draw the picture the project is laid over, stretched over the screen", () => {
      const picture = { name: "server.png", width: 800, height: 600, image: {} as CanvasImageSource };
      const calls = paint(frame([], { background: { kind: EBackground.PICTURE, color: 0 }, picture }));

      expect(calls.find(call => call.method === "drawImage")?.args).toEqual([picture.image, 20, 30, 960, 540]);
    });

    it("should draw what shows of the HUD of the game over what lies behind the TextDraws, and leave what SA-MP shows to its own canvas", () => {
      const picture = { name: "server.png", width: 800, height: 600, image: {} as CanvasImageSource };
      const [health, chat] = [{} as HTMLCanvasElement, {} as HTMLCanvasElement];
      const hud = [
        { part: EHudPart.HEALTH, isOver: false, rect: { x: 1600, y: 100, width: 200, height: 20 }, image: health },
        { part: EHudPart.CHAT, isOver: true, rect: { x: 40, y: 10, width: 900, height: 200 }, image: chat },
      ];
      const drawn = paint(frame([], { background: { kind: EBackground.PICTURE, color: 0 }, picture, hud })).filter(call => call.method === "drawImage");

      expect(drawn.map(call => call.args)).toEqual([[picture.image, 20, 30, 960, 540], [health, 820, 80, 100, 10]]);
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

    it("should draw the frame and the label as many device pixels larger as the display has to a pixel", () => {
      const calls = paint(frame([], { ratio: 2, pixels: { width: 2000, height: 1400 } }));

      expect(fills(calls, "frame")).toEqual([[38, 58, 1924, 1084]]);
      expect(texts(calls)[0]?.state.font).toBe("500 22px Inter");
    });
  });

  describe("the document", () => {
    const sprite = createTextDraw({ id: "a", name: "Logo", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: 64, y: 64 } });

    it("should draw every TextDraw in outline, over the game's screen", () => {
      const calls = paint(frame([sprite]));
      const screenAt = calls.findIndex(call => call.state.fillStyle === "screen");
      const outlineAt = calls.findIndex(call => call.method === "strokeRect" && call.state.strokeStyle === "outline");

      expect(outlineAt).toBeGreaterThan(screenAt);
      expect(texts(calls).map(call => call.args[0])).toContain("Logo");
    });

    it("should draw nothing over the screen for a document with no TextDraw", () => {
      expect(sides(paint(frame()), "outline")).toEqual([]);
    });

    it("should leave the TextDraws to the game view when it is the one shown, and paint the stage alone", () => {
      const calls = paint(frame([sprite], { mode: EViewMode.GAME }));

      expect(sides(calls, "outline")).toEqual([]);
      expect(fills(calls, "screen")).toEqual([[20, 30, 960, 540]]);
      expect(texts(calls).map(call => call.args[0])).toEqual(["1920 × 1080 · 16:9"]);
    });
  });

  describe("the painter", () => {
    it("should paint on the canvas it was created for, which needs no transparency of its own", () => {
      const canvas = document.createElement("canvas");
      const painter = createContentPainter(canvas, TEST_THEME, createOutlinePainter(TEST_THEME));

      painter.paint(frame());

      expect(getRecording(canvas).calls.length).toBeGreaterThan(0);
    });
  });
});
