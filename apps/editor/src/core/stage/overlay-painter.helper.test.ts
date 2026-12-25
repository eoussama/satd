import type { IContextCall } from "../../test/context.ts";
import type { IFrame } from "../types/frame.type.ts";

import { createDocument, createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { createRecordingContext } from "../../test/context.ts";
import { layOut } from "../../test/layout.ts";
import { TEST_THEME } from "../../test/theme.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { GRID_MAJOR_ALPHA, GRID_MINOR_ALPHA, RULER_TICK_ALPHA } from "../consts/stage.const.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { createOutlinePainter } from "./outline-painter.helper.ts";
import { paintOverlay } from "./overlay-painter.helper.ts";



const THEME = TEST_THEME;

/**
 * @description
 * Make a frame that shows a game's screen of 640 by 448, where a unit is a pixel, at twice its size
 * from (100, 60) of a canvas of 1000 by 700, with neither the grid nor the rulers
 *
 * @param change - What differs from that frame
 * @returns The frame
 */
function frame(change: Partial<IFrame> = {}): IFrame {
  const base = {
    document: createDocument({ name: "Untitled" }),
    hidden: new Set<string>(),
    mode: EViewMode.OUTLINE,
    revision: 0,
    background: DEFAULT_BACKGROUND,
    picture: null,
    selection: [],
    hovered: null,
    camera: { x: -50, y: -30, zoom: 2 },
    screen: { width: 640, height: 448 },
    pixels: { width: 1000, height: 700 },
    ratio: 1,
    options: { grid: false, rulers: false, snapping: true, outline: false, gridSize: 10 },
    rulerUnit: ERulerUnit.CANVAS,
    cursor: null,
    ...change,
  };

  return { layout: layOut(base.document.textdraws, { screen: base.screen, hidden: base.hidden }), ...base };
}

/**
 * @description
 * Paint the overlay of a frame on a recording context
 *
 * @param painted - The frame to paint
 * @param unpainted - The ids of the TextDraws the game view has no pixels for, or null when none is to be outlined
 * @returns Every call the painting made, in order
 */
function paint(painted: IFrame, unpainted: ReadonlySet<string> | null = null): Array<IContextCall> {
  const { context, calls } = createRecordingContext();

  paintOverlay(context, painted, THEME, createOutlinePainter(THEME), unpainted);

  return calls;
}

/**
 * @description
 * Pick the rectangles a painting filled in one color
 *
 * @param calls - The calls of the painting
 * @param fillStyle - The color
 * @returns The calls that filled them
 */
function fills(calls: ReadonlyArray<IContextCall>, fillStyle: string): Array<IContextCall> {
  return calls.filter(call => call.method === "fillRect" && call.state.fillStyle === fillStyle);
}

const GRID = { grid: true, rulers: false, snapping: true, outline: false, gridSize: 10 };
const RULERS = { grid: false, rulers: true, snapping: true, outline: false, gridSize: 10 };

describe("the overlay painter", () => {
  it("should clear the whole canvas first, and draw nothing while the grid and the rulers are hidden", () => {
    const calls = paint(frame());

    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ method: "clearRect", args: [0, 0, 1000, 700] });
  });

  describe("the grid", () => {
    it("should draw a line for every step of the grid across the game's screen, and none on its edges", () => {
      const lines = fills(paint(frame({ options: GRID })), "grid");
      const upright = lines.filter(call => call.args[2] === 1);
      const level = lines.filter(call => call.args[3] === 1);

      // 640 units in steps of 10 are 63 lines between the edges, and 448 units are 44.
      expect(upright).toHaveLength(63);
      expect(level).toHaveLength(44);
      expect(upright.map(call => call.args[0])).not.toContain(100);
      expect(upright.map(call => call.args[0])).not.toContain(1380);
    });

    it("should run every line from one edge of the screen to the other", () => {
      const lines = fills(paint(frame({ options: GRID })), "grid");

      expect(lines.find(call => call.args[2] === 1)?.args).toEqual([120, 60, 1, 896]);
      expect(lines.find(call => call.args[3] === 1)?.args).toEqual([100, 80, 1280, 1]);
    });

    it("should draw every fifth line stronger, and the others faint", () => {
      const upright = fills(paint(frame({ options: GRID })), "grid").filter(call => call.args[2] === 1);
      const major = upright.filter(call => call.state.globalAlpha === GRID_MAJOR_ALPHA);
      const minor = upright.filter(call => call.state.globalAlpha === GRID_MINOR_ALPHA);

      expect(major.map(call => call.args[0])).toEqual([200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300]);
      expect(minor).toHaveLength(63 - 12);
    });

    it("should lay a dark line beside every line, as faint, which shows where the background is light", () => {
      const calls = paint(frame({ options: GRID }));
      const light = fills(calls, "grid");
      const dark = fills(calls, "shade");
      const [across] = light.filter(call => call.args[3] === 1);

      expect(dark).toHaveLength(light.length);
      expect(dark.map(call => call.state.globalAlpha)).toEqual(light.map(call => call.state.globalAlpha));
      expect(dark.some(call => call.args.join() === "121,60,1,896")).toBe(true);
      expect(across?.args).toEqual([100, 80, 1280, 1]);
      expect(dark.some(call => call.args.join() === "100,81,1280,1")).toBe(true);
    });

    it("should leave only the major lines once the others would be too close", () => {
      const lines = fills(paint(frame({ options: GRID, camera: { x: -50, y: -30, zoom: 0.5 } })), "grid");

      // At half a pixel to the unit the major lines are every 100 units: six across the width, four across the height.
      expect(lines.every(call => call.state.globalAlpha === GRID_MAJOR_ALPHA)).toBe(true);
      expect(lines.filter(call => call.args[2] === 1).map(call => call.args[0])).toEqual([75, 125, 175, 225, 275, 325]);
      expect(lines.filter(call => call.args[3] === 1)).toHaveLength(4);
    });

    it("should follow the size of the grid", () => {
      const lines = fills(paint(frame({ options: { ...GRID, gridSize: 64 } })), "grid");

      expect(lines.filter(call => call.args[2] === 1)).toHaveLength(9);
      expect(lines.filter(call => call.args[3] === 1)).toHaveLength(6);
    });

    it("should count in canvas units on a screen that stretches them, each axis by itself", () => {
      const lines = fills(paint(frame({ options: { ...GRID, gridSize: 64 }, screen: { width: 1920, height: 1080 }, camera: { x: 0, y: 0, zoom: 1 } })), "grid");

      expect(lines.filter(call => call.args[2] === 1).map(call => Number(call.args[0])).toSorted((a, b) => a - b)).toEqual([192, 384, 576, 768, 960, 1152, 1344, 1536, 1728]);
      expect(lines.filter(call => call.args[3] === 1).map(call => Number(call.args[1])).toSorted((a, b) => a - b)).toEqual([154, 309, 463, 617, 771, 926]);
    });

    it("should leave the context opaque when it is done", () => {
      const calls = paint(frame({ options: { ...GRID, rulers: true } }));
      const ruler = fills(calls, "ruler")[0];

      expect(ruler?.state.globalAlpha).toBe(1);
    });
  });

  describe("the units of the rulers", () => {
    /**
     * @description
     * Read the numbers of the top ruler of a frame, each with the x of the canvas it is written at
     *
     * @param painted - The frame to paint
     * @returns The numbers and where they are, from the left
     */
    function numbers(painted: IFrame): Array<[string, number]> {
      return paint(painted)
        .filter(call => call.method === "fillText" && call.state.textAlign === "left")
        .map(call => [String(call.args[0]), Number(call.args[1])]);
    }

    const shown = { options: { grid: false, rulers: true, snapping: true, outline: false, gridSize: 10 }, screen: { width: 1920, height: 1080 }, camera: { x: 0, y: 0, zoom: 1 } };

    it("should count in canvas units, of which a screen of 1920 pixels has 640 across", () => {
      const labels = numbers(frame({ ...shown, pixels: { width: 1920, height: 400 } }));

      expect(labels.find(([label]) => label === "50")?.[1]).toBeCloseTo(150 + 3, 6);
      expect(labels.map(([label]) => Number(label)).filter(value => value >= 0).at(-1)).toBeLessThanOrEqual(640);
    });

    it("should count in the pixels of the target screen when the settings ask for them", () => {
      const labels = numbers(frame({ ...shown, rulerUnit: ERulerUnit.PIXELS, pixels: { width: 1920, height: 400 } }));

      expect(labels.find(([label]) => label === "100")?.[1]).toBeCloseTo(100 + 3, 6);
      expect(labels.some(([label]) => label === "1900")).toBe(true);
    });
  });

  describe("the frames", () => {
    const document = createDocument({
      name: "Untitled",
      textdraws: [
        createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, position: { x: 10, y: 20 }, textSize: { x: 100, y: 50 } }),
        createTextDraw({ id: "b", name: "B", font: EFont.SPRITE, position: { x: 200, y: 100 }, textSize: { x: 40, y: 40 } }),
      ],
    });

    it("should frame a selected TextDraw on the edges of its rectangle, one pixel thick", () => {
      const calls = fills(paint(frame({ document, selection: ["a"] })), "select");

      // The rectangle starts at (10, 20) units, which is (120, 100) on the canvas, and is 200 by 100 pixels.
      expect(calls.map(call => call.args)).toEqual([
        [120, 100, 200, 1],
        [120, 199, 200, 1],
        [120, 100, 1, 100],
        [319, 100, 1, 100],
      ]);
    });

    it("should frame every selected TextDraw, and none that is not", () => {
      expect(fills(paint(frame({ document, selection: ["a", "b"] })), "select")).toHaveLength(8);
      expect(fills(paint(frame({ document })), "select")).toHaveLength(0);
    });

    it("should frame the TextDraw the pointer is over with a thicker frame that grows outward", () => {
      const calls = fills(paint(frame({ document, hovered: "a" })), "select");

      expect(calls.map(call => call.args)).toEqual([
        [119, 99, 202, 2],
        [119, 199, 202, 2],
        [119, 99, 2, 102],
        [319, 99, 2, 102],
      ]);
    });

    it("should not frame a selected TextDraw that is hidden, and still frame a hidden one that is pointed at", () => {
      const hidden = new Set(["a"]);

      expect(fills(paint(frame({ document, hidden, selection: ["a"] })), "select")).toHaveLength(0);
      expect(fills(paint(frame({ document, hidden, hovered: "a" })), "select")).toHaveLength(4);
    });

    it("should lie around the pixels the game fills in the game view, and on the edges of the rectangle in outline", () => {
      const between = createDocument({ name: "Untitled", textdraws: [createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, position: { x: 10.25, y: 20.25 }, textSize: { x: 100, y: 50 } })] });

      // The rectangle runs from 10.25 to 110.25, and the game fills the pixels from 11 to 110 for it. A pixel is two of the canvas.
      expect(fills(paint(frame({ document: between, selection: ["a"] })), "select")[0]?.args).toEqual([121, 101, 200, 1]);
      expect(fills(paint(frame({ document: between, selection: ["a"], mode: EViewMode.GAME }), new Set()), "select")[0]?.args).toEqual([122, 102, 200, 1]);
    });

    it("should draw a TextDraw with no size as a line that can be seen", () => {
      const flat = createDocument({ name: "Untitled", textdraws: [createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, textSize: { x: 0, y: 0 } })] });
      const [top] = fills(paint(frame({ document: flat, selection: ["a"] })), "select");

      expect(top?.args.slice(2)).toEqual([1, 1]);
    });

    it("should be covered by the rulers, which are drawn after", () => {
      const calls = paint(frame({ document, selection: ["a"], options: RULERS }));
      const framed = calls.findIndex(call => call.state.fillStyle === "select");
      const ruled = calls.findIndex(call => call.state.fillStyle === "ruler");

      expect(framed).toBeGreaterThan(-1);
      expect(ruled).toBeGreaterThan(framed);
    });
  });

  describe("what the game view has no pixels for", () => {
    const document = createDocument({
      name: "Untitled",
      textdraws: [
        createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW, position: { x: 10, y: 20 }, textSize: { x: 100, y: 50 } }),
        createTextDraw({ id: "b", name: "B", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 200, y: 100 }, textSize: { x: 40, y: 40 } }),
      ],
    });

    it("should be drawn in outline, where it is, and nothing else of the document", () => {
      const calls = paint(frame({ document, mode: EViewMode.GAME }), new Set(["a"]));

      expect(fills(calls, "text").map(call => call.args)[0]).toEqual([120, 100, 200, 1]);
      expect(fills(calls, "text")).toHaveLength(4);
      expect(calls.filter(call => call.method === "fillText").map(call => call.args[0])).toEqual(["Model 0", "A"]);
    });

    it("should be drawn on the edges its frame has, which are those of the pixels the game would fill", () => {
      const between = createDocument({ name: "Untitled", textdraws: [createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW, position: { x: 10.25, y: 20.25 }, textSize: { x: 100, y: 50 } })] });
      const calls = paint(frame({ document: between, mode: EViewMode.GAME, selection: ["a"] }), new Set(["a"]));

      expect(fills(calls, "text").map(call => call.args)).toEqual(fills(calls, "select").map(call => call.args));
      expect(fills(calls, "text")[0]?.args).toEqual([122, 102, 200, 1]);
    });

    it("should be nothing when the game view painted everything, or is not the view that shows", () => {
      expect(fills(paint(frame({ document, mode: EViewMode.GAME }), new Set()), "text")).toEqual([]);
      expect(fills(paint(frame({ document })), "text")).toEqual([]);
    });

    it("should lie under the frames of what is selected, and under the rulers", () => {
      const calls = paint(frame({ document, mode: EViewMode.GAME, selection: ["a"], options: RULERS }), new Set(["a"]));
      const outlined = calls.findIndex(call => call.state.fillStyle === "text");
      const framed = calls.findIndex(call => call.state.fillStyle === "select");
      const cleared = calls.findIndex(call => call.method === "clearRect");

      expect(outlined).toBeGreaterThan(cleared);
      expect(framed).toBeGreaterThan(outlined);
      expect(calls.findIndex(call => call.state.fillStyle === "ruler")).toBeGreaterThan(framed);
    });
  });

  describe("the rulers", () => {
    it("should lie along the top and the left of the stage, 20 pixels thick, over the grid", () => {
      const calls = paint(frame({ options: { ...RULERS, grid: true } }));
      const bands = fills(calls, "ruler").map(call => call.args);
      const lastLine = calls.findLastIndex(call => call.state.fillStyle === "grid");
      const firstBand = calls.findIndex(call => call.state.fillStyle === "ruler");

      expect(bands.slice(0, 2)).toEqual([[0, 0, 1000, 20], [0, 20, 20, 680]]);
      expect(firstBand).toBeGreaterThan(lastLine);
    });

    it("should number the top ruler in canvas units, each number after its tick", () => {
      const calls = paint(frame({ options: RULERS }));
      const numbers = calls.filter(call => call.method === "fillText" && call.state.textAlign === "left");

      // At two pixels to the unit the numbers are 50 units apart, and zero is at the left edge of the screen.
      expect(numbers.map(call => call.args[0])).toEqual(["-50", "0", "50", "100", "150", "200", "250", "300", "350", "400", "450"]);
      expect(numbers.find(call => call.args[0] === "0")?.args).toEqual(["0", 103, 10]);
      expect(numbers[0]?.state).toMatchObject({ fillStyle: "label", font: "10px Inter", globalAlpha: 1 });
    });

    it("should number the left ruler in canvas units, each number turned to read from the bottom up", () => {
      const calls = paint(frame({ options: RULERS }));
      const numbers = calls.filter(call => call.method === "fillText" && call.state.textAlign === "right");

      expect(numbers.map(call => call.args[0])).toEqual(["-50", "0", "50", "100", "150", "200", "250", "300"]);
      expect(calls.filter(call => call.method === "rotate").every(call => call.args[0] === -Math.PI / 2)).toBe(true);
      expect(calls.filter(call => call.method === "translate").map(call => call.args)).toContainEqual([10, 63]);
    });

    it("should cross the ruler with a numbered tick, and put four short ticks before the next", () => {
      const calls = paint(frame({ options: RULERS }));
      const ticks = calls.filter(call => call.method === "fillRect" && call.state.fillStyle === "label" && call.args[2] === 1).map(call => call.args);

      expect(ticks).toContainEqual([100, 0, 1, 20]);
      expect(ticks).toContainEqual([120, 16, 1, 4]);
      expect(ticks).toContainEqual([140, 16, 1, 4]);
      expect(ticks).toContainEqual([160, 16, 1, 4]);
      expect(ticks).toContainEqual([180, 16, 1, 4]);
      expect(ticks).toContainEqual([200, 0, 1, 20]);
      expect(calls.filter(call => call.method === "fillRect" && call.state.fillStyle === "label").every(call => call.state.globalAlpha === RULER_TICK_ALPHA)).toBe(true);
    });

    it("should count in canvas units on a screen that stretches them, each ruler by its own axis", () => {
      const calls = paint(frame({ options: RULERS, screen: { width: 1920, height: 1080 }, camera: { x: 0, y: 0, zoom: 1 } }));
      const top = calls.filter(call => call.method === "fillText" && call.state.textAlign === "left");
      const left = calls.filter(call => call.method === "fillText" && call.state.textAlign === "right");

      // A unit is 3 pixels wide and 2.41 tall there: 50 units are 150 pixels along the top, and 72.3 down the left.
      expect(top.find(call => call.args[0] === "50")?.args[1]).toBe(153);
      expect(left.map(call => call.args[0]).slice(0, 4)).toEqual(["0", "50", "100", "150"]);
    });

    it("should close the rulers with an edge of one pixel toward the canvas, and a corner where they meet", () => {
      const calls = paint(frame({ options: RULERS }));

      expect(fills(calls, "edge").map(call => call.args)).toEqual([[0, 19, 1000, 1], [19, 0, 1, 700]]);
      expect(fills(calls, "ruler").at(-1)?.args).toEqual([0, 0, 20, 20]);
    });

    it("should mark where the pointer is on both rulers", () => {
      const marks = fills(paint(frame({ options: RULERS, cursor: { x: 300.4, y: 200.6 } })), "mark");

      expect(marks.map(call => call.args)).toEqual([[300, 0, 1, 20], [0, 201, 20, 1]]);
    });

    it("should mark nothing while the pointer is off the stage", () => {
      expect(fills(paint(frame({ options: RULERS })), "mark")).toEqual([]);
    });

    it("should leave a mark out of the corner where the rulers meet", () => {
      const marks = fills(paint(frame({ options: RULERS, cursor: { x: 8, y: 300 } })), "mark");

      expect(marks.map(call => call.args)).toEqual([[0, 300, 20, 1]]);
    });

    it("should be as many device pixels thicker as a dense display has to a pixel", () => {
      const calls = paint(frame({ options: RULERS, pixels: { width: 2000, height: 1400 }, ratio: 2, cursor: { x: 300, y: 200 } }));

      expect(fills(calls, "ruler")[0]?.args).toEqual([0, 0, 2000, 40]);
      expect(fills(calls, "edge")[0]?.args).toEqual([0, 38, 2000, 2]);
      expect(fills(calls, "mark")[0]?.args).toEqual([600, 0, 2, 40]);
      expect(calls.find(call => call.method === "fillText")?.state.font).toBe("20px Inter");
    });

    it("should keep lines one device pixel thick where a pixel takes one and a half, as the borders of the interface are", () => {
      const calls = paint(frame({ options: { ...RULERS, grid: true }, pixels: { width: 1500, height: 1050 }, ratio: 1.5, cursor: { x: 300, y: 200 } }));

      expect(fills(calls, "ruler")[0]?.args).toEqual([0, 0, 1500, 30]);
      expect(fills(calls, "edge")[0]?.args).toEqual([0, 29, 1500, 1]);
      expect(fills(calls, "mark")[0]?.args).toEqual([450, 0, 1, 30]);
      expect(fills(calls, "grid")[0]?.args[2]).toBe(1);
    });
  });
});
