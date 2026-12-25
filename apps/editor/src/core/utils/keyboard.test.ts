import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { isKeyboardWorked, isPressable, watchKeyboard } from "./keyboard.ts";



describe("working from the keyboard", () => {
  let unwatch: () => void;

  beforeEach(() => {
    unwatch = watchKeyboard();
  });

  afterEach(() => {
    unwatch();
    document.body.replaceChildren();
  });

  it("should begin with the Tab key and end with a press of the pointer", () => {
    expect(isKeyboardWorked()).toBe(false);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));

    expect(isKeyboardWorked()).toBe(true);

    window.dispatchEvent(new PointerEvent("pointerdown"));

    expect(isKeyboardWorked()).toBe(false);
  });

  it("should not begin with a Tab that goes to another window or another tab, or with another key", () => {
    for (const init of [{ key: "Tab", altKey: true }, { key: "Tab", ctrlKey: true }, { key: "Tab", metaKey: true }, { key: "a" }]) {
      window.dispatchEvent(new KeyboardEvent("keydown", init));
    }

    expect(isKeyboardWorked()).toBe(false);
  });

  it("should no longer be told once the watching stops", () => {
    unwatch();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));

    expect(isKeyboardWorked()).toBe(false);
  });

  it("should tell what a key presses from what it does not", () => {
    document.body.innerHTML = "<button><svg></svg></button><a href='#'></a><a></a><div role='tab'></div><div></div>";

    expect([...document.body.children].map(isPressable)).toEqual([true, true, false, true, false]);
    expect(isPressable(document.querySelector("svg"))).toBe(true);
    expect(isPressable(window)).toBe(false);
    expect(isPressable(null)).toBe(false);
  });
});
