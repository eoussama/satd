import type { ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { EHandle } from "@satd/snap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { createResizeDrag } from "./resize-drag.helper.ts";



const NONE = { shift: false, alt: false, mod: false };

/**
 * @description
 * Read the first TextDraw of the store's document
 *
 * @returns The TextDraw
 */
function first(): ITextDraw | undefined {
  return useDocumentStore.getState().history.present.state.textdraws[0];
}

describe("a drag that resizes", () => {
  // On a screen of 640 by 448 a canvas unit is a world unit, and at a zoom of 1 things catch from 6 of them.
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });
    addSprite("a", 100, 100);
    addSprite("b", 300, 210);
    useDocumentStore.getState().select(["a"]);
  });

  it("should not begin where nothing has handles", () => {
    useDocumentStore.getState().select(["a", "b"]);

    expect(createResizeDrag({ x: 200, y: 200 }, EHandle.BOTTOM_RIGHT)).toBeNull();
    expect(useDocumentStore.getState().history.gesture).toBeNull();
  });

  it("should catch on what is near, and not with Control or Command held", () => {
    const drag = createResizeDrag({ x: 200, y: 150 }, EHandle.RIGHT);

    drag?.move({ x: 297, y: 150 }, NONE);

    expect(first()?.textSize).toEqual({ x: 200, y: 100 });
    expect(useToolStore.getState().drag?.guides?.lines.map(line => line.position)).toEqual([300]);

    drag?.move({ x: 297, y: 150 }, { ...NONE, mod: true });

    expect(first()?.textSize).toEqual({ x: 197, y: 100 });
    expect(useToolStore.getState().drag?.guides).toBeNull();
  });

  it("should catch by the edge that is dragged while the middle stays where it is", () => {
    const drag = createResizeDrag({ x: 200, y: 150 }, EHandle.RIGHT);

    drag?.move({ x: 297, y: 150 }, { ...NONE, alt: true });

    expect(first()).toMatchObject({ position: { x: 0, y: 100 }, textSize: { x: 300, y: 100 } });
  });

  it("should be one step once it ends, and none when it is given up or comes back", () => {
    const { history } = useDocumentStore.getState();
    const given = createResizeDrag({ x: 200, y: 200 }, EHandle.BOTTOM_RIGHT);

    given?.move({ x: 230, y: 250 }, NONE);
    given?.cancel();

    expect(useDocumentStore.getState().history).toBe(history);

    const back = createResizeDrag({ x: 200, y: 200 }, EHandle.BOTTOM_RIGHT);

    back?.move({ x: 230, y: 250 }, NONE);
    back?.move({ x: 200, y: 200 }, NONE);
    back?.end();

    expect(useDocumentStore.getState().history.past).toHaveLength(history.past.length);

    const kept = createResizeDrag({ x: 200, y: 200 }, EHandle.BOTTOM_RIGHT);

    kept?.move({ x: 230, y: 250 }, NONE);
    kept?.end();

    expect(first()?.textSize).toEqual({ x: 130, y: 150 });
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Resize");
    expect(useDocumentStore.getState().history.past).toHaveLength(history.past.length + 1);
  });
});
