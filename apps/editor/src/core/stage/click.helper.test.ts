import { createTextDraw, EFont } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { trackClicks } from "./click.helper.ts";



describe("the clicks on the canvas", () => {
  let container: HTMLElement;
  let stop: () => void;

  /**
   * @description
   * Do something with a pointer over the stage, whose corner is at 100, 50 in the window
   *
   * @param type - What it does
   * @param x - Where it is on the stage, across
   * @param y - Where it is on the stage, down
   * @param init - What else the event says: which pointer, of what kind, with which button
   */
  function pointer(type: "pointerdown" | "pointerup", x: number, y: number, init: PointerEventInit = {}): void {
    container.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: "mouse", button: 0, clientX: 100 + x, clientY: 50 + y, ...init }));
  }

  /**
   * @description
   * Read what is selected
   *
   * @returns The ids of the selected TextDraws
   */
  function selection(): Array<string> {
    return [...useDocumentStore.getState().selection];
  }

  beforeEach(() => {
    container = document.body.appendChild(document.createElement("main"));
    container.getBoundingClientRect = () => new DOMRect(100, 50, 800, 600);
    container.hasPointerCapture = vi.fn(() => false);
    stop = trackClicks(container);

    for (const id of ["a", "b"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, font: EFont.SPRITE })));
    }

    useDocumentStore.getState().select(["a"]);
  });

  afterEach(() => {
    stop();
    container.remove();
  });

  it("should select nothing where there is no TextDraw", () => {
    pointer("pointerdown", 300, 300);

    expect(selection()).toEqual(["a"]);

    pointer("pointerup", 300, 300);

    expect(selection()).toEqual([]);
  });

  it("should select the TextDraw under the pointer, alone", () => {
    useDocumentStore.getState().select(["a"]);
    useHoverStore.getState().hover("b");
    pointer("pointerdown", 300, 300);
    pointer("pointerup", 302, 301);

    expect(selection()).toEqual(["b"]);
  });

  it("should leave the selection to a press that goes further than a click", () => {
    pointer("pointerdown", 300, 300);
    pointer("pointerup", 305, 300);

    expect(selection()).toEqual(["a"]);
  });

  it("should leave the selection to a press the navigation pans with", () => {
    container.hasPointerCapture = vi.fn(() => true);
    pointer("pointerdown", 300, 300);
    pointer("pointerup", 300, 300);

    expect(selection()).toEqual(["a"]);
  });

  it("should take the main button of a mouse alone", () => {
    pointer("pointerdown", 300, 300, { button: 2 });
    pointer("pointerup", 300, 300, { button: 2 });
    pointer("pointerdown", 300, 300, { pointerType: "touch" });
    pointer("pointerup", 300, 300, { pointerType: "touch" });

    expect(selection()).toEqual(["a"]);
  });

  it("should not take a press on a ruler, or one that began somewhere else", () => {
    pointer("pointerdown", 300, 10);
    pointer("pointerup", 300, 10);
    pointer("pointerdown", 10, 300);
    pointer("pointerup", 10, 300);
    pointer("pointerup", 300, 300);
    pointer("pointerdown", 300, 300);
    pointer("pointerup", 300, 300, { pointerId: 2 });

    expect(selection()).toEqual(["a"]);
  });

  it("should stop when it is told to", () => {
    stop();
    pointer("pointerdown", 300, 300);
    pointer("pointerup", 300, 300);

    expect(selection()).toEqual(["a"]);
  });
});
