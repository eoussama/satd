import type { IRect } from "@satd/viewport";

import { createTextDraw, EFont } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { editNest } from "../../test/groups.ts";
import { addSprite, key } from "../../test/pointer.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { selectUnits, toTextDrawUnit } from "../group/unit.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { watchAltKey } from "../utils/alt-key.ts";
import { trackDistances } from "./distance.helper.ts";



const SCREEN: IRect = { x: 0, y: 0, width: 640, height: 448 };

/**
 * @description
 * Point at a place of the screen and read what is measured then
 *
 * @param x - How far it is from the left, in canvas units
 * @param y - How far it is from the top
 * @returns What it is measured to, or null when nothing is measured
 */
function pointAt(x: number, y: number): IRect | null {
  useCursorStore.getState().move({ x, y });

  return useToolStore.getState().distances?.to ?? null;
}

describe("the distances", () => {
  let stop: () => void;

  // A screen of 640 by 448 at a zoom of 1 from the corner of the stage: a canvas unit is a pixel of the stage.
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 } });
    useViewStore.getState().toggleOption(EViewOption.RULERS);
    addSprite("a", 100, 100);
    addSprite("b", 300, 100);
    useDocumentStore.getState().select(["a"]);
    useToolStore.getState().setMeasuring(true);
    stop = trackDistances();
  });

  afterEach(() => stop());

  it("should be from what is selected to what the pointer is over, and to the screen where that is nothing or is selected itself", () => {
    expect(pointAt(350, 150)).toEqual({ x: 300, y: 100, width: 100, height: 100 });
    expect(useToolStore.getState().distances).toMatchObject({ from: { x: 100, y: 100, width: 100, height: 100 }, isToScreen: false });
    expect(pointAt(250, 150)).toEqual(SCREEN);
    expect(useToolStore.getState().distances?.isToScreen).toBe(true);
    expect(pointAt(150, 150)).toEqual(SCREEN);
  });

  it("should be to what is locked, and look through what is hidden", () => {
    useDocumentStore.getState().setLocked(["b"], true);
    expect(pointAt(350, 150)).toEqual({ x: 300, y: 100, width: 100, height: 100 });

    useDocumentStore.getState().setHidden(["b"], true);
    expect(pointAt(350, 150)).toEqual(SCREEN);
  });

  it("should be from around all that is selected and shows, and from nothing where none of it does", () => {
    addSprite("c", 100, 300);
    useDocumentStore.getState().select(["a", "b", "c"]);
    pointAt(600, 400);
    expect(useToolStore.getState().distances?.from).toEqual({ x: 100, y: 100, width: 300, height: 300 });

    useDocumentStore.getState().setHidden(["b"], true);
    expect(useToolStore.getState().distances?.from).toEqual({ x: 100, y: 100, width: 100, height: 300 });

    useDocumentStore.getState().setHidden(["a", "b", "c"], true);
    expect(useToolStore.getState().distances).toBeNull();
  });

  it("should be to a group as one, to what is right in it once it was gone into, and to a TextDraw itself with Control held", () => {
    editNest("a", { Card: ["b", { Buttons: ["c", "d"] }] });
    selectUnits([toTextDrawUnit("a")]);

    expect(pointAt(225, 125)).toEqual({ x: 100, y: 100, width: 250, height: 50 });

    useToolStore.getState().setDeep(true);
    expect(pointAt(225, 125)).toEqual({ x: 200, y: 100, width: 50, height: 50 });

    useToolStore.getState().setDeep(false);
    selectUnits([toTextDrawUnit("b")]);
    expect(pointAt(225, 125)).toEqual({ x: 200, y: 100, width: 150, height: 50 });
  });

  it("should go by all the game draws of a text, and not by the room it has or where it is clicked", () => {
    const text = createTextDraw({ id: "text", name: "text", text: "M4", font: EFont.SUBTITLES, position: { x: 20, y: 300 }, textSize: { x: 400, y: 20 }, selectable: true });

    useDocumentStore.getState().change("Add TextDraw", document => ({ ...document, textdraws: [...document.textdraws, text] }), null, ["text"]);
    pointAt(600, 20);

    expect(useToolStore.getState().distances?.from).toEqual(getTextDrawBounds(text, readScreenLayout()));
    expect(useToolStore.getState().distances?.from.width).toBeLessThan(60);
  });

  it("should not be there with nothing selected, without Alt, with the hand or a tool, while something is dragged, on a ruler and off the stage", () => {
    const isThere = (): boolean => pointAt(351, 150) !== null && pointAt(350, 150) !== null;

    expect(isThere()).toBe(true);

    useToolStore.getState().setMeasuring(false);
    expect(isThere()).toBe(false);
    useToolStore.getState().setMeasuring(true);

    useViewStore.getState().toggleHand();
    expect(isThere()).toBe(false);
    useViewStore.getState().toggleHand();

    useToolStore.getState().take(EStageTool.ZOOM);
    expect(isThere()).toBe(false);
    useToolStore.getState().take(null);

    useToolStore.getState().show({ kind: "move", marquee: null, guides: null, readout: "" });
    expect(isThere()).toBe(false);
    useToolStore.getState().show(null);

    useViewStore.getState().toggleOption(EViewOption.RULERS);
    expect(pointAt(350, 5)).toBeNull();
    useViewStore.getState().toggleOption(EViewOption.RULERS);

    expect(isThere()).toBe(true);
    useCursorStore.getState().move(null);
    expect(useToolStore.getState().distances).toBeNull();

    useDocumentStore.getState().select([]);
    expect(isThere()).toBe(false);
  });

  it("should follow what is moved meanwhile, under a pointer at rest", () => {
    pointAt(350, 150);
    useDocumentStore.getState().change("Move", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "a" ? { ...textdraw, position: { x: 120, y: 100 } } : textdraw) }));

    expect(useToolStore.getState().distances?.from.x).toBe(120);
  });

  it("should keep the menus of the browser shut as Alt is let go of once they showed under a pointer at rest, and only then", () => {
    const unwatch = watchAltKey();

    pointAt(350, 150);
    expect(key("keyup", "Alt").defaultPrevented).toBe(true);

    useDocumentStore.getState().select([]);
    expect(key("keyup", "Alt").defaultPrevented).toBe(false);
    unwatch();
  });

  it("should be told of once while the pointer moves within one thing", () => {
    pointAt(310, 110);

    const listener = vi.fn();
    const unsubscribe = useToolStore.subscribe(listener);

    pointAt(350, 150);
    pointAt(390, 190);
    expect(listener).not.toHaveBeenCalled();

    pointAt(250, 150);
    pointAt(270, 160);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});
