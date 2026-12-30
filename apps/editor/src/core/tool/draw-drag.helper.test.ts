import type { ITextDraw } from "@satd/model";
import type { IRect } from "@satd/viewport";

import { undoLabel } from "@satd/history";
import { EScope, validateDocument } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { editNest, toNest } from "../../test/groups.ts";
import { addSprite } from "../../test/pointer.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getFrameRect, getResizeFrame } from "../resize/frame.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { createDrawDrag, placeTextDraw } from "./draw-drag.helper.ts";



const NONE = { shift: false, alt: false, mod: false };

/**
 * @description
 * Read the TextDraw that was drawn: the last one of the document
 *
 * @returns The TextDraw
 */
function last(): ITextDraw {
  return useDocumentStore.getState().history.present.state.textdraws.at(-1)!;
}

/**
 * @description
 * Tell the rectangle what was drawn is seen in
 *
 * @returns The rectangle, in world units
 */
function seen(): IRect {
  return getFrameRect(getResizeFrame(last(), readScreenLayout())!);
}

describe("a drag that draws", () => {
  // On a screen of 640 by 448 a canvas unit is a world unit, and at a zoom of 1 things catch from 6 of them.
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });
  });

  it("should draw each kind from where it began to where the pointer is, whichever way that is", () => {
    for (const kind of [ETextDrawKind.SPRITE, ETextDrawKind.PREVIEW, ETextDrawKind.BOX]) {
      for (const [start, end] of [[{ x: 50, y: 60 }, { x: 150, y: 130 }], [{ x: 150, y: 130 }, { x: 50, y: 60 }], [{ x: 50, y: 130 }, { x: 150, y: 60 }]] as const) {
        const drag = createDrawDrag(start, kind);

        drag.move(end, { ...NONE, mod: true });

        expect(getTextDrawKind(last())).toBe(kind);
        expect(seen()).toMatchObject({ x: 50, y: 60, width: 100 });
        expect(Math.abs(seen().height - 70)).toBeLessThan(0.1);

        drag.cancel();
      }
    }
  });

  it("should be one step named after the kind, with what was drawn selected and nothing the game would refuse", () => {
    const drag = createDrawDrag({ x: 50, y: 60 }, ETextDrawKind.BOX);

    drag.move({ x: 90, y: 90 }, NONE);
    drag.move({ x: 150, y: 130 }, NONE);

    expect(useDocumentStore.getState().selection).toEqual([last().id]);
    expect(useToolStore.getState().drag?.readout).toBe("100 × 70.01");

    drag.end();

    const { history } = useDocumentStore.getState();

    expect(history.past).toHaveLength(1);
    expect(undoLabel(history)).toBe("Add box");
    expect(validateDocument(history.present.state)).toEqual([]);
    expect(useToolStore.getState().drag).toBeNull();
  });

  it("should leave everything as it was once it is given up", () => {
    addSprite("a", 300, 300);
    useDocumentStore.getState().select(["a"]);

    const { history } = useDocumentStore.getState();
    const drag = createDrawDrag({ x: 50, y: 60 }, ETextDrawKind.SPRITE);

    drag.move({ x: 150, y: 130 }, NONE);
    drag.cancel();

    expect(useDocumentStore.getState().history.present).toBe(history.present);
    expect(useDocumentStore.getState().selection).toEqual(["a"]);
    expect(useToolStore.getState().drag).toBeNull();
  });

  it("should draw what is square on the target screen with Shift held, and from the middle with Alt", () => {
    useViewStore.setState({ screen: { width: 1920, height: 1080 } });

    const drag = createDrawDrag({ x: 600, y: 300 }, ETextDrawKind.SPRITE);

    drag.move({ x: 700, y: 510 }, { ...NONE, shift: true, mod: true });

    expect(last().textSize.x).toBe(70);
    expect(seen().width).toBeCloseTo(210, 1);
    expect(seen().height).toBeCloseTo(210, 1);

    drag.move({ x: 540, y: 420 }, { ...NONE, alt: true, mod: true });

    expect(last()).toMatchObject({ position: { x: 180, y: 75 }, textSize: { x: 40 } });

    drag.move({ x: 540, y: 420 }, { alt: true, shift: true, mod: true });

    expect(seen().width).toBeCloseTo(240, 1);
    expect(seen().height).toBeCloseTo(240, 1);
    expect(seen().x + seen().width / 2).toBeCloseTo(600, 1);
  });

  it("should keep what is square so where it catches on something, with a place that reads well across from that", () => {
    addSprite("a", 100, 100);
    useViewStore.setState({ screen: { width: 1920, height: 1080 } });

    const drag = createDrawDrag({ x: 1200.4, y: 243 }, ETextDrawKind.SPRITE);

    // The top is on that of the sprite, and the bottom on the middle of the screen.
    drag.move({ x: 1500.4, y: 300 }, { ...NONE, shift: true });

    expect(last().position.x).toBe(400);
    expect(seen().y).toBeCloseTo(1080 * 100 / 448, 1);
    expect(seen().y + seen().height).toBeCloseTo(540, 1);
    expect(seen().width).toBeCloseTo(seen().height, 1);
  });

  it("should begin and end on what is near, show what it caught on, and catch on nothing with Control or Command held", () => {
    addSprite("a", 100, 100);

    const drag = createDrawDrag({ x: 203, y: 97 }, ETextDrawKind.BOX);

    drag.move({ x: 316, y: 197 }, NONE);

    // The right side and the top of the sprite, the middle of the screen, and the bottom of the sprite.
    expect(seen().x).toBeCloseTo(200, 1);
    expect(seen().y).toBeCloseTo(100, 1);
    expect(seen().x + seen().width).toBeCloseTo(320, 1);
    expect(seen().y + seen().height).toBeCloseTo(200, 1);
    expect(useToolStore.getState().drag?.guides?.lines.map(({ axis, position }) => `${axis} ${position}`).sort()).toEqual(["x 200", "x 320", "y 100", "y 200"]);

    drag.move({ x: 316, y: 197 }, { ...NONE, mod: true });

    expect(seen()).toMatchObject({ x: 203, y: 97, width: 113 });
    expect(useToolStore.getState().drag?.guides).toBeNull();
  });

  it("should lie on the lines of the grid while it shows, as it is seen", () => {
    useViewStore.getState().toggleOption(EViewOption.GRID);
    createDrawDrag({ x: 48, y: 63 }, ETextDrawKind.BOX).move({ x: 152, y: 128 }, NONE);

    expect(seen().x).toBeCloseTo(50, 1);
    expect(seen().y).toBeCloseTo(60, 1);
    expect(seen().width).toBeCloseTo(100, 1);
    expect(seen().height).toBeCloseTo(70, 1);
  });

  it("should give a text the width its lines wrap at, whatever is dragged down, and catch on nothing there", () => {
    addSprite("a", 300, 200);

    const drag = createDrawDrag({ x: 50, y: 60 }, ETextDrawKind.TEXT);

    drag.move({ x: 252, y: 202 }, NONE);

    expect(last()).toMatchObject({ position: { x: 50 }, textSize: { x: 250, y: 1280 } });
    expect(useToolStore.getState().drag).toMatchObject({ guides: null, readout: "200 wide" });

    drag.move({ x: 252, y: 202 }, { ...NONE, shift: true });

    expect(last().textSize.x).toBe(250);
  });

  it("should have a text that is dragged up begin where the pointer goes to, on either side", () => {
    for (const [from, to] of [[50, 150], [150, 50]] as const) {
      const drag = createDrawDrag({ x: from, y: 160 }, ETextDrawKind.TEXT);

      drag.move({ x: to, y: 60 }, { ...NONE, mod: true });

      expect(seen()).toMatchObject({ x: 50, width: 100 });
      expect(Math.abs(seen().y - 60)).toBeLessThanOrEqual(0.5);

      drag.cancel();
    }
  });

  it("should give a text no limit while it is drawn too narrow for a letter", () => {
    const drag = createDrawDrag({ x: 50, y: 60 }, ETextDrawKind.TEXT);

    drag.move({ x: 52, y: 160 }, NONE);

    expect(last().textSize.x).toBe(1280);
    expect(useToolStore.getState().drag?.readout).toBe("");
  });

  it("should show one of the usual size for as long as the pointer is where it began", () => {
    const drag = createDrawDrag({ x: 50, y: 60 }, ETextDrawKind.SPRITE);

    drag.move({ x: 100, y: 100 }, NONE);
    drag.move({ x: 51, y: 61 }, NONE);

    expect(last()).toMatchObject({ position: { x: 50, y: 60 }, textSize: { x: 64, y: 64 } });
  });

  it("should draw into the group that was gone into, over what is in there, for all of the drag", () => {
    editNest("a", { Card: ["b", "c"] }, "d");
    useDocumentStore.getState().select(["b"]);

    const drag = createDrawDrag({ x: 300, y: 300 }, ETextDrawKind.BOX);

    drag.move({ x: 350, y: 350 }, NONE);
    drag.move({ x: 380, y: 380 }, NONE);
    drag.end();

    expect(toNest()).toEqual(["a", { Card: ["b", "c", "TextDraw1"] }, "d"]);
    expect(useDocumentStore.getState().selection).toEqual(["TextDraw1"]);

    useDocumentStore.getState().undo();

    expect(toNest()).toEqual(["a", { Card: ["b", "c"] }, "d"]);
  });

  it("should show what is drawn, though one that had its name was hidden", () => {
    useDocumentStore.getState().setHidden(["TextDraw1", "TextDraw2"], true);

    const drag = createDrawDrag({ x: 50, y: 60 }, ETextDrawKind.BOX);

    drag.move({ x: 100, y: 100 }, NONE);
    drag.end();
    expect(last().id).toBe("TextDraw1");

    placeTextDraw({ x: 50, y: 60 }, ETextDrawKind.BOX, true);
    expect(last().id).toBe("TextDraw2");
    expect([...useDocumentStore.getState().hidden]).toEqual([]);
  });

  it("should make it for whom the settings have new TextDraws made for", () => {
    useSettingsStore.getState().setEditor({ scope: EScope.PLAYER });
    createDrawDrag({ x: 50, y: 60 }, ETextDrawKind.BOX).move({ x: 100, y: 100 }, NONE);

    expect(last().scope).toBe(EScope.PLAYER);
  });
});

