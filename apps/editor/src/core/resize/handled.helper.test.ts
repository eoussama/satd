import { createDocument, createTextDraw, EAlignment, EFont } from "@satd/model";
import { EHandle } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { getHandled, listHandled } from "./handled.helper.ts";



const SCREEN = { width: 640, height: 448 };
const NONE: ReadonlySet<string> = new Set();

const TEXTDRAWS = [
  createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, position: { x: 10, y: 20 }, textSize: { x: 100, y: 50 } }),
  createTextDraw({ id: "b", name: "B", font: EFont.SPRITE, position: { x: 200, y: 100 }, textSize: { x: 40, y: 40 } }),
  createTextDraw({ id: "right", name: "Right", text: "Text", alignment: EAlignment.RIGHT, position: { x: 300, y: 300 }, shadow: 0 }),
  createTextDraw({ id: "empty", name: "Empty", text: "" }),
];

const DOCUMENT = createDocument({ name: "Test", textdraws: TEXTDRAWS });

describe("what the handles are on", () => {
  it("should be what is selected, in the order of the document, without what is hidden or locked", () => {
    const state = { selection: ["b", "right", "a", "empty"], hidden: new Set(["empty"]), locked: new Set(["right"]) };

    expect(listHandled(TEXTDRAWS, state).map(textdraw => textdraw.id)).toEqual(["a", "b"]);
    expect(listHandled(TEXTDRAWS, { ...state, selection: [] })).toEqual([]);
  });

  it("should have the handles of the one TextDraw that change something of it", () => {
    const handled = getHandled(DOCUMENT, { selectedGroups: [], selection: ["right"], hidden: NONE, locked: NONE }, layOut(TEXTDRAWS, { screen: SCREEN }));

    expect(handled?.handles).not.toContain(EHandle.LEFT);
    expect(handled?.handles).toContain(EHandle.TOP_LEFT);
  });

  it("should have every handle on the rectangle around several", () => {
    const handled = getHandled(DOCUMENT, { selectedGroups: [], selection: ["a", "b"], hidden: NONE, locked: NONE }, layOut(TEXTDRAWS, { screen: SCREEN }));

    expect(handled?.rect).toEqual({ x: 10, y: 20, width: 230, height: 120 });
    expect(handled?.handles).toHaveLength(8);
  });

  it("should be nothing for a TextDraw the game draws nothing of, and where nothing is selected", () => {
    const layout = layOut(TEXTDRAWS, { screen: SCREEN });

    expect(getHandled(DOCUMENT, { selectedGroups: [], selection: ["empty"], hidden: NONE, locked: NONE }, layout)).toBeNull();
    expect(getHandled(DOCUMENT, { selectedGroups: [], selection: [], hidden: NONE, locked: NONE }, layout)).toBeNull();
  });
});
