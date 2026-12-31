import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { noteAltUsed, watchAltKey } from "./alt-key.ts";



/**
 * @description
 * Let go of a key over the page
 *
 * @param key - The key, Alt unless given
 * @returns Whether the browser was kept from doing anything with it
 */
function letGo(key: string = "Alt"): boolean {
  const event = new KeyboardEvent("keyup", { key, bubbles: true, cancelable: true });

  document.body.dispatchEvent(event);

  return event.defaultPrevented;
}

/**
 * @description
 * Do something with the pointer over the page
 *
 * @param type - What it does, as a browser names it
 * @param altKey - Whether Alt is held, which it is unless given
 */
function point(type: string, altKey: boolean = true): void {
  document.body.dispatchEvent(new PointerEvent(type, { altKey, bubbles: true }));
}

describe("letting go of the Alt key", () => {
  let unwatch: () => void;

  beforeEach(() => {
    unwatch = watchAltKey();
  });

  afterEach(() => {
    unwatch();
  });

  it("should be left to the browser, which opens its menus, when Alt was held for nothing the pointer did", () => {
    expect(letGo()).toBe(false);

    point("pointerdown", false);
    point("pointerup", false);
    point("pointermove");

    expect(letGo()).toBe(false);
  });

  it("should be kept from it once Alt had a use with the pointer at rest, that time and not the next", () => {
    noteAltUsed();

    expect(letGo()).toBe(true);
    expect(letGo()).toBe(false);
  });

  it("should be kept from it after a drag that Alt was held in, wherever in it the key went down", () => {
    point("pointerdown");
    point("pointerup");

    expect(letGo()).toBe(true);

    point("pointerdown", false);
    point("pointermove");
    point("pointerup");

    expect(letGo()).toBe(true);

    point("pointerdown", false);
    point("pointerup");

    expect(letGo()).toBe(true);
    expect(letGo()).toBe(false);
  });

  it("should be kept from it after a move over the canvas, where the cursor told what Alt does to a drag", () => {
    const canvas = document.body.appendChild(document.createElement("div"));

    canvas.dataset.slot = "canvas";
    canvas.dispatchEvent(new PointerEvent("pointermove", { altKey: false, bubbles: true }));

    expect(letGo()).toBe(false);

    canvas.dispatchEvent(new PointerEvent("pointermove", { altKey: true, bubbles: true }));

    expect(letGo()).toBe(true);
    expect(letGo()).toBe(false);

    canvas.remove();
  });

  it("should be kept from it while a drag goes on", () => {
    point("pointerdown", false);

    expect(letGo()).toBe(true);
    expect(letGo("Shift")).toBe(false);

    point("pointercancel", false);

    expect(letGo()).toBe(false);
  });

  it("should be kept from it after a turn of the wheel, unless the window was left meanwhile", () => {
    const wheel = new WheelEvent("wheel", { bubbles: true });

    Object.defineProperty(wheel, "altKey", { value: true });
    document.body.dispatchEvent(wheel);

    expect(letGo()).toBe(true);

    document.body.dispatchEvent(wheel);
    window.dispatchEvent(new Event("blur"));

    expect(letGo()).toBe(false);
  });

  it("should be left to the browser once it is no longer watched", () => {
    unwatch();
    point("pointerdown");
    point("pointerup");

    expect(letGo()).toBe(false);
  });
});
