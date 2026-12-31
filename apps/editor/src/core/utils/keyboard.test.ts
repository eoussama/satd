import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isFieldEnter, isKeyboardWorked, isPointerWorked, isPressable, isShortcutPress, pressesItself, revealFocused, watchKeyboard } from "./keyboard.ts";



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

  it("should tell a focus the pointer left somewhere from one that was brought there, by the Tab key or by a screen reader", () => {
    expect(isPointerWorked()).toBe(false);

    window.dispatchEvent(new PointerEvent("pointerdown"));

    expect(isPointerWorked()).toBe(true);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));

    expect(isPointerWorked()).toBe(false);
  });

  it("should begin with an arrow that moves the focus, and not with one that moves something else", () => {
    const [first, second] = [document.createElement("button"), document.createElement("button")];

    document.body.append(first, second);
    first.focus();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));

    expect(isKeyboardWorked()).toBe(false);

    second.focus();

    expect(isKeyboardWorked()).toBe(true);
  });

  it("should show whole what the keys go to, and leave what the pointer is pressed on where it is", () => {
    const [list, button] = [document.createElement("div"), document.createElement("button")];

    document.body.append(list);
    list.append(button);
    list.style.overflowY = "auto";
    Object.defineProperties(list, { scrollHeight: { value: 1000 }, clientHeight: { value: 200 } });
    vi.spyOn(list, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 200));
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 190, 100, 24));
    window.dispatchEvent(new PointerEvent("pointerdown"));
    button.focus();

    expect(list.scrollTop).toBe(0);

    button.blur();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    button.focus();

    expect(list.scrollTop).toBe(18);
  });

  it("should scroll to all of what takes the focus in a bar, unless a press of the pointer gave it the focus", () => {
    const scrollIntoView = vi.fn();
    const target = Object.assign(document.createElement("button"), { scrollIntoView });

    revealFocused({ target });

    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "nearest", inline: "nearest" });

    window.dispatchEvent(new PointerEvent("pointerdown"));
    revealFocused({ target });

    expect(scrollIntoView).toHaveBeenCalledOnce();

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    revealFocused({ target });

    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it("should begin with an arrow that goes through a list whose rows have no focus of their own", () => {
    document.body.innerHTML = "<div tabindex='0' aria-activedescendant='row'></div>";
    document.querySelector<HTMLElement>("div")?.focus();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));

    expect(isKeyboardWorked()).toBe(true);
  });

  it("should not begin with an arrow in a list that welcomes the shortcuts after a click, which the canvas has, but with any other key that goes through it", () => {
    document.body.innerHTML = "<div tabindex='0' aria-activedescendant='row' data-shortcuts></div>";
    document.querySelector<HTMLElement>("div")?.focus();
    window.dispatchEvent(new PointerEvent("pointerdown"));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));

    expect(isPointerWorked()).toBe(true);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "End" }));

    expect(isKeyboardWorked()).toBe(true);
  });

  it("should not begin with a focus the editor gives to something by itself, whatever key was pressed before", () => {
    const button = document.body.appendChild(document.createElement("button"));

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowRight" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete" }));
    button.focus();

    expect(isKeyboardWorked()).toBe(false);
  });

  it("should have the document say so, which the frames of what has the focus go by", () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));

    expect(document.documentElement.hasAttribute("data-keyboard")).toBe(true);

    window.dispatchEvent(new PointerEvent("pointerdown"));

    expect(document.documentElement.hasAttribute("data-keyboard")).toBe(false);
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

  it("should tell a switch, which presses itself, from a button the browser presses", () => {
    document.body.innerHTML = "<span role='switch'></span><button></button><button role='tab'></button>";

    expect([...document.body.children].map(pressesItself)).toEqual([true, false, false]);
    expect(pressesItself(window)).toBe(false);
  });

  it("should tell Enter for a field from the shortcut it is with Control or Command", () => {
    const press = { key: "Enter", ctrlKey: false, metaKey: false };

    expect([press, { ...press, ctrlKey: true }, { ...press, metaKey: true }, { ...press, key: "a" }].map(isFieldEnter)).toEqual([true, false, false, false]);
  });

  it("should tell what can be a shortcut while a field is typed in from what is typed", () => {
    const press = { key: "s", ctrlKey: false, metaKey: false };

    expect([{ ...press, ctrlKey: true }, { ...press, metaKey: true }, { ...press, key: "F5" }, { ...press, key: "F12" }].map(isShortcutPress)).toEqual([true, true, true, true]);
    expect([press, { ...press, key: "F" }, { ...press, key: "Enter" }, { ...press, key: "ArrowDown" }].map(isShortcutPress)).toEqual([false, false, false, false]);
  });
});
