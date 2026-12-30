import { afterEach, describe, expect, it, vi } from "vitest";

import { asksForMenu, isFromPointer, placeMenu, watchMenus } from "./menu.ts";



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
    const stop = watchMenus();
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

  it("should be asked for by a click with Control held on a Mac, and nowhere else", () => {
    const answers = ["MacIntel", "Win32"].map((platform) => {
      vi.stubGlobal("navigator", { platform });

      return [asksForMenu({ ctrlKey: true }), asksForMenu({ ctrlKey: false })];
    });

    vi.unstubAllGlobals();

    expect(answers).toEqual([[true, false], [false, false]]);
  });

  it("should be asked for again beside what it is about when a key asked for it", () => {
    const { event, heard } = ask({}, true);

    expect(placeMenu(event, { x: 40, y: 60 })).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(heard).toHaveBeenCalledOnce();
    expect(heard.mock.calls[0]?.[0]).toMatchObject({ clientX: 40, clientY: 60 });
  });

  it("should be left where a pointer asked for it, and where it was asked for again", () => {
    const { event, heard } = ask({ button: 2 }, true);

    expect(placeMenu(event, { x: 40, y: 60 })).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(heard).not.toHaveBeenCalled();

    placeMenu(ask({}, true).event, { x: 40, y: 60 });

    expect(placeMenu(heard.mock.calls[0]?.[0] as MouseEvent, { x: 80, y: 90 })).toBe(false);
    expect(heard).toHaveBeenCalledOnce();
  });

  it("should be of what has the focus where the browser asks for it of what lies at its corner, as Safari does", () => {
    const stop = watchMenus();
    const [canvas, edge] = [document.createElement("div"), document.createElement("div")];
    const heard: Array<string> = [];

    canvas.tabIndex = 0;
    canvas.addEventListener("contextmenu", event => heard.push(`canvas ${event.clientX} ${event.clientY}`));
    edge.addEventListener("contextmenu", () => heard.push("edge"));
    document.body.append(canvas, edge);
    canvas.focus();

    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 264, clientY: 874 });

    Object.defineProperty(event, "isTrusted", { value: true });
    edge.dispatchEvent(event);
    stop();

    expect(heard).toEqual(["canvas 264 874"]);
    expect(event.defaultPrevented).toBe(true);
  });

  it("should be of what a screen reader asks for it, which Chrome tells of with no button, wherever the focus is", () => {
    const stop = watchMenus();
    const [canvas, tab] = [document.createElement("div"), document.createElement("div")];
    const heard: Array<string> = [];

    canvas.tabIndex = 0;
    canvas.addEventListener("contextmenu", () => heard.push("canvas"));
    tab.addEventListener("contextmenu", () => heard.push("tab"));
    document.body.append(canvas, tab);
    canvas.focus();

    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: -1 });

    Object.defineProperty(event, "isTrusted", { value: true });
    tab.dispatchEvent(event);
    stop();

    expect(heard).toEqual(["tab"]);
    expect(event.defaultPrevented).toBe(false);
  });
});
