import type { TTextDrawInit } from "@satd/model";

import type { IContextCall } from "../../test/context.ts";
import type { IFrame } from "../types/frame.type.ts";
import type { ITyped } from "../types/typing.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, describe, expect, it } from "vitest";

import { createRecordingContext } from "../../test/context.ts";
import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { fills, frame } from "../../test/frame.ts";
import { layOut } from "../../test/layout.ts";
import { TEST_THEME } from "../../test/theme.ts";
import { typed } from "../../test/typing.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { forgetWidths } from "../typing/caret.helper.ts";
import { paintTyping } from "./typing-painter.helper.ts";



/**
 * @description
 * Paint what shows of the typing over a text at (100, 50), on a screen where a unit is a pixel, at twice its size, 100 pixels in and 60 down:
 * so the text starts at 300 across and 160 down. A space is 16 wide there, A, B, C and D are 42, 52, 24 and 34, and the lines are 72 apart.
 *
 * @param text - What is typed, or null for nothing
 * @param change - What else differs from a frame with a text on it
 * @param init - What else differs from a text with letters of 1 by 4
 * @returns Every call the painting made, in order
 */
function paint(text: ITyped | null, change: Partial<IFrame> = {}, init: Partial<TTextDrawInit> = {}): Array<IContextCall> {
  const { calls, context } = createRecordingContext();
  const textdraws = [createTextDraw({ id: "a", name: "a", text: text?.drawn ?? text?.text ?? "", position: { x: 100, y: 50 }, letterSize: { x: 1, y: 4 }, textSize: { x: 1280, y: 1280 }, shadow: 0, ...init })];
  const painted = frame({
    document: createDocument({ name: "Untitled", textdraws }),
    layout: layOut(textdraws, { screen: { width: 640, height: 448 }, data: TEST_FONT_DATA }),
    mode: EViewMode.GAME,
    typing: text,
    ...change,
  });

  paintTyping(context, painted, painted.camera, TEST_THEME);

  return calls;
}

/**
 * @description
 * Read the words a painting wrote, each with its color and where it starts
 *
 * @param calls - The calls of the painting
 * @returns The words
 */
function words(calls: ReadonlyArray<IContextCall>): Array<readonly [text: unknown, color: unknown, x: unknown]> {
  return calls.filter(call => call.method === "fillText").map(call => [call.args[0], call.state.fillStyle, call.args[1]]);
}

/**
 * @description
 * Read where the tips of the marks a painting drew are, each with its color
 *
 * @param calls - The calls of the painting
 * @returns The marks, without the dark ones around them
 */
function marks(calls: ReadonlyArray<IContextCall>): Array<ReadonlyArray<unknown>> {
  return calls.filter((call, index) => call.method === "lineTo" && calls[index + 1]?.method === "closePath" && call.state.fillStyle !== "casing").map(call => [call.state.fillStyle, ...call.args]);
}

