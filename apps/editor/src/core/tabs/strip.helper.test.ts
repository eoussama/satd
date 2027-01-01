import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTabsStore } from "../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { openTabs, readOnTab } from "../../test/tabs.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { goToTab } from "./going.helper.ts";
import { findTab, renameTab, revealTab } from "./strip.helper.ts";



/**
 * @description
 * Make what the strip scrolls in, in which three tabs of 104 pixels show in part
 *
 * @param from - How far it is scrolled, in pixels
 * @returns The element
 */
function createScroller(from: number): HTMLElement {
  const scroller = document.createElement("div");

  scroller.append(...useTabsStore.getState().tabs.map(({ id }, index) => {
    const tab = document.createElement("div");

    tab.dataset.tab = id;
    // Every other one has a longer name.
    Object.defineProperty(tab, "offsetWidth", { value: index % 2 === 0 ? 80 : 120 });

    return tab;
  }));
  Object.defineProperty(scroller, "clientWidth", { value: 300 });
  Object.defineProperty(scroller, "scrollLeft", { value: from, writable: true });

  return scroller;
}

describe("what the strip of tabs does", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await openTabs(...Array.from({ length: 10 }, (_, index) => `p${index}`));
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should bring the tab that is on into view with half of the one beside it, whichever side it is out at", async () => {
    await goToTab("p6");

    const right = createScroller(0);
    const left = createScroller(690);

    revealTab(right);
    revealTab(left);

    // It ends at 680 pixels, and begins at 600.
    expect(right.scrollLeft).toBe(680 + 40 - 300);
    expect(left.scrollLeft).toBe(600 - 40);
  });

  it("should count from the right edge where the editor runs from there", async () => {
    document.documentElement.dir = "rtl";
    await goToTab("p6");

    const before = createScroller(0);
    const past = createScroller(-690);

    revealTab(before);
    revealTab(past);
    document.documentElement.removeAttribute("dir");

    expect(before.scrollLeft).toBe(-(680 + 40 - 300));
    expect(past.scrollLeft).toBe(-(600 - 40));
  });

  it("should leave the strip where it is when the tab shows with a part of both beside it", async () => {
    await goToTab("p6");

    const scroller = createScroller(500);

    revealTab(scroller);

    expect(scroller.scrollLeft).toBe(500);
  });

  it("should find the tab something is in, and none for what is in no tab", () => {
    const strip = document.createElement("div");

    strip.innerHTML = "<div data-tab=\"one\"><span></span></div>";

    expect(findTab(strip.querySelector("span"))).toBe(strip.firstElementChild);
    expect(findTab(strip)).toBeNull();
    expect(findTab(null)).toBeNull();
  });

  it("should go to a project before its name is a field, and not make it one where the project cannot be shown", async () => {
    await renameTab("p3");

    expect([readOnTab(), useTabsStore.getState().renaming]).toEqual(["p3", true]);

    useTabsStore.getState().rename(false);
    await renameTab("gone");

    expect(useTabsStore.getState().renaming).toBe(false);
  });
});
