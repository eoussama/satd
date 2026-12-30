import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TAB_PANEL_ID } from "../../../core/consts/tab.const.ts";
import { EAway } from "../../../core/enums/away.enum.ts";
import { toPrefabProject } from "../../../core/prefab/library.helper.ts";
import { keepProject } from "../../../core/project/autosave.helper.ts";
import { showProject } from "../../../core/project/session.helper.ts";
import { closeDatabase } from "../../../core/storage/database.helper.ts";
import { goToTab } from "../../../core/tabs/going.helper.ts";
import { pinTab } from "../../../core/tabs/pin.helper.ts";
import { watchKeyboard } from "../../../core/utils/keyboard.ts";
import { useAnnounceStore } from "../../../state/announce.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import { makePrefab } from "../../../test/prefabs.ts";
import { openTabs, readOnTab, readTabNames } from "../../../test/tabs.ts";
import { recordToasts } from "../../../test/toasts.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import TabStrip from "./TabStrip.tsx";



/**
 * @description
 * How wide each tab is taken to be, in pixels
 */
const WIDTH = 100;

/**
 * @description
 * Open three projects and render the strip, beside a canvas
 *
 * @returns A promise that settles once they are there
 */
async function mount(): Promise<void> {
  await openTabs("one", "two", "three");
  render(
    <TooltipProvider>
      <div data-slot="canvas" tabIndex={0} />
      <TabStrip />
    </TooltipProvider>,
  );
}

/**
 * @description
 * Find the tab of a project
 *
 * @param name - What the project is called
 * @returns The tab
 */
function tab(name: string): HTMLElement {
  return screen.getByRole("tab", { name: new RegExp(`^${name}`) });
}

/**
 * @description
 * Find the cross of a tab
 *
 * @param name - What its project is called
 * @returns The cross
 */
function cross(name: string): Element {
  return tab(name).querySelector("[data-tab-close]")!;
}

/**
 * @description
 * Press a key on what has the focus
 *
 * @param key - The key
 */
function press(key: string): void {
  fireEvent.keyDown(document.activeElement ?? document.body, { key });
}