describe("the painter of what is typed", () => {
  afterEach(forgetWidths);

  it("should draw nothing while nothing is typed, or for a text that is not there", () => {
    expect(paint(null)).toEqual([]);
    expect(paint(typed("A", 1, 1, { id: "gone" }))).toEqual([]);
  });

  it("should draw the caret where it stands, as high as the lines are apart, with a dark line around it", () => {
    const calls = paint(typed("AB", 1));

    expect(fills(calls, "casing").map(call => call.args)).toEqual([[341, 159, 4, 74]]);
    expect(fills(calls, "select").map(call => call.args)).toEqual([[342, 160, 2, 72]]);
  });

  it("should draw it as thick on a dense display, and not while it is gone in its blinking", () => {
    expect(fills(paint(typed("AB", 1), { ratio: 2 }), "select").map(call => call.args)).toEqual([[684, 320, 3, 144]]);
    expect(paint(typed("AB", 1, 1, { isLit: false }))).toEqual([]);
  });

  it("should draw it upward in a text whose lines go up", () => {
    expect(fills(paint(typed("A", 0), {}, { letterSize: { x: 1, y: -4 } }), "select").map(call => call.args)).toEqual([[300, 88, 2, 72]]);
  });

  it("should draw what is selected line by line, a little past the end of one whose new line is selected too, and no caret", () => {
    const calls = paint(typed("AB\nC", 1, 6));
    const [first, second, ...others] = fills(calls, "select");

    expect([first, second].map(call => [call?.args, call?.state.globalAlpha])).toEqual([[[342, 160, 57, 72], 0.4], [[300, 232, 24, 72], 0.4]]);
    expect(others).toEqual([]);
  });

  it("should draw it half as strong while the window has not the keyboard", () => {
    expect(fills(paint(typed("AB", 0, 2, { isActive: false })), "select").map(call => call.state.globalAlpha)).toEqual([0.2]);
  });

  it("should draw one frame around words that were given a color just now, whatever lines they are on, and nothing over them, for the color to be seen as it is", () => {
    const calls = paint(typed("AB\nC", 1, 6, { isColored: true }));
    const clips = calls.flatMap((call, index) => call.method === "clip" ? [[call.args, calls.slice(index - 2, index).map(({ args, method }) => [method, args])]] : []);

    // What is filled after this is only seen around the words of both lines, and not between the two.
    expect(clips).toEqual([
      [["evenodd"], [["rect", [0, 0, 1000, 700]], ["rect", [342, 160, 57, 72]]]],
      [["evenodd"], [["rect", [0, 0, 1000, 700]], ["rect", [300, 232, 24, 72]]]],
    ]);
    expect(calls.findLastIndex(call => call.method === "clip")).toBeLessThan(calls.findIndex(call => call.method === "fillRect"));
    expect(fills(calls, "casing").map(call => call.args)).toEqual([[340, 158, 61, 76], [298, 230, 28, 76]]);
    expect(fills(calls, "select").map(call => call.args)).toEqual([[341, 159, 59, 74], [299, 231, 26, 74]]);
    expect(fills(calls, "select").every(call => (call.state.globalAlpha ?? 1) === 1)).toBe(true);
    expect(calls.filter(call => call.method === "restore")).toHaveLength(1);
  });

  it("should draw a mark where each code stands, and none for a new line", () => {
    expect(marks(paint(typed("~r~A ~w~B\n~g~C")))).toEqual([["select", 300, 160], ["select", 358, 160], ["select", 300, 232]]);
    expect(marks(paint(typed("A~n~B")))).toEqual([]);
  });

  it("should draw the mark in red for what the game has nothing for", () => {
    expect(marks(paint(typed("50% ~off a漢 day")))).toEqual([["wrong", 404, 160], ["wrong", 550, 160]]);
  });

  it("should write the code at the caret out over its line, with the caret after it or before it, and draw no mark for it", () => {
    const after = paint(typed("A~r~B", 4));
    const before = paint(typed("A~r~B", 1));

    // A letter of the code is 6.6 wide here, so three are 20. The label is 18 high, and stands 2 over the line.
    expect(after.filter(call => call.method === "roundRect").map(call => call.args.slice(0, 4))).toEqual([[316, 139, 34, 20], [317, 140, 32, 18]]);
    expect(words(after)).toEqual([["~r~", "on-select", 321]]);
    expect(fills(after, "on-select").map(call => call.args)).toEqual([[342, 142, 2, 18]]);
    expect(words(before)).toEqual([["~r~", "on-select", 345]]);
    expect(marks(after)).toEqual([]);
    expect(marks(before)).toEqual([]);
  });

  it("should write it out under the last of several lines, and over the line of any other", () => {
    const tops = [typed("A\n~r~B", 7), typed("~r~A\nB", 3)].map(text => paint(text).filter(call => call.method === "roundRect").at(-1)?.args[1]);

    expect(tops).toEqual([308, 140]);
  });

  it("should write it out on the other side where there is no room", () => {
    const top = (text: ITyped, y: number): unknown => paint(text, { camera: { x: -50, y, zoom: 2 } }).filter(call => call.method === "roundRect").at(-1)?.args[1];

    // The line starts at the top of the stage, and ends at its bottom.
    expect(top(typed("~r~A", 3), 50)).toBe(76);
    expect(top(typed("A\n~r~B", 7), -228)).toBe(608);
  });

  it("should keep it on the stage, with the caret in it where it is then", () => {
    const calls = paint(typed("~k~~PED_FIREWEAPON_ALT~A", 23), { camera: { x: 95, y: -30, zoom: 2 } });

    expect(calls.filter(call => call.method === "roundRect").at(-1)?.args[0]).toBe(1);
    expect(fills(calls, "on-select")).toHaveLength(1);
    expect(Number(fills(calls, "on-select")[0]?.args[0])).toBeGreaterThan(100);
  });

  it("should turn one around that is selected", () => {
    const calls = paint(typed("A~r~B", 1, 4));

    expect(words(calls)).toEqual([["~r~", "readout", 341]]);
    expect(fills(calls, "on-select").map(call => call.args)).toEqual([[341, 141, 20, 16]]);
  });

  it("should write out on red what the game has nothing for", () => {
    const calls = paint(typed("A漢B", 2));

    expect(calls.filter(call => call.method === "fill").map(call => call.state.fillStyle)).toEqual(["casing", "wrong"]);
  });

  it("should draw a line under what an input method composes", () => {
    const calls = paint(typed("ABC", 2, 2, { composed: [1, 2] }));

    expect(fills(calls, "select").map(call => call.args)[0]).toEqual([342, 232, 52, 1]);
  });
});
