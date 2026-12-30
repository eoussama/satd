import { afterEach, describe, expect, it, vi } from "vitest";

import { isFromPointer, placeMenu, watchPresses } from "./menu.ts";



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

  it("should be known to be asked for with a key where the browser tells of the right button and none was pressed there, as Safari does", () => {
    const stop = watchPresses();
    const press = (type: string, x: number, y: number): boolean => window.dispatchEvent(Object.assign(new Event(type), { clientX: x, clientY: y }));
    const told = { button: 2, clientX: 264, clientY: 874 };

    expect(isFromPointer(new MouseEvent("contextmenu", told))).toBe(false);

    press("pointerdown", 700, 450);
    expect(isFromPointer(new MouseEvent("contextmenu", told))).toBe(false);
    expect(isFromPointer(new MouseEvent("contextmenu", { ...told, clientX: 700, clientY: 450 }))).toBe(true);

    // Windows asks for the menu as the button is let go of, wherever that is.
    press("pointerup", 720, 470);
    expect(isFromPointer(new MouseEvent("contextmenu", { ...told, clientX: 720, clientY: 470 }))).toBe(true);

    stop();
    expect(isFromPointer(new MouseEvent("contextmenu", told))).toBe(true);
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
});
