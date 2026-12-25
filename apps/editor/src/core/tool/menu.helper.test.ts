import type { ITestStage } from "../../test/pointer.ts";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { addSprite, mountStage } from "../../test/pointer.ts";
import { openCanvasMenu } from "./menu.helper.ts";



let stage: ITestStage;

/**
 * @description
 * Ask for the menu of the canvas at a place
 *
 * @param x - Where, across the stage
 * @param y - Where, down the stage
 * @param pointerId - Which pointer asks for it, the mouse unless given
 */
function open(x: number, y: number, pointerId: number = 1): void {
  const event = new PointerEvent("contextmenu", { pointerId });

  Object.defineProperties(event, { clientX: { value: x }, clientY: { value: y } });
  openCanvasMenu(stage.container, event);
}

describe("the menu of the canvas", () => {
  beforeEach(() => {
    stage = mountStage();
    addSprite("a", 100, 100);
    addSprite("b", 300, 100);
    addSprite("over", 110, 110, 50, 50);
    useDocumentStore.getState().select([]);
  });

  afterEach(() => {
    stage.dispose();
  });

  it("should be about the TextDraw under it, and remember where it was opened", () => {
    open(350, 150);

    expect(useDocumentStore.getState().selection).toEqual(["b"]);
    expect(useToolStore.getState().menu).toEqual({ x: 350, y: 150 });
  });

  it("should be about everything that is selected when one of it is under the pointer, also under another", () => {
    useDocumentStore.getState().select(["a", "b"]);
    open(350, 150);

    expect(useDocumentStore.getState().selection).toEqual(["a", "b"]);

    open(130, 130);

    expect(useDocumentStore.getState().selection).toEqual(["a", "b"]);
  });

  it("should be about the place where there is no TextDraw", () => {
    useDocumentStore.getState().select(["a"]);
    open(600, 30);

    expect(useDocumentStore.getState().selection).toEqual([]);
  });

  it("should be about what is selected when it is asked for from the keyboard", () => {
    useDocumentStore.getState().select(["a"]);
    open(0, 0, -1);

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
    expect(useToolStore.getState().menu).toBeNull();
  });
});
