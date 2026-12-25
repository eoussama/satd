import type { ITestStage } from "../../test/pointer.ts";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { addSprite, mountStage } from "../../test/pointer.ts";
import { noteCanvasMenu, openCanvasMenu } from "./menu.helper.ts";



let stage: ITestStage;

/**
 * @description
 * Ask for the menu of the canvas at a place
 *
 * @param x - Where, across the stage
 * @param y - Where, down the stage
 * @param init - What asks for it, the right button of the mouse unless given
 */
function open(x: number, y: number, init: PointerEventInit = { button: 2, pointerType: "mouse" }): void {
  const event = new PointerEvent("contextmenu", init);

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

  it("should be about everything that is selected when one of it is under the pointer", () => {
    useDocumentStore.getState().select(["a", "b"]);
    open(350, 150);

    expect(useDocumentStore.getState().selection).toEqual(["a", "b"]);
  });

  it("should be about the TextDraw on top, and not about a selected one it lies on", () => {
    stage.click(180, 180);
    open(130, 130);

    expect(useDocumentStore.getState().selection).toEqual(["over"]);

    useDocumentStore.getState().select(["a", "b"]);
    open(130, 130);

    expect(useDocumentStore.getState().selection).toEqual(["over"]);
  });

  it("should be about the one a click reached under another", () => {
    stage.click(130, 130);
    stage.click(130, 130);
    open(130, 130);

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
  });

  it("should be about the place where there is no TextDraw", () => {
    useDocumentStore.getState().select(["a"]);
    open(600, 30);

    expect(useDocumentStore.getState().selection).toEqual([]);
  });

  it("should stay about what it was opened on until it is opened again, and forget where that was once it is closed", () => {
    open(350, 150);
    noteCanvasMenu(true);
    useDocumentStore.getState().select([]);

    expect(useToolStore.getState().menuOnNothing).toBe(false);

    noteCanvasMenu(false);

    expect(useToolStore.getState().menuOnNothing).toBe(false);
    expect(useToolStore.getState().menu).toBeNull();

    noteCanvasMenu(true);

    expect(useToolStore.getState().menuOnNothing).toBe(true);
  });

  it("should be about what is selected when it is asked for from the keyboard", () => {
    useDocumentStore.getState().select(["a"]);
    open(350, 150, { button: -1, pointerType: "mouse" });
    open(350, 150, { button: 0, pointerType: "" });

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
    expect(useToolStore.getState().menu).toBeNull();
  });

  it("should be about what a finger is held on, or what is clicked with Control held", () => {
    open(350, 150, { button: 0, pointerType: "touch" });

    expect(useDocumentStore.getState().selection).toEqual(["b"]);

    open(105, 105, { button: 0, ctrlKey: true, pointerType: "mouse" });

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
  });
});