describe("the strip of tabs", () => {
  let stop: () => void = () => {};

  beforeEach(() => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    stop = watchKeyboard();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const index = Array.from(document.querySelectorAll("[data-tab]")).indexOf(this);

      return index === -1 ? new DOMRect(0, 0, 300, 33) : new DOMRect(index * WIDTH, 0, WIDTH, 33);
    });
  });

  afterEach(async () => {
    stop();
    await keepProject();
    closeDatabase();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("should be a list of tabs to a screen reader, with the one that is on selected and what it shows", async () => {
    await mount();

    expect(screen.getByRole("tablist", { name: "Open projects" })).toBeDefined();
    expect(screen.getAllByRole("tab").map(element => [element.textContent, element.getAttribute("aria-selected"), element.tabIndex])).toEqual([
      ["one", "true", 0],
      ["two", "false", -1],
      ["three", "false", -1],
    ]);
    expect(tab("one").getAttribute("aria-controls")).toBe(TAB_PANEL_ID);
  });

  it("should have the icon of prefabs before the name of one, and say so, whether it is on or not", async () => {
    await mount();
    act(() => showProject("p1", toPrefabProject(makePrefab())));

    const icons = (): Array<string | null> => screen.getAllByRole("tab").filter(item => item.querySelector("[data-kind=prefab]") !== null).map(item => item.getAttribute("aria-label"));

    expect(icons()).toEqual(["Button, prefab"]);

    await act(async () => goToTab("one"));

    expect(icons()).toEqual(["Button, prefab"]);
  });

  it("should say what is wrong with a project, in words too", async () => {
    await mount();
    act(() => useTabsStore.getState().change("two", { isBehind: true }));
    act(() => useProjectStore.getState().leave(EAway.TAKEN));

    expect(screen.getByRole("tab", { name: "two, its file is behind" })).toBe(tab("two"));
    expect(tab("two").dataset.mark).toBe("behind");
    expect(screen.getByRole("tab", { name: "one, open in another window" })).toBe(tab("one"));
  });

  it("should go to a tab as it is pressed, and leave the focus where it is", async () => {
    await mount();
    document.querySelector<HTMLElement>("[data-slot=canvas]")?.focus();

    fireEvent.pointerDown(tab("two"), { button: 0, pointerType: "mouse" });
    expect(fireEvent.mouseDown(tab("two"), { button: 0 })).toBe(false);
    fireEvent.pointerUp(window);
    await vi.waitFor(() => expect(tab("two").getAttribute("aria-selected")).toBe("true"));

    expect(document.activeElement).toBe(document.querySelector("[data-slot=canvas]"));
  });

  it("should say once of a project that cannot be read that it is not, for the press and the click it makes", async () => {
    const { stop: end, toasts } = recordToasts();

    await mount();
    closeDatabase();
    vi.stubGlobal("indexedDB", undefined);
    fireEvent.pointerDown(tab("two"), { button: 0, pointerType: "mouse" });
    await vi.waitFor(() => expect(toasts).toHaveLength(1));
    fireEvent.pointerUp(window);
    fireEvent.click(tab("two"), { detail: 1 });
    await Promise.resolve();

    expect(useTabsStore.getState().going).toBeNull();
    expect(toasts).toHaveLength(1);
    expect(readTabNames()).toEqual(["one", "two", "three"]);

    end();
  });

  it("should wait for a tap of a finger to be one, which may be scrolling the strip", async () => {
    await mount();
    fireEvent.pointerDown(tab("two"), { button: 0, pointerType: "touch" });
    await Promise.resolve();

    expect(useTabsStore.getState().going).toBeNull();
    expect(readOnTab()).toBe("one");

    fireEvent.click(tab("two"));
    await vi.waitFor(() => expect(readOnTab()).toBe("two"));
  });

  it("should close a tab with its cross and with the middle button, and never go to it", async () => {
    await mount();
    fireEvent.pointerDown(cross("two"), { button: 0, pointerType: "mouse" });
    fireEvent.click(cross("two"));
    await vi.waitFor(() => expect(readTabNames()).toEqual(["one", "three"]));

    expect(fireEvent.mouseDown(tab("three"), { button: 1 })).toBe(false);
    fireEvent.mouseUp(tab("one"), { button: 1 });
    expect(readTabNames()).toEqual(["one", "three"]);

    fireEvent.mouseDown(tab("three"), { button: 1 });
    fireEvent.mouseUp(tab("three"), { button: 1 });
    await vi.waitFor(() => expect(readTabNames()).toEqual(["one"]));

    expect(readOnTab()).toBe("one");
  });

  it("should have the one that takes the place of a closed one as wide until the pointer leaves, so that the next cross is where the last one was", async () => {
    await mount();

    const width = (): string => tab("three").style.getPropertyValue("--tab-width");

    fireEvent.click(cross("two"));
    await vi.waitFor(() => expect(readTabNames()).toEqual(["one", "three"]));

    expect(width()).toBe("100px");
    expect(tab("one").style.getPropertyValue("--tab-width")).toBe("");

    fireEvent.pointerLeave(document.querySelector("[data-slot=tab-scroller]")!);
    expect(width()).toBe("");
  });

  it("should be there for one project as well, whose cross leaves an empty one", async () => {
    await openTabs("one");
    render(<TooltipProvider><TabStrip /></TooltipProvider>);

    expect(screen.getAllByRole("tab")).toHaveLength(1);

    fireEvent.click(cross("one"));
    await vi.waitFor(() => expect(readTabNames()).toEqual(["Untitled"]));
  });

  it("should have a pinned one stand first with a pin in place of its cross, say it is, and keep it from the middle button and the Delete key", async () => {
    await mount();
    act(() => pinTab("three", true));

    expect(screen.getAllByRole("tab").map(element => element.textContent)).toEqual(["three", "one", "two"]);
    expect(screen.getByRole("tab", { name: "three, pinned" }).querySelector("[data-slot=tab-pin]")).not.toBeNull();
    expect(cross("three")).toBeNull();

    fireEvent.mouseDown(tab("three"), { button: 1 });
    fireEvent.mouseUp(tab("three"), { button: 1 });
    act(() => tab("three").focus());
    press("Delete");

    expect(readTabNames()).toEqual(["three", "one", "two"]);
    expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("It is pinned, and unpinned first");
  });

  describe("dragged", () => {
    /**
     * @description
     * Press a tab and take the pointer along the strip
     *
     * @param name - What the project of the tab is called
     * @param by - How far, in pixels
     */
    function drag(name: string, by: number): void {
      const { left } = tab(name).getBoundingClientRect();

      fireEvent.pointerDown(tab(name), { button: 0, pointerId: 1, pointerType: "mouse", clientX: left + 50 });
      fireEvent.pointerMove(window, { pointerId: 1, buttons: 1, clientX: left + 50 + by });
    }

    it("should take the tab along with those it passes making room, and put it where it is let go of", async () => {
      await mount();
      drag("one", 170);

      expect(tab("one").style.transform).toBe("translateX(170px)");
      expect(tab("two").style.transform).toBe("translateX(-100px)");
      expect(tab("three").style.transform).toBe("translateX(-100px)");
      expect(readTabNames()).toEqual(["one", "two", "three"]);

      act(() => void fireEvent.pointerUp(window, { pointerId: 1 }));

      expect(readTabNames()).toEqual(["two", "three", "one"]);
      expect(screen.getAllByRole("tab").map(element => element.style.transform)).toEqual(["", "", ""]);
    });

    it("should never leave the strip", async () => {
      await mount();
      drag("one", 5000);

      expect(tab("one").style.transform).toBe("translateX(200px)");

      fireEvent.pointerMove(window, { pointerId: 1, buttons: 1, clientX: -5000 });

      expect(tab("one").style.transform).toBe("translateX(0px)");

      fireEvent.pointerUp(window, { pointerId: 1 });
      expect(readTabNames()).toEqual(["one", "two", "three"]);
    });

    it("should not begin with the pointer hardly moved, and be given up with Escape or as the pointer is taken away", async () => {
      await mount();
      drag("one", 3);

      expect(tab("one").style.transform).toBe("");

      fireEvent.pointerUp(window, { pointerId: 1 });
      drag("one", 170);
      expect(fireEvent.keyDown(window, { key: "Escape" })).toBe(false);
      fireEvent.pointerUp(window, { pointerId: 1 });
      drag("one", 170);
      fireEvent.pointerCancel(window, { pointerId: 1 });

      expect(tab("one").style.transform).toBe("");
      expect(readTabNames()).toEqual(["one", "two", "three"]);
    });
  });

  describe("by keyboard", () => {
    it("should be gone through with the arrow keys, around at the ends, and with Home and End, without a project being gone to", async () => {
      await mount();
      tab("one").focus();

      const walk = ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowLeft", "Home", "End"].map((key) => {
        press(key);

        return document.activeElement?.textContent;
      });

      expect(walk).toEqual(["two", "three", "one", "three", "one", "three"]);
      expect(readOnTab()).toBe("one");
    });

    it("should go to the project with Enter and with the space bar", async () => {
      await mount();
      tab("one").focus();
      press("ArrowRight");
      press("Enter");
      await vi.waitFor(() => expect(readOnTab()).toBe("two"));

      press("ArrowRight");
      press(" ");
      await vi.waitFor(() => expect(readOnTab()).toBe("three"));

      expect(document.activeElement).toBe(tab("three"));
    });

    it("should close a tab with Delete, and give the focus to the one in its place", async () => {
      await mount();
      tab("one").focus();
      press("ArrowRight");
      press("Delete");
      await vi.waitFor(() => expect(document.activeElement).toBe(tab("three")));

      expect(readTabNames()).toEqual(["one", "three"]);

      press("Delete");
      await vi.waitFor(() => expect(document.activeElement).toBe(tab("one")));
    });

    it("should leave a key with others held to the shortcuts", async () => {
      await mount();
      tab("one").focus();

      expect(fireEvent.keyDown(tab("one"), { key: "ArrowRight", altKey: true, shiftKey: true })).toBe(true);
      expect(document.activeElement).toBe(tab("one"));
    });
  });

  describe("renaming a project", () => {
    it("should open a field on a double click, keep what is typed with Enter as one step, and give the keys to the canvas", async () => {
      await mount();
      fireEvent.pointerDown(tab("two"), { button: 0, pointerType: "mouse" });
      fireEvent.pointerUp(window);
      fireEvent.doubleClick(tab("two"));

      const field = await screen.findByRole("textbox", { name: "Document name" });

      expect(document.activeElement).toBe(field);

      fireEvent.change(field, { target: { value: "Speedometer" } });
      fireEvent.keyDown(field, { key: "Enter" });

      expect(useDocumentStore.getState().history.present.state.name).toBe("Speedometer");
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(tab("Speedometer")).toBeDefined();
      expect(document.activeElement).toBe(document.querySelector("[data-slot=canvas]"));
    });

    it("should open the field with F2, give up on it with Escape, and be back on the tab then", async () => {
      await mount();
      fireEvent.keyDown(document.body, { key: "Tab" });
      tab("one").focus();
      press("F2");

      const field = await screen.findByRole("textbox", { name: "Document name" });

      fireEvent.change(field, { target: { value: "Speedometer" } });
      fireEvent.keyDown(field, { key: "Escape" });

      expect(screen.queryByRole("textbox")).toBeNull();
      expect(readTabNames()[0]).toBe("one");
      expect(document.activeElement).toBe(tab("one"));
    });

    it("should not rename one with two clicks on its cross, nor one another window has", async () => {
      await mount();
      fireEvent.doubleClick(cross("one"));
      act(() => useProjectStore.getState().leave(EAway.TAKEN));
      fireEvent.doubleClick(tab("one"));
      await Promise.resolve();

      expect(useTabsStore.getState().renaming).toBe(false);
    });
  });

  describe("its menu", () => {
    it("should be about the tab it was asked for on, whose project is gone to first", async () => {
      await mount();
      fireEvent.contextMenu(tab("two"), { button: 2, clientX: 150, clientY: 10 });

      expect((await screen.findAllByRole("menuitem")).map(item => item.textContent)).toEqual([
        "Pin",
        "RenameF2",
        "Duplicate",
        "Move left",
        "Move right",
        "CloseAlt+Shift+W",
        "Close all others",
        "Close all to the left",
        "Close all to the right",
        "Close all saved",
        "Reopen closedAlt+Shift+Z",
      ]);
      expect(readOnTab()).toBe("two");

      fireEvent.click(screen.getByRole("menuitem", { name: "Move left" }));
      expect(readTabNames()).toEqual(["two", "one", "three"]);
    });

    it("should be about the tab the keys are on when a key asks for it, wherever a browser says that was", async () => {
      await mount();
      act(() => tab("two").focus());
      fireEvent.keyDown(tab("two"), { key: "ArrowRight" });
      expect(document.activeElement).toBe(tab("three"));
      fireEvent.contextMenu(tab("two"), { clientX: 200, clientY: 32 });

      expect(await screen.findByRole("menuitem", { name: "Pin" })).toBeTruthy();
      expect(readOnTab()).toBe("three");
    });

    it("should be about the tab a finger rests on as well, once its project is on", async () => {
      await mount();
      fireEvent.touchStart(tab("two"), { touches: [{ clientX: 150, clientY: 10 }] });

      expect(await screen.findByRole("menuitem", { name: "Move left" })).toBeDefined();
      expect(readOnTab()).toBe("two");
    });

    it("should pin the tab and unpin it, and leave what cannot be done at rest", async () => {
      await mount();
      fireEvent.contextMenu(tab("three"), { button: 2, clientX: 250, clientY: 10 });

      expect((await screen.findByText("Close all to the right")).getAttribute("aria-disabled")).toBe("true");

      fireEvent.click(screen.getByText("Pin"));
      expect(readTabNames()).toEqual(["three", "one", "two"]);

      fireEvent.contextMenu(tab("three"), { button: 2, clientX: 50, clientY: 10 });
      expect((await screen.findByText("Close")).getAttribute("aria-disabled")).toBe("true");

      fireEvent.click(await screen.findByText("Unpin"));
      expect(useTabsStore.getState().tabs.some(({ isPinned }) => isPinned)).toBe(false);
    });

    it("should be none beside the tabs", async () => {
      await mount();

      expect(fireEvent.contextMenu(document.querySelector("[data-slot=tab-scroller]")!, { button: 2 })).toBe(false);
      expect(screen.queryByRole("menu")).toBeNull();
    });
  });
});
