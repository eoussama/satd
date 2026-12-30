import { afterEach, describe, expect, it, vi } from "vitest";

import { useLayersStore } from "../../state/layers.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { findCanvas, leaveField, returnsFocus, selectFocused } from "./focus.ts";



describe("the focus of a menu that closes", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should go back to what had it", () => {
    expect(returnsFocus()).toBe(true);

    document.body.appendChild(document.createElement("button")).focus();

    expect(returnsFocus()).toBe(true);
  });

  it("should stay with a field that has it, or that is about to", () => {
    usePropertiesStore.getState().ask(EAsk.TEXT);

    expect(returnsFocus()).toBe(false);

    usePropertiesStore.getState().answer();
    document.body.appendChild(document.createElement("textarea")).focus();

    expect(returnsFocus()).toBe(false);

    document.body.replaceChildren();
    useLayersStore.getState().rename("a");

    expect(returnsFocus()).toBe(false);
  });
});

describe("the focus of a field that is left with Escape", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should go to the canvas, whatever had it before", () => {
    document.body.innerHTML = "<div data-slot='canvas' tabindex='0'></div><button></button><input value='12'>";

    const field = document.querySelector("input")!;

    document.querySelector("button")?.focus();
    field.focus();
    leaveField(field);

    expect(findCanvas()).not.toBeNull();
    expect(document.activeElement).toBe(findCanvas());
  });

  it("should stay with a field of a dialog, with what it holds selected", () => {
    document.body.innerHTML = "<div data-slot='canvas' tabindex='0'></div><div role='dialog'><input value='12'></div>";

    const field = document.querySelector("input")!;

    field.focus();
    field.setSelectionRange(2, 2);
    leaveField(field);

    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 2]);
  });

  it("should go nowhere on a page without a canvas", () => {
    document.body.innerHTML = "<input>";

    const field = document.querySelector("input")!;

    field.focus();
    leaveField(field);

    expect(document.activeElement).toBe(document.body);
  });
});

describe("the focus a field takes", () => {
  /**
   * @description
   * Give a field the focus, and have the button of the mouse come up on it and on it again
   *
   * @param isPressed - Whether a press on it gave it the focus
   * @returns The field, and for each time whether the browser is left to put the caret where the pointer is
   */
  function take(isPressed: boolean): { field: HTMLInputElement; left: Array<boolean> } {
    document.body.innerHTML = "<input value='41%'>";

    const field = document.querySelector("input")!;

    vi.spyOn(field, "matches").mockReturnValue(isPressed);
    selectFocused({ target: field });

    return { field, left: [1, 2].map(() => field.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true }))) };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("should select all of what it holds, and stay so as the button that gave it comes up", () => {
    const { field, left } = take(true);

    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 3]);
    expect(left).toEqual([false, true]);
  });

  it("should leave the caret to the first click after it came by itself or with a key", () => {
    expect(take(false).left).toEqual([true, true]);
  });
});