describe("a click that draws", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });
  });

  it("should put one of the usual size there by its corner, as one step, and select it", () => {
    placeTextDraw({ x: 50.4, y: 60.4 }, ETextDrawKind.SPRITE, false);

    expect(last()).toMatchObject({ position: { x: 50, y: 60 }, textSize: { x: 64, y: 64 } });
    expect(useDocumentStore.getState().selection).toEqual([last().id]);
    expect(useDocumentStore.getState().history.past).toHaveLength(1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Add sprite");
  });

  it("should put it into the group that was gone into, and into none where one is selected as one", () => {
    editNest({ Card: ["a", "b"] }, "c");
    useDocumentStore.getState().select(["a"]);
    placeTextDraw({ x: 50, y: 60 }, ETextDrawKind.SPRITE, false);

    expect(toNest()).toEqual([{ Card: ["a", "b", "TextDraw1"] }, "c"]);

    useDocumentStore.getState().select([], ["Card"]);
    placeTextDraw({ x: 90, y: 60 }, ETextDrawKind.SPRITE, false);

    expect(toNest()).toEqual([{ Card: ["a", "b", "TextDraw1"] }, "c", "TextDraw2"]);
  });

  it("should catch on what is near, unless it is told not to", () => {
    addSprite("a", 100, 100);
    placeTextDraw({ x: 203, y: 97 }, ETextDrawKind.BOX, false);

    expect(seen().x).toBeCloseTo(200, 1);
    expect(seen().y).toBeCloseTo(100, 1);

    placeTextDraw({ x: 203, y: 97 }, ETextDrawKind.BOX, true);

    expect(seen()).toMatchObject({ x: 203, y: 97 });
  });
});
