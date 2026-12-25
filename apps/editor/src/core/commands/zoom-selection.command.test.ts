import { createTextDraw } from "@satd/model";
import { worldToScreenRect } from "@satd/viewport";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { FIT_PADDING, RULER_SIZE } from "../consts/view.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { zoomSelectionCommand } from "./zoom-selection.command.ts";



/**
 * @description
 * Add a sprite to the store's document, whose rectangle is exactly its position and its size
 *
 * @param id - The id of the sprite
 * @param x - Its left, in canvas units
 * @param y - Its top, in canvas units
 * @param size - Its width and its height, in canvas units
 */
function add(id: string, x: number, y: number, size: number): void {
  const sprite = createTextDraw({ id, name: id.toUpperCase(), font: 4, position: { x, y }, textSize: { x: size, y: size } });

  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, sprite));
}

describe("the zoom to selection command", () => {
  it("should not be available when nothing is selected", () => {
    add("a", 0, 0, 64);

    expect(zoomSelectionCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a"]);

    expect(zoomSelectionCommand.isAvailable()).toBe(true);
  });

  it("should fit the selected TextDraw in the view, at the size the target screen gives it", () => {
    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 2000, height: 620 });
    add("a", 320, 224, 64);
    useDocumentStore.getState().select(["a"]);

    zoomSelectionCommand.run();

    // 64 units square are 192 by 154.29 pixels at 1920 by 1080, from (960, 540). The layout works that out the way the game does,
    // in floats of 32 bits, which stays within a thousandth of a pixel of the plain formula.
    const shown = worldToScreenRect(useViewStore.getState().camera, { x: 960, y: 540, width: 192, height: 64 * 1080 / 448 });

    expect(shown.y).toBeCloseTo(RULER_SIZE + FIT_PADDING, 2);
    expect(shown.height).toBeCloseTo(620 - RULER_SIZE - FIT_PADDING * 2, 2);
    expect(shown.x + shown.width / 2).toBeCloseTo((2000 + RULER_SIZE) / 2, 2);
  });

  it("should fit every selected TextDraw, and count none of the others", () => {
    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 5000 });
    add("a", 0, 0, 64);
    add("b", 576, 384, 64);
    add("c", 2000, 2000, 64);
    useDocumentStore.getState().select(["a", "b"]);

    zoomSelectionCommand.run();

    const shown = worldToScreenRect(useViewStore.getState().camera, { x: 0, y: 0, width: 1920, height: 1080 });

    expect(shown.x).toBeCloseTo(RULER_SIZE + FIT_PADDING, 6);
    expect(shown.width).toBeCloseTo(1000 - RULER_SIZE - FIT_PADDING * 2, 6);
  });

  it("should leave the camera alone before the stage is measured", () => {
    add("a", 320, 224, 64);
    useDocumentStore.getState().select(["a"]);

    zoomSelectionCommand.run();

    expect(useViewStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
  });
});
