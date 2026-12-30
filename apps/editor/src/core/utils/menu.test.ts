import { afterEach, describe, expect, it, vi } from "vitest";

import { holdMenu, isFromPointer, placeMenu } from "./menu.ts";



/**
 * @description
 * Make what a browser tells of a menu that is asked for, on an element of the page
 *
 * @param init - What differs from one a key asks for
 * @param trusted - Whether the browser tells of it, and not a script
 * @returns The event, and what the page hears of menus from then on
 */
function ask(init: MouseEventInit, trusted: boolean): { event: MouseEvent; heard: ReturnType<typeof vi.fn> } {
  const heard = vi.fn();
  const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, ...init });

  document.body.addEventListener("contextmenu", heard);
  Object.defineProperties(event, { isTrusted: { value: trusted }, target: { value: document.body } });

  return { event, heard };
}

describe("a menu", () => {
  afterEach(() => {
    document.body.replaceWith(document.createElement("body"));
  });

  it("should be known to be asked for with the right button, a finger or a pen, and otherwise with a key", () => {
    expect(isFromPointer(new MouseEvent("contextmenu", { button: 2 }))).toBe(true);
    expect(isFromPointer(new MouseEvent("contextmenu", { ctrlKey: true }))).toBe(true);
    expect(isFromPointer(new PointerEvent("contextmenu", { pointerType: "touch" }))).toBe(true);
    expect(isFromPointer(new MouseEvent("contextmenu"))).toBe(false);
  });

  it("should be asked for again beside what it is about when a key asked for it", () => {
    const { event, heard } = ask({}, true);

    expect(placeMenu(event, { x: 40, y: 60 })).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(heard).toHaveBeenCalledOnce();
    expect(heard.mock.calls[0]?.[0]).toMatchObject({ clientX: 40, clientY: 60 });
  });

  it("should be left where a pointer asked for it, and where it was asked for again", () => {
    for (const { event, heard } of [ask({ button: 2 }, true), ask({}, false)]) {
      expect(placeMenu(event, { x: 40, y: 60 })).toBe(false);
      expect(event.defaultPrevented).toBe(false);
      expect(heard).not.toHaveBeenCalled();
    }
  });

  it("should not go with the click that opened it, however late the page hears of it, and go when the button was held", () => {
    const cancel = vi.fn();
    const change = (isOpen: boolean, timeStamp: number, reason: string = "cancel-open"): boolean => holdMenu(isOpen, { event: { timeStamp } as Event, reason, cancel });

    expect(change(true, 1000, "trigger-press")).toBe(true);
    expect(change(false, 1090)).toBe(false);
    expect(cancel).toHaveBeenCalledOnce();
    expect(change(false, 1100, "outside-press")).toBe(true);
    expect(change(false, 1500)).toBe(true);
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("should stay after a click that was slow, with the button up where it went down, and go once the pointer went elsewhere with it", () => {
    const cancel = vi.fn();
    const change = (isOpen: boolean, timeStamp: number, clientX: number): boolean => {
      const event = new MouseEvent(isOpen ? "contextmenu" : "mouseup", { clientX, clientY: 40 });

      Object.defineProperty(event, "timeStamp", { value: timeStamp });

      return holdMenu(isOpen, { event, reason: isOpen ? "trigger-press" : "cancel-open", cancel });
    };

    expect(change(true, 1000, 200)).toBe(true);
    expect(change(false, 2400, 202)).toBe(false);
    expect(cancel).toHaveBeenCalledOnce();
    expect(change(true, 5000, 200)).toBe(true);
    expect(change(false, 6000, 320)).toBe(true);
    expect(cancel).toHaveBeenCalledOnce();
  });
});
