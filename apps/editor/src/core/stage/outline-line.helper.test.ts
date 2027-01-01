import type { ITextLayout } from "@satd/layout";
import type { TTextDrawInit } from "@satd/model";

import { ELayoutKind } from "@satd/layout";
import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { createRecordingContext } from "../../test/context.ts";
import { layOut } from "../../test/layout.ts";
import { getTextExtent } from "../textdraw/extent.helper.ts";
import { createLineMeasure, placePieces, splitAtButtons } from "./outline-line.helper.ts";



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
    expect(splitAtButtons("~r~Press ~u~ or ~w~", true)).toEqual([[{ text: "Press ", own: 0 }, { text: " or ", own: 0 }], false]);
    expect(splitAtButtons("A~z~B~r~C", true)).toEqual([[{ text: "ABC", own: 2 }], false]);
    expect(splitAtButtons("", true)).toEqual([[{ text: "", own: 0 }], true]);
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

    expect(placePieces(layout, 0, [{ text: "  Hello ", own: 8 }], rect, text => text.length)).toEqual([{ text: "Hello", own: 5, skipped: 2, rect, width: 5 }]);
  });

  it("should have a stretch on each side of a button, and nothing for one that says nothing", () => {
    const layout = layOutText("Press ~u~~d~ now");
    const rect = getTextExtent(layout).lines[0]!;
    const [first, second, third] = placePieces(layout, 0, splitAtButtons("Press ~u~~d~ now", true)[0], rect, text => text.length);
    const [up, down] = layout.prints.at(-1)!.buttons;

    expect(first).toMatchObject({ text: "Press ", rect: { x: rect.x, width: up!.rectangle.left - rect.x } });
    expect(second).toBeNull();
    expect(third).toMatchObject({ text: " now", rect: { x: down!.rectangle.right } });
  });

  it("should be one stretch where the game cut it somewhere else than its tokens say", () => {
    const layout = layOutText("Hello");
    const rect = getTextExtent(layout).lines[0]!;

    expect(placePieces(layout, 0, [{ text: "He", own: 2 }, { text: "llo", own: 0 }], rect, text => text.length)).toEqual([{ text: "Hello", own: 2, skipped: 0, rect, width: 5 }]);
  });
});
