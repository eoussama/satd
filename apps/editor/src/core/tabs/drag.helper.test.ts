import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTabsStore } from "../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { openTabs, readTabNames } from "../../test/tabs.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { dragTab } from "./drag.helper.ts";
import { pinTab } from "./pin.helper.ts";



/**
 * @description
 * How wide each tab is, in pixels
 */
const WIDTH = 100;

/**
 * @description
 * How much of the strip shows, in pixels
 */
const VIEW = 250;

let list: HTMLElement;
let scroller: HTMLElement;

/**
 * @description
 * Press a tab, in the middle of it
 *
 * @param index - Which one, counted from 0
 */
function press(index: number): void {
  const tab = list.children[index] as HTMLElement;

  dragTab(list, scroller, tab, new PointerEvent("pointerdown", { pointerId: 1, clientX: tab.getBoundingClientRect().left + 50 }));
}

/**
 * @description
 * Have the pointer do something
 *
 * @param type - What it does
 * @param clientX - Where it is
 */
function point(type: string, clientX: number = 0): void {
  window.dispatchEvent(new PointerEvent(type, { pointerId: 1, buttons: type === "pointermove" ? 1 : 0, clientX }));
}

describe("dragging a tab", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await openTabs("one", "two", "three", "four", "five");
    scroller = document.body.appendChild(document.createElement("div"));
    list = scroller.appendChild(document.createElement("div"));
    list.innerHTML = useTabsStore.getState().tabs.map(tab => `<div data-tab="${tab.id}"></div>`).join("");
    scroller.getBoundingClientRect = () => new DOMRect(0, 0, VIEW, 33);
    list.getBoundingClientRect = () => new DOMRect(-scroller.scrollLeft, 0, WIDTH * 5, 33);
    Array.from(list.children).forEach((tab, index) => {
      tab.getBoundingClientRect = () => new DOMRect(index * WIDTH - scroller.scrollLeft, 0, WIDTH, 33);
    });
  });

  afterEach(async () => {
    point("pointercancel");
    vi.advanceTimersToNextFrame();
    scroller.remove();
    await keepProject();
    closeDatabase();
    vi.useRealTimers();
    document.documentElement.removeAttribute("dir");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should scroll the strip while the tab is held at its end, and put the tab as far as that took it", () => {
    press(0);
    point("pointermove", VIEW - 5);

    for (let frame = 0; frame < 10; frame++) {
      vi.advanceTimersToNextFrame();
    }

    expect(scroller.scrollLeft).toBe(80);

    point("pointerup", VIEW - 5);

    expect(readTabNames()).toEqual(["two", "three", "four", "one", "five"]);

    vi.advanceTimersToNextFrame();

    expect(scroller.scrollLeft).toBe(80);
  });

  it("should go the other way where the first tab is at the right", () => {
    document.documentElement.dir = "rtl";
    list.getBoundingClientRect = () => new DOMRect(VIEW - WIDTH * 5 - scroller.scrollLeft, 0, WIDTH * 5, 33);
    Array.from(list.children).forEach((tab, index) => {
      tab.getBoundingClientRect = () => new DOMRect(VIEW - (index + 1) * WIDTH - scroller.scrollLeft, 0, WIDTH, 33);
    });

    // The first is from 150 to 250, and the second is left of it.
    press(0);
    point("pointermove", 100);

    expect((list.children[0] as HTMLElement).style.transform).toBe("translateX(-100px)");
    expect((list.children[1] as HTMLElement).style.transform).toBe("translateX(100px)");

    point("pointerup", 100);

    expect(readTabNames()).toEqual(["two", "one", "three", "four", "five"]);
  });

  it("should follow the pointer that pressed the tab, and no other", () => {
    press(0);
    window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 2, clientX: 200 }));

    expect((list.children[0] as HTMLElement).style.transform).toBe("");
  });

  it("should have the tab stay where it was let go of while the page heard nothing, and keep a menu from opening until then", () => {
    const ask = (): boolean => window.dispatchEvent(new MouseEvent("contextmenu", { cancelable: true }));

    press(0);
    expect(ask()).toBe(true);
    point("pointermove", 150);
    expect(ask()).toBe(false);
    window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, buttons: 0, clientX: 20 }));

    expect(readTabNames()).toEqual(["two", "one", "three", "four", "five"]);
    expect(ask()).toBe(true);
  });

  it("should be given up when a tab comes or goes meanwhile", () => {
    press(0);
    point("pointermove", 150);

    expect((list.children[0] as HTMLElement).dataset.dragged).toBe("");

    useTabsStore.getState().arrange(useTabsStore.getState().tabs.slice(0, 4));

    expect((list.children[0] as HTMLElement).style.transform).toBe("");

    point("pointerup", 150);

    expect(readTabNames()).toEqual(["one", "two", "three", "four"]);
  });

  it("should have another tab it ended over look pointed at until the pointer leaves that, which Safari does not by itself", () => {
    const [first, second] = list.children as unknown as [HTMLElement, HTMLElement];
    const name = second.appendChild(document.createElement("span"));

    pinTab("one", true);
    vi.spyOn(document, "elementFromPoint").mockReturnValue(name);
    press(0);
    point("pointermove", 150);
    point("pointerup", 150);
    vi.advanceTimersToNextFrame();

    expect([first.dataset.pointed, second.dataset.pointed]).toEqual([undefined, ""]);

    second.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: name }));
    expect(second.dataset.pointed).toBe("");

    name.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: first }));
    expect(second.dataset.pointed).toBeUndefined();
  });

  it("should be given up when a shortcut puts a tab elsewhere meanwhile", () => {
    press(3);
    point("pointermove", 250);
    pinTab("four", true);

    expect((list.children[3] as HTMLElement).style.transform).toBe("");

    point("pointerup", 250);

    expect(readTabNames()).toEqual(["four", "one", "two", "three", "five"]);
  });

  it("should pass a tab once it covers half of it, however wide each is", () => {
    // The second is three times as wide, and the others stand further for it.
    Array.from(list.children).forEach((tab, index) => {
      tab.getBoundingClientRect = () => new DOMRect(index < 2 ? index * WIDTH : (index + 2) * WIDTH, 0, index === 1 ? 3 * WIDTH : WIDTH, 33);
    });
    list.getBoundingClientRect = () => new DOMRect(0, 0, WIDTH * 7, 33);

    press(0);
    point("pointermove", 190);
    expect((list.children[1] as HTMLElement).style.transform).toBe("");

    point("pointermove", 210);
    expect((list.children[1] as HTMLElement).style.transform).toBe("translateX(-100px)");

    point("pointerup", 210);
    expect(readTabNames()).toEqual(["two", "one", "three", "four", "five"]);
  });

  it("should keep a tab that is not pinned behind those that are, and a pinned one among them", () => {
    pinTab("one", true);
    pinTab("two", true);

    press(3);
    point("pointermove", 10);
    expect((list.children[3] as HTMLElement).style.transform).toBe("translateX(-100px)");
    point("pointerup", 10);
    expect(readTabNames()).toEqual(["one", "two", "four", "three", "five"]);

    press(0);
    point("pointermove", 400);
    expect((list.children[0] as HTMLElement).style.transform).toBe("translateX(100px)");
    point("pointerup", 400);
    expect(readTabNames()).toEqual(["two", "one", "four", "three", "five"]);
  });
});
