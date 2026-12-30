import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { watchKeyboard, workKeyboard } from "../core/utils/keyboard.ts";
import { useKeptFocus } from "./kept-focus.hook.ts";



/**
 * @description
 * Take the button that has the focus off the page, and let the page notice
 *
 * @returns The id of what has the focus then, which is empty for the page itself
 */
async function lose(): Promise<string | undefined> {
  document.getElementById("undo")?.focus();
  document.getElementById("undo")?.remove();
  await new Promise(resolve => setTimeout(resolve));

  return document.activeElement?.id;
}

describe("the focus the editor keeps", () => {
  let unwatch: () => void = () => {};

  beforeEach(() => {
    unwatch = watchKeyboard();
    workKeyboard();
    document.body.innerHTML = "<header data-area='top-bar'><button id='undo'></button><button id='redo'></button></header>";
  });

  afterEach(() => {
    unwatch();
    document.body.replaceChildren();
  });

  it("should go to what is in the place of what had it", async () => {
    renderHook(() => useKeptFocus());

    expect(await lose()).toBe("redo");
  });

  it("should be all of a field that is clicked, which Safari puts the caret in as the button goes up", () => {
    renderHook(() => useKeptFocus());

    const field = document.body.appendChild(document.createElement("input"));

    field.value = "1280";
    field.addEventListener("focus", () => field.select());
    field.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    field.focus();

    expect(field.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true }))).toBe(false);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 4]);
  });

  it("should be scrolled to where the keyboard brought it to a field", () => {
    renderHook(() => useKeptFocus());

    const field = document.body.appendChild(document.createElement("input"));

    field.scrollIntoView = vi.fn();
    field.focus();

    expect(field.scrollIntoView).toHaveBeenCalledOnce();
  });

  it("should be left alone once the editor is gone", async () => {
    renderHook(() => useKeptFocus()).unmount();

    expect(await lose()).toBe("");
  });
});
