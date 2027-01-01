import type { ITextLayout } from "@satd/layout";
import type { TTextDrawInit } from "@satd/model";

import { ELayoutKind } from "@satd/layout";
import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { createRecordingContext } from "../../test/context.ts";
import { layOut } from "../../test/layout.ts";
import { getTextExtent } from "../textdraw/extent.helper.ts";
import { createLineMeasure, createLineSplitter, OWN_RUNS, placePieces, splitAtButtons } from "./outline-line.helper.ts";



/**
 * @description
 * Lay a text out on a screen as large as the canvas
 *
 * @param text - What it says
 * @param init - What else differs from a text in the corner
 * @returns Its layout
 */
function layOutText(text: string, init: Partial<TTextDrawInit> = {}): ITextLayout {
  const layout = layOut([createTextDraw({ id: "a", name: "a", text, letterSize: { x: 1, y: 4 }, ...init })], { screen: { width: 640, height: 448 } }).layouts.get("a");

  if (layout?.kind !== ELayoutKind.TEXT) {
    throw new Error("It is no text");
  }

  return layout;
}

describe("a line of the outline view", () => {
  it("should be parted at its buttons, without its other tokens", () => {
    expect(splitAtButtons("Press ~u~ or ~z~not", null)).toEqual([[{ text: "Press ", runs: OWN_RUNS }, { text: " or not", runs: OWN_RUNS }], null]);
    expect(splitAtButtons("", null)).toEqual([[{ text: "", runs: OWN_RUNS }], null]);
  });

  it("should have the colors its tokens give, each from the letter it starts at, and hand on the one it ends in", () => {
    const [RED, WHITE] = [0xB4191DFF, 0xE1E1E1FF];

    expect(splitAtButtons("A~z~B~r~C", null)).toEqual([[{ text: "ABC", runs: [{ start: 0, color: null }, { start: 2, color: RED }] }], RED]);
    expect(splitAtButtons("~r~Press ~u~ or ~w~", null)).toEqual([[{ text: "Press ", runs: [{ start: 0, color: RED }] }, { text: " or ", runs: [{ start: 0, color: RED }, { start: 4, color: WHITE }] }], WHITE]);
    expect(splitAtButtons("go on", RED)).toEqual([[{ text: "go on", runs: [{ start: 0, color: RED }] }], RED]);
    // What one token gives another takes before a letter has it, and the same one again changes nothing.
    expect(splitAtButtons("~w~~r~A~r~B", null)).toEqual([[{ text: "AB", runs: [{ start: 0, color: RED }] }], RED]);
  });

  it("should have a color lighter with each token for that, up to white, but for the color of the TextDraw, which it does not know", () => {
    const colors = (text: string): ReadonlyArray<string | undefined> => splitAtButtons(text, null)[0][0]!.runs.map(({ color }) => color?.toString(16).toUpperCase());

    expect(colors("~y~A~h~B~H~C")).toEqual(["E2C063FF", "FFFF94FF", "FFFFDEFF"]);
    expect(colors("~l~A~h~B")).toEqual(["FF"]);
    expect(colors("A~h~B~L~C")).toEqual([undefined]);
  });

  it("should be parted once for as long as it says the same", () => {
    const split = createLineSplitter();

    expect(split("~r~Red", null)).toEqual(splitAtButtons("~r~Red", null));
    expect(split("~r~Red", null)).toBe(split("~r~Red", null));
    expect(split("Red ~w~and", 0xB4191DFF)).toEqual(splitAtButtons("Red ~w~and", 0xB4191DFF));
    expect(split("Red ~w~and", null)[0][0]?.runs[0]?.color).toBeNull();
  });

  it("should be measured as a whole, and once for as long as it says the same", () => {
    const { calls, context } = createRecordingContext();
    const measure = createLineMeasure("Inter");

    expect(measure(context, "Hello")).toBe(measure(context, "Hello"));
    expect(calls.map(({ args, state }) => [args, state.font])).toEqual([[["Hello"], "100px Inter"]]);
  });

  it("should be one stretch as wide as what the game draws of it, without the spaces around it", () => {
    const layout = layOutText("  Hello ~n~World");
    const rect = getTextExtent(layout).lines[0]!;

    expect(placePieces(layout, 0, [{ text: "  Hello ", runs: OWN_RUNS }], rect, text => text.length)).toEqual([{ text: "Hello", runs: OWN_RUNS, skipped: 2, rect, width: 5 }]);
  });

  it("should have its colors start at the same letters without the spaces it starts with", () => {
    const layout = layOutText("  He~r~llo ~w~");
    const rect = getTextExtent(layout).lines[0]!;
    const [piece] = placePieces(layout, 0, splitAtButtons("  He~r~llo ~w~", null)[0], rect, text => text.length);

    expect(piece).toMatchObject({ text: "Hello", runs: [{ start: 0, color: null }, { start: 2, color: 0xB4191DFF }] });
  });

  it("should have a stretch on each side of a button, and nothing for one that says nothing", () => {
    const layout = layOutText("Press ~u~~d~ now");
    const rect = getTextExtent(layout).lines[0]!;
    const [first, second, third] = placePieces(layout, 0, splitAtButtons("Press ~u~~d~ now", null)[0], rect, text => text.length);
    const [up, down] = layout.prints.at(-1)!.buttons;

    expect(first).toMatchObject({ text: "Press ", rect: { x: rect.x, width: up!.rectangle.left - rect.x } });
    expect(second).toBeNull();
    expect(third).toMatchObject({ text: " now", rect: { x: down!.rectangle.right } });
  });

  it("should be what the game draws of it at an edge of the screen, as wide as the game makes that", () => {
    const place = (text: string, x: number): ReturnType<typeof placePieces> => {
      const layout = layOutText(text, { position: { x, y: 20 } });

      return placePieces(layout, 0, splitAtButtons(text, null)[0], getTextExtent(layout).lines[0]!, words => words.length);
    };

    // Both fonts of the tests have every letter as wide, so each is as wide as on a line that is there whole.
    const [whole] = place("~r~Edge words", 300);
    const unit = whole!.rect.width / whole!.width;
    const [right] = place("~r~Edge words", 590);
    const [left] = place("~r~Edge words", -50);

    expect(whole).toMatchObject({ text: "Edge words", skipped: 0 });
    expect("Edge words".startsWith(right!.text) && right!.text.length < 10).toBe(true);
    expect([right!.skipped, right!.rect.x]).toEqual([0, 590]);
    expect([whole, right, left].every(piece => piece!.runs.length === 1 && piece!.runs[0]!.color === 0xB4191DFF)).toBe(true);
    expect(right!.rect.width).toBeCloseTo(right!.text.length * unit, 3);
    expect("Edge words".endsWith(left!.text) && left!.text.length < 10).toBe(true);
    expect(left!.skipped).toBe(10 - left!.text.length);
    expect(left!.rect.x).toBeCloseTo(-50 + left!.skipped * unit, 3);
    expect(left!.rect.width).toBeCloseTo(left!.text.length * unit, 3);
  });

  it("should have nothing for a stretch beside a button that is past the edge, and the others where they are", () => {
    const layout = layOutText("Press ~u~ now", { position: { x: 540, y: 20 } });
    const [first, second] = placePieces(layout, 0, splitAtButtons("Press ~u~ now", null)[0], getTextExtent(layout).lines[0]!, words => words.length);

    expect(first!.text.length).toBeGreaterThan(0);
    expect("Press ".startsWith(first!.text)).toBe(true);
    expect(first!.rect.x).toBe(540);
    expect(second).toBeNull();
  });

  it("should be written the right way around where its letters are mirrored, which run the other way", () => {
    const layout = layOutText("Edge words", { position: { x: 40, y: 20 }, letterSize: { x: -1, y: 4 } });
    const rect = getTextExtent(layout).lines[0]!;

    expect(placePieces(layout, 0, splitAtButtons("Edge words", null)[0], rect, words => words.length)).toMatchObject([{ text: "Edg", rect }]);
  });

  it("should be one stretch where the game cut it somewhere else than its tokens say", () => {
    const layout = layOutText("Hello");
    const rect = getTextExtent(layout).lines[0]!;

    const parts = [{ text: "He", runs: OWN_RUNS }, { text: "llo", runs: [{ start: 0, color: 0xFF }] }];

    expect(placePieces(layout, 0, parts, rect, text => text.length)).toEqual([{ text: "Hello", runs: [{ start: 0, color: null }, { start: 2, color: 0xFF }], skipped: 0, rect, width: 5 }]);
  });
});
