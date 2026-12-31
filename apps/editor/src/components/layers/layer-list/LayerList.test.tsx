import type { TScope } from "@satd/model";

import { undoLabel } from "@satd/history";
import { createDocument, createTextDraw, EFont, EIssueCode, EScope, ESeverity } from "@satd/model";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LAYER_INDENT } from "../../../core/consts/layers.const.ts";
import { addTextDraw } from "../../../core/document/document.helper.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { getLayerPreview } from "../../../core/layers/preview.helper.ts";
import { toGroupRowKey } from "../../../core/layers/rows.helper.ts";
import { goToTab } from "../../../core/tabs/going.helper.ts";
import { watchKeyboard } from "../../../core/utils/keyboard.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useHoverStore } from "../../../state/hover.state.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import { useModelStore } from "../../../state/model.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { editNest, toNest } from "../../../test/groups.ts";
import { leaveFor } from "../../../test/tabs.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import LayerList from "./LayerList.tsx";



// A row asks what it shows of its TextDraw each time it renders, so the asking counts the rows that render.
vi.mock(import("../../../core/layers/preview.helper.ts"), async (original) => {
  const actual = await original();

  return { ...actual, getLayerPreview: vi.fn(actual.getLayerPreview) };
});

/**
 * @description
 * Add TextDraws to the document, each named by its id
 *
 * @param ids - The ids, in the order a script creates the TextDraws
 * @param scope - The scope of the TextDraws
 */
function add(ids: ReadonlyArray<string>, scope: TScope = EScope.GLOBAL): void {
  for (const id of ids) {
    act(() => useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, scope }))));
  }
}

/**
 * @description
 * Render the list of a document with the global TextDraws a, b and c, and the player's own p and q
 *
 * @returns The list
 */
function list(): HTMLElement {
  add(["a", "b", "c"]);
  add(["p", "q"], EScope.PLAYER);
  render(<TooltipProvider><LayerList /></TooltipProvider>);

  return screen.getByRole("tree", { name: "Layers" });
}

/**
 * @description
 * Render the same list, and find the part of it that scrolls and that the pointer is on, which holds the tree
 *
 * @returns What scrolls
 */
function scroller(): HTMLElement {
  return list().parentElement!;
}

/**
 * @description
 * Find the row of a TextDraw
 *
 * @param name - The name of the TextDraw
 * @returns Its row
 */
function row(name: string): HTMLElement {
  return screen.getByRole("treeitem", { name: new RegExp(`^${name}[ ,]`) });
}

/**
 * @description
 * Click a row, as a press and a release of the main button
 *
 * @param name - The name of the TextDraw of the row
 * @param keys - The keys held with the click
 * @param keys.shiftKey - Whether Shift is held
 * @param keys.ctrlKey - Whether Control is held
 * @param keys.metaKey - Whether Command is held
 */
function click(name: string, keys: { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean } = {}): void {
  fireEvent.pointerDown(row(name), { button: 0, pointerId: 1, ...keys });
  fireEvent.pointerUp(row(name), { button: 0, pointerId: 1, ...keys });
}

/**
 * @description
 * Drag a row to a gap between two rows of the list, and hold it there. The rows are 28 pixels tall from the top of the window.
 *
 * @param name - The name of the TextDraw of the row
 * @param gap - The gap to drag it to: the number of rows above it
 */
function dragTo(name: string, gap: number): void {
  fireEvent.pointerDown(row(name), { button: 0, pointerId: 1, clientX: 50, clientY: 0 });
  fireEvent.pointerMove(row(name), { pointerId: 1, buttons: 1, clientX: 50, clientY: gap * 28 });
}

/**
 * @description
 * Read the selection of the store
 *
 * @returns The ids of the selected TextDraws
 */
function selection(): ReadonlyArray<string> {
  return useDocumentStore.getState().selection;
}

/**
 * @description
 * Write the document as letters: the id of a global TextDraw as it is, and of a player's own as a capital
 *
 * @returns The letters, in the order of the document
 */
function letters(): string {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.scope === EScope.GLOBAL ? textdraw.id : textdraw.id.toUpperCase()).join("");
}

describe("the layer list", () => {
  describe("its rows", () => {
    it("should say that there is no TextDraw yet in an empty document, and where to add one", () => {
      render(<LayerList />);

      expect(screen.queryByRole("tree")).toBeNull();
      expect(screen.getByText("No TextDraws yet")).toBeDefined();
      expect(screen.getByText(/in the toolbox/)).toBeDefined();
    });

    it("should list a player's own TextDraws over the global ones, each scope from the one drawn over the others", () => {
      list();

      expect(screen.getAllByRole("treeitem").map(item => item.dataset.layer)).toEqual(["q", "p", "c", "b", "a"]);
    });

    it("should head each scope with its name and how many TextDraws it has", () => {
      const tree = list();
      const heads = [...tree.querySelectorAll("[data-scope]")].map(head => head.textContent);

      expect(heads).toEqual(["Per-player2 / 256", "Global3 / 2048"]);
    });

    it("should put each row under the one before it, 28 pixels apart", () => {
      list();

      expect(row("q").style.top).toBe("28px");
      expect(row("p").style.top).toBe("56px");
      expect(row("c").style.top).toBe("112px");
    });

    it("should tell each row where it is among those of its scope", () => {
      list();

      expect(row("p").getAttribute("aria-posinset")).toBe("2");
      expect(row("p").getAttribute("aria-setsize")).toBe("2");
      expect(row("a").getAttribute("aria-posinset")).toBe("3");
      expect(row("a").getAttribute("aria-setsize")).toBe("3");
    });

    it("should follow the document", () => {
      list();
      add(["d"]);

      expect(screen.getAllByRole("treeitem").map(item => item.dataset.layer)).toEqual(["q", "p", "d", "c", "b", "a"]);

      act(() => useDocumentStore.getState().undo());

      expect(screen.queryByRole("treeitem", { name: "d" })).toBeNull();
    });

    it("should render again only the rows that show something else, and leave the others as they are", () => {
      list();
      vi.mocked(getLayerPreview).mockClear();

      act(() => useDocumentStore.getState().change("Edit text", document => ({
        ...document,
        textdraws: document.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, text: "Speed" } : textdraw),
      })));

      expect(row("b").textContent).toContain("Speed");
      expect(vi.mocked(getLayerPreview).mock.calls.map(([textdraw]) => textdraw.id)).toEqual(["b"]);

      vi.mocked(getLayerPreview).mockClear();
      click("a");
      click("c");

      expect(new Set(vi.mocked(getLayerPreview).mock.calls.map(([textdraw]) => textdraw.id))).toEqual(new Set(["a", "c"]));
    });

    it("should mark the rows of the TextDraws that have issues, with the worst of each", () => {
      list();

      act(() => useIssuesStore.getState().report([
        { code: EIssueCode.EMBEDDED_COLOR, severity: ESeverity.WARNING, textdrawId: "b", message: "A color." },
        { code: EIssueCode.EMPTY_TEXT, severity: ESeverity.ERROR, textdrawId: "b", message: "Empty." },
        { code: EIssueCode.NOT_CLICKABLE, severity: ESeverity.WARNING, textdrawId: "p", message: "Nothing to click." },
      ]));

      expect(row("b").querySelector("[data-severity]")?.getAttribute("data-severity")).toBe("error");
      expect(row("p").querySelector("[data-severity]")?.getAttribute("data-severity")).toBe("warning");
      expect(row("a").querySelector("[data-severity]")).toBeNull();
    });

    it("should render only the rows in view of a document as full as a server holds", () => {
      const textdraws = Array.from({ length: 2304 }, (_, index) => createTextDraw({ id: `t${index}`, name: `T${index}`, scope: index < 256 ? EScope.PLAYER : EScope.GLOBAL }));

      act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws })));
      render(<TooltipProvider><LayerList /></TooltipProvider>);

      expect(screen.getAllByRole("treeitem").length).toBeLessThan(40);
      expect(screen.getAllByRole("treeitem")[0]?.getAttribute("aria-setsize")).toBe("256");
    });
  });

  describe("selecting", () => {
    it("should be a list that selects several, one stop of the Tab key, where the shortcuts are welcome", () => {
      const tree = list();

      expect(tree.getAttribute("aria-multiselectable")).toBe("true");
      expect(tree.getAttribute("tabindex")).toBe("0");
      expect(tree.hasAttribute("data-shortcuts")).toBe(true);
      // Firefox stops at whatever scrolls, unless it is told not to.
      expect(tree.parentElement?.getAttribute("tabindex")).toBe("-1");
    });

    it("should select the row that is clicked, alone", () => {
      list();
      click("b");
      click("p");

      expect(selection()).toEqual(["p"]);
      expect(row("p").getAttribute("aria-selected")).toBe("true");
      expect(row("b").getAttribute("aria-selected")).toBe("false");
    });

    it("should add a row with Control or Command, and take it out again", () => {
      list();
      click("b");
      click("p", { ctrlKey: true });
      click("a", { metaKey: true });

      expect(selection()).toEqual(["b", "p", "a"]);

      click("b", { ctrlKey: true });

      expect(selection()).toEqual(["p", "a"]);
    });

    it("should stretch the selection from the row clicked before with Shift, across the scopes", () => {
      list();
      click("p");
      click("b", { shiftKey: true });

      expect(selection()).toEqual(["p", "c", "b"]);
    });

    it("should select nothing when the list is pressed off any row", () => {
      const tree = list();

      click("b");
      fireEvent.pointerDown(tree, { button: 0, pointerId: 1 });

      expect(selection()).toEqual([]);
    });

    it("should keep the selection when the scroll bar of the list is pressed", () => {
      const area = scroller();

      // The list is 200 pixels wide, of which the rows take 188 and the scroll bar the rest.
      Object.defineProperty(area, "clientWidth", { configurable: true, value: 188 });
      click("b");
      fireEvent.pointerDown(area, { button: 0, pointerId: 1, clientX: 194 });

      expect(selection()).toEqual(["b"]);

      fireEvent.pointerDown(area, { button: 0, pointerId: 1, clientX: 100 });

      expect(selection()).toEqual([]);
    });

    it("should follow a selection made elsewhere", () => {
      list();

      act(() => useDocumentStore.getState().select(["a", "c"]));

      expect(row("a").getAttribute("aria-selected")).toBe("true");
      expect(row("c").getAttribute("aria-selected")).toBe("true");
    });

    it("should keep several selected rows selected while one of them is pressed, and select it alone once it is released", () => {
      list();
      click("b");
      click("c", { ctrlKey: true });
      fireEvent.pointerDown(row("b"), { button: 0, pointerId: 1 });

      expect(selection()).toEqual(["b", "c"]);

      fireEvent.pointerUp(row("b"), { button: 0, pointerId: 1 });

      expect(selection()).toEqual(["b"]);
    });

    it("should leave a field that is being typed in before it selects, so that what was typed goes to what it was typed for", () => {
      list();
      click("b");

      const typed: Array<ReadonlyArray<string>> = [];
      const field = document.createElement("input");

      field.addEventListener("blur", () => typed.push(selection()));
      document.body.append(field);
      act(() => field.focus());
      click("a");
      field.remove();

      expect(typed).toEqual([["b"]]);
      expect(selection()).toEqual(["a"]);
    });

    it("should leave the selection alone when a mark of a row is pressed", () => {
      list();
      click("b");
      fireEvent.pointerDown(row("a").querySelector("[data-row-action=hide]")!, { button: 0, pointerId: 1 });

      expect(selection()).toEqual(["b"]);
    });
  });

  describe("the keyboard", () => {
    it("should move to the next and the previous row with the arrow keys, and keep the keys from anything else", () => {
      const tree = list();

      click("p");

      expect(fireEvent.keyDown(tree, { key: "ArrowDown" })).toBe(false);
      expect(selection()).toEqual(["c"]);

      fireEvent.keyDown(tree, { key: "ArrowUp" });
      fireEvent.keyDown(tree, { key: "ArrowUp" });

      expect(selection()).toEqual(["q"]);
    });

    it("should say which row the keyboard is on", () => {
      const tree = list();

      expect(tree.getAttribute("aria-activedescendant")).toBeNull();

      click("b");
      fireEvent.keyDown(tree, { key: "ArrowDown" });

      expect(tree.getAttribute("aria-activedescendant")).toBe(row("a").id);
      expect(row("a").hasAttribute("data-active")).toBe(true);
    });

    it("should stretch the selection with Shift and the arrow keys", () => {
      const tree = list();

      click("p");
      fireEvent.keyDown(tree, { key: "ArrowDown", shiftKey: true });
      fireEvent.keyDown(tree, { key: "ArrowDown", shiftKey: true });

      expect(selection()).toEqual(["p", "c", "b"]);

      fireEvent.keyDown(tree, { key: "ArrowUp", shiftKey: true });

      expect(selection()).toEqual(["p", "c"]);
    });

    it("should go to the first and the last row with Home and End", () => {
      const tree = list();

      click("c");
      fireEvent.keyDown(tree, { key: "End" });

      expect(selection()).toEqual(["a"]);

      fireEvent.keyDown(tree, { key: "Home" });

      expect(selection()).toEqual(["q"]);
    });

    it("should start at the top with the arrow down when nothing is selected", () => {
      const tree = list();

      fireEvent.keyDown(tree, { key: "ArrowDown" });

      expect(selection()).toEqual(["q"]);
    });

    it("should move on from a TextDraw that was selected elsewhere", () => {
      const tree = list();

      click("q");
      act(() => useDocumentStore.getState().select(["b"]));
      fireEvent.keyDown(tree, { key: "ArrowDown" });

      expect(selection()).toEqual(["a"]);
    });

    it("should leave the other keys to the shortcuts of the editor", () => {
      const tree = list();

      click("b");

      expect(fireEvent.keyDown(tree, { key: "Delete" })).toBe(true);
      expect(fireEvent.keyDown(tree, { key: "ArrowRight", altKey: true })).toBe(true);
      expect(fireEvent.keyDown(tree, { key: " " })).toBe(true);
      expect(selection()).toEqual(["b"]);
    });

    it("should leave the arrow keys to the canvas after a click, for them to nudge what was clicked, and take them again after the Tab key", () => {
      const tree = list();
      const stop = watchKeyboard();

      click("b");
      act(() => tree.focus());

      for (const init of [{ key: "ArrowDown" }, { key: "ArrowUp" }, { key: "ArrowDown", shiftKey: true }, { key: "ArrowUp", ctrlKey: true }]) {
        expect(fireEvent.keyDown(tree, init)).toBe(true);
      }

      expect(selection()).toEqual(["b"]);

      fireEvent.keyDown(tree, { key: "Tab" });

      expect(fireEvent.keyDown(tree, { key: "ArrowDown" })).toBe(false);
      expect(selection()).toEqual(["a"]);

      stop();
    });

    it("should go through the list with the arrow keys after a click that left nothing selected, and go on so", () => {
      const tree = list();
      const stop = watchKeyboard();

      act(() => tree.focus());
      fireEvent.pointerDown(tree, { button: 0, pointerId: 1 });
      fireEvent.keyDown(tree, { key: "ArrowDown" });
      fireEvent.keyDown(tree, { key: "ArrowDown" });

      expect(selection()).toEqual(["p"]);

      stop();
    });

    it("should go to a row with Control or Command and leave the selection, add the row with the space bar and take it out again", () => {
      const tree = list();
      const stop = watchKeyboard();

      click("b");
      act(() => tree.focus());
      fireEvent.keyDown(tree, { key: "Tab" });
      fireEvent.keyDown(tree, { key: "ArrowDown", ctrlKey: true });

      expect(tree.getAttribute("aria-activedescendant")).toBe(row("a").id);
      expect(selection()).toEqual(["b"]);

      fireEvent.keyDown(tree, { key: " " });
      fireEvent.keyDown(tree, { key: "Home", metaKey: true });
      fireEvent.keyDown(tree, { key: " " });

      expect(selection()).toEqual(["b", "a", "q"]);

      fireEvent.keyDown(tree, { key: " " });

      expect(selection()).toEqual(["b", "a"]);
      expect(tree.getAttribute("aria-activedescendant")).toBe(row("q").id);

      // From there Shift stretches, and what is picked elsewhere takes the keyboard along.
      fireEvent.keyDown(tree, { key: "ArrowDown", shiftKey: true });

      expect(selection()).toEqual(["q", "p"]);

      fireEvent.keyDown(tree, { key: "End", ctrlKey: true });
      act(() => useDocumentStore.getState().select(["c"]));

      expect(tree.getAttribute("aria-activedescendant")).toBe(row("c").id);
      stop();
    });

    it("should head the rows of each scope in a group that says how many it holds", () => {
      list();

      expect(screen.getAllByRole("group").map(group => group.getAttribute("aria-label"))).toEqual(["Per-player, 2 of 256", "Global, 3 of 2048"]);
      expect(screen.getByRole("group", { name: /^Per-player/ }).contains(row("p"))).toBe(true);
    });
  });

  describe("renaming", () => {
    it("should turn the name of the row that is double clicked into a field", () => {
      list();
      fireEvent.doubleClick(row("b"));

      expect(useLayersStore.getState().renaming).toBe("b");
      expect(screen.getByRole<HTMLInputElement>("textbox", { name: "TextDraw name" }).value).toBe("b");
    });

    it("should rename the TextDraw on Enter, close the field and hand the focus back to the list", () => {
      const tree = list();

      fireEvent.doubleClick(row("b"));

      const field = screen.getByRole("textbox", { name: "TextDraw name" });

      fireEvent.change(field, { target: { value: "Needle" } });
      fireEvent.keyDown(field, { key: "Enter" });

      expect(screen.queryByRole("textbox")).toBeNull();
      expect(row("Needle")).toBeDefined();
      expect(useLayersStore.getState().renaming).toBeNull();
      expect(document.activeElement).toBe(tree);
    });

    it("should follow the command that renames, wherever it is run from", () => {
      list();

      act(() => useLayersStore.getState().rename("p"));

      const field = screen.getByRole("textbox", { name: "TextDraw name" });

      // It lies over the row, and a row of a tree holds no field.
      expect(field.closest<HTMLElement>("[data-slot=layer-rename]")?.style.top).toBe(row("p").style.top);
      expect(row("p").textContent).not.toContain("p");
      expect(screen.getByRole("tree").contains(field)).toBe(false);
    });

    it("should keep the arrow keys of the field from moving through the list", () => {
      list();
      click("b");
      fireEvent.doubleClick(row("b"));
      fireEvent.keyDown(screen.getByRole("textbox", { name: "TextDraw name" }), { key: "ArrowDown" });

      expect(selection()).toEqual(["b"]);
    });

    it("should not rename from a double click on a mark of the row", () => {
      list();
      fireEvent.doubleClick(row("b").querySelector("[data-row-action=lock]")!);

      expect(useLayersStore.getState().renaming).toBeNull();
    });
  });

  describe("the menu", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("should open on a right click, about the row that is clicked, which is selected first", () => {
      list();
      click("a");
      fireEvent.contextMenu(row("c"));

      expect(selection()).toEqual(["c"]);
      expect(screen.getByRole("menuitem", { name: /Rename/ }).getAttribute("aria-disabled")).not.toBe("true");
    });

    it("should keep the selection when a row of it is right clicked", () => {
      list();
      click("a");
      click("c", { ctrlKey: true });
      fireEvent.contextMenu(row("a"));

      expect(selection()).toEqual(["a", "c"]);
      expect(screen.getByRole("menu", { name: "Layers" })).toBeDefined();
    });

    it("should be about what a right click is about where Control is held with a click on a Mac, which is one", () => {
      vi.stubGlobal("navigator", { platform: "MacIntel" });
      list();
      click("a");
      click("c", { metaKey: true });
      fireEvent.pointerDown(row("a"), { button: 0, pointerId: 1, ctrlKey: true });

      expect(selection()).toEqual(["a", "c"]);

      fireEvent.pointerDown(row("b"), { button: 0, pointerId: 1, ctrlKey: true });
      fireEvent.contextMenu(row("b"), { button: 0, ctrlKey: true });

      expect(selection()).toEqual(["b"]);
    });

    it("should not open off any row while nothing is selected", () => {
      const tree = list();

      fireEvent.contextMenu(tree);

      expect(screen.queryByRole("menu")).toBeNull();
    });
  });

  describe("the pointer over it", () => {
    it("should tell which TextDraw the pointer is over, and that it is over none once it leaves", () => {
      const area = scroller();

      fireEvent.pointerOver(row("b"));

      expect(useHoverStore.getState().id).toBe("b");

      fireEvent.pointerOver(area.querySelector("[data-scope]")!);

      expect(useHoverStore.getState().id).toBeNull();

      fireEvent.pointerOver(row("p"));
      fireEvent.pointerLeave(area);

      expect(useHoverStore.getState().id).toBeNull();
    });
  });

  describe("dragging", () => {
    // The rows are: the head of the player's, q, p, the head of the global ones, c, b, a. A gap is counted in rows from the top.
    it("should not drag for a pointer that barely moves", () => {
      const area = scroller();

      fireEvent.pointerDown(row("a"), { button: 0, pointerId: 1, clientX: 50, clientY: 0 });
      fireEvent.pointerMove(row("a"), { pointerId: 1, buttons: 1, clientX: 52, clientY: 2 });

      expect(area.querySelector("[data-drop-line]")).toBeNull();
    });

    it("should have the keys in the list from a press on a row, and leave nothing of it to the browser, which would select text with it", () => {
      const tree = list();

      expect(fireEvent.mouseDown(row("a"), { button: 0 })).toBe(false);
      expect(document.activeElement).toBe(tree);
      // A press beside the rows is none of a drag.
      expect(fireEvent.mouseDown(tree, { button: 0 })).toBe(true);
    });

    it("should give up on a press that ended outside the list, where it was not told, and take no later click for a drop", () => {
      const area = scroller();

      fireEvent.pointerDown(row("a"), { button: 0, pointerId: 1, clientX: 50, clientY: 0 });
      fireEvent.pointerMove(row("c"), { pointerId: 1, buttons: 0, clientX: 50, clientY: 112 });

      expect(area.querySelector("[data-drop-line]")).toBeNull();

      fireEvent.pointerMove(row("c"), { pointerId: 1, buttons: 1, clientX: 50, clientY: 112 });
      fireEvent.pointerUp(row("c"), { pointerId: 1 });

      expect(letters()).toBe("abcPQ");
    });

    it("should show a line where the row would be dropped, and fade the row", () => {
      const area = scroller();

      dragTo("a", 4);

      expect((area.querySelector("[data-drop-line]") as HTMLElement).style.top).toBe("112px");
      expect(row("a").classList.contains("opacity-50")).toBe(true);
      expect(area.hasAttribute("data-dragging")).toBe(true);
    });

    it("should move the row where the line shows when it is dropped, as one step", () => {
      const area = scroller();
      const steps = useDocumentStore.getState().history.past.length;

      dragTo("a", 4);
      fireEvent.pointerUp(row("a"), { pointerId: 1 });

      expect(letters()).toBe("bcaPQ");
      expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Reorder");
      expect(area.querySelector("[data-drop-line]")).toBeNull();
      expect(screen.getAllByRole("treeitem").map(item => item.dataset.layer)).toEqual(["q", "p", "a", "c", "b"]);
    });

    it("should put the row back where it was with one undo", () => {
      list();
      dragTo("a", 4);
      fireEvent.pointerUp(row("a"), { pointerId: 1 });

      act(() => useDocumentStore.getState().undo());

      expect(letters()).toBe("abcPQ");
    });

    it("should add no step when the row is dropped where it was", () => {
      list();

      const { history } = useDocumentStore.getState();

      dragTo("a", 7);
      fireEvent.pointerUp(row("a"), { pointerId: 1 });

      expect(useDocumentStore.getState().history).toBe(history);
    });

    it("should carry every selected row when the drag starts on one of them", () => {
      list();
      click("a");
      click("b", { ctrlKey: true });
      dragTo("a", 4);
      fireEvent.pointerUp(row("a"), { pointerId: 1 });

      expect(letters()).toBe("cabPQ");
      expect(selection()).toEqual(["a", "b"]);
    });

    it("should carry the row alone when the drag starts on a row that is not selected, and select it", () => {
      list();
      click("c");
      dragTo("a", 4);
      fireEvent.pointerUp(row("a"), { pointerId: 1 });

      expect(letters()).toBe("bcaPQ");
      expect(selection()).toEqual(["a"]);
    });

    it("should say that the row takes the other scope before it is dropped there, and say so in the step", () => {
      const area = scroller();

      dragTo("a", 2);

      expect(area.querySelector("[data-drop-line]")?.textContent).toBe("Make per-player");

      fireEvent.pointerUp(row("a"), { pointerId: 1 });

      expect(letters()).toBe("bcPAQ");
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Move to per-player");
    });

    it("should say nothing of the scope while the row stays in its own", () => {
      const area = scroller();

      dragTo("a", 4);

      expect(area.querySelector("[data-drop-line]")?.textContent).toBe("");
    });

    it("should give the drag up on Escape, and keep the key from anything else", () => {
      const tree = list();

      const { history } = useDocumentStore.getState();

      dragTo("a", 4);

      expect(fireEvent.keyDown(tree, { key: "Escape" })).toBe(false);
      expect(tree.parentElement?.querySelector("[data-drop-line]")).toBeNull();

      fireEvent.pointerUp(row("a"), { pointerId: 1 });

      expect(useDocumentStore.getState().history).toBe(history);
    });

    it("should scroll under a drag that is held near its bottom, without the pointer moving, and stop once the row is dropped", async () => {
      const area = scroller();

      // The list is 100 pixels tall from the top of the window, which is less than its rows take.
      area.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
      fireEvent.pointerDown(row("q"), { button: 0, pointerId: 1, clientX: 50, clientY: 30 });
      fireEvent.pointerMove(row("q"), { pointerId: 1, buttons: 1, clientX: 50, clientY: 98 });

      await waitFor(() => expect(area.scrollTop).toBeGreaterThan(0));

      fireEvent.pointerUp(row("q"), { pointerId: 1 });

      const left = area.scrollTop;

      await new Promise(resolve => setTimeout(resolve, 60));

      expect(area.scrollTop).toBe(left);
    });

    it("should not scroll under a drag that is held in the middle of the list", async () => {
      const area = scroller();

      area.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
      fireEvent.pointerDown(row("q"), { button: 0, pointerId: 1, clientX: 50, clientY: 30 });
      fireEvent.pointerMove(row("q"), { pointerId: 1, buttons: 1, clientX: 50, clientY: 50 });

      await new Promise(resolve => setTimeout(resolve, 60));

      expect(area.scrollTop).toBe(0);
    });

    it("should give the drag up when the pointer is taken away", () => {
      const area = scroller();

      dragTo("a", 4);
      fireEvent.pointerCancel(area, { pointerId: 1 });

      expect(area.querySelector("[data-drop-line]")).toBeNull();
      expect(letters()).toBe("abcPQ");
    });
  });

  describe("groups", () => {
    afterEach(() => void vi.restoreAllMocks());

    /**
     * @description
     * Render the list of a document with a, the group Card with b and the group Icon with c and p1, and d
     *
     * @returns The tree
     */
    function grouped(): HTMLElement {
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(560);
      act(() => void editNest("a", { Card: ["b", { Icon: ["c", "p1"] }] }, "d"));
      render(<TooltipProvider><LayerList /></TooltipProvider>);

      return screen.getByRole("tree", { name: "Layers" });
    }

    /**
     * @description
     * Write the rows that show as text, each with a space for every group around it
     *
     * @returns The names, from the top of the list
     */
    const shownRows = (): Array<string> => screen.queryAllByRole("treeitem").map(item => `${" ".repeat(Number(item.getAttribute("aria-level")) - 1)}${item.querySelector("[data-layer-name]")?.textContent}`);

    /**
     * @description
     * Find the rows of a group, one under each scope it stands in
     *
     * @param name - The name of the group
     * @returns The rows, that of the per-player scope first
     */
    const groupRows = (name: string): Array<HTMLElement> => screen.getAllByRole("treeitem", { name: new RegExp(`^${name} \\d.*group`) });

    /**
     * @description
     * Press and release the row of a group
     *
     * @param item - The row
     * @param keys - The keys held with it
     * @param keys.ctrlKey - Whether Control is held
     */
    const clickRow = (item: HTMLElement, keys: { ctrlKey?: boolean } = {}): void => {
      fireEvent.pointerDown(item, { button: 0, pointerId: 1, ...keys });
      fireEvent.pointerUp(item, { button: 0, pointerId: 1, ...keys });
    };

    it("should be a row each, closed, and one under each scope that something in them is of", () => {
      grouped();

      expect(shownRows()).toEqual(["Card", "d", "Card", "a"]);
    });

    it("should be opened with the arrow of the row, under both scopes, without a step of the history", () => {
      grouped();
      fireEvent.click(groupRows("Card")[1]!.querySelector("[data-row-action=fold]")!);

      expect(shownRows()).toEqual(["Card", " Icon", "d", "Card", " Icon", " b", "a"]);
      expect(useDocumentStore.getState().history.past).toHaveLength(0);
      expect(selection()).toEqual([]);
    });

    it("should be selected as one by a click, which lights each of its rows and what is in it", () => {
      grouped();
      clickRow(groupRows("Card")[1]!);

      expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);
      expect(selection()).toEqual(["b", "c", "p1"]);
      expect(groupRows("Card").map(item => item.getAttribute("aria-selected"))).toEqual(["true", "true"]);
      expect(shownRows()).toEqual(["Card", "d", "Card", "a"]);
    });

    it("should be opened by something in them that is selected elsewhere, and go on being so", () => {
      grouped();
      act(() => useDocumentStore.getState().select(["c"]));

      expect(shownRows()).toEqual(["Card", " Icon", "  p1", "d", "Card", " Icon", "  c", " b", "a"]);

      act(() => useDocumentStore.getState().select(["a"]));

      expect(shownRows()).toHaveLength(9);
    });

    it("should stay closed over what is selected in them as the panel is closed and opened, and open for what was selected meanwhile", () => {
      grouped();
      act(() => useDocumentStore.getState().select(["b"]));
      fireEvent.click(groupRows("Card")[1]!.querySelector("[data-row-action=fold]")!);
      cleanup();
      render(<TooltipProvider><LayerList /></TooltipProvider>);

      expect(shownRows()).toEqual(["Card", "d", "Card", "a"]);

      cleanup();
      useDocumentStore.getState().select(["c"]);
      render(<TooltipProvider><LayerList /></TooltipProvider>);

      expect(shownRows()).toContain("  c");
    });

    it("should be gone through with the arrow keys as any tree is", () => {
      const tree = grouped();
      const press = (key: string): boolean => fireEvent.keyDown(tree, { key });

      act(() => selectUnits([toGroupUnit("Card")]));
      act(() => useLayersStore.getState().track(toGroupRowKey(EScope.GLOBAL, "Card"), toGroupRowKey(EScope.GLOBAL, "Card")));
      expect(press("ArrowRight")).toBe(false);
      expect(shownRows()).toEqual(["Card", " Icon", "d", "Card", " Icon", " b", "a"]);
      expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);

      press("ArrowRight");

      expect(getSelectedUnits()).toEqual([toGroupUnit("Icon")]);

      press("ArrowDown");

      expect(getSelectedUnits()).toEqual([toTextDrawUnit("b")]);

      // A row that is no group has nothing to open.
      press("ArrowRight");

      expect(getSelectedUnits()).toEqual([toTextDrawUnit("b")]);

      press("ArrowLeft");

      expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);

      press("ArrowLeft");

      expect(shownRows()).toEqual(["Card", "d", "Card", "a"]);

      press("ArrowLeft");

      expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);
    });

    it("should let go of a group when something in it is added with Control, and of what is in one when that is", () => {
      grouped();
      act(() => selectUnits([toGroupUnit("Card"), toTextDrawUnit("a")]));
      fireEvent.click(groupRows("Card")[1]!.querySelector("[data-row-action=fold]")!);
      clickRow(row("b"), { ctrlKey: true });

      expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toTextDrawUnit("b")]);

      clickRow(groupRows("Card")[1]!, { ctrlKey: true });

      expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toGroupUnit("Card")]);

      clickRow(groupRows("Card")[0]!, { ctrlKey: true });

      expect(getSelectedUnits()).toEqual([toTextDrawUnit("a")]);
    });

    it("should take what is dropped on a closed one, frame it before that, and open to show it, as one step", () => {
      const tree = grouped();

      // The rows are: the head of the player's, Card, the head of the global ones, d, Card, a.
      fireEvent.pointerDown(row("a"), { button: 0, pointerId: 1, clientX: 50, clientY: 5.5 * 28 });
      fireEvent.pointerMove(row("a"), { pointerId: 1, buttons: 1, clientX: 50, clientY: 4.5 * 28 });

      expect(tree.parentElement?.querySelector<HTMLElement>("[data-drop-into]")?.style.top).toBe(`${4 * 28}px`);

      fireEvent.pointerUp(row("a"), { pointerId: 1, clientX: 50, clientY: 4.5 * 28 });

      expect(toNest()).toEqual([{ Card: ["b", { Icon: ["c", "p1"] }, "a"] }, "d"]);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Move into the group");
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(shownRows()).toContain(" a");
    });

    it("should be left by what is dragged under their last row to the left, where the line shows further out", () => {
      const tree = grouped();

      act(() => useLayersStore.getState().setOpen(useProjectStore.getState().id, ["Card"], true));
      // The rows are: a head, Card, Icon, a head, d, Card, Icon, b, a.
      fireEvent.pointerDown(row("b"), { button: 0, pointerId: 1, clientX: 60, clientY: 7.5 * 28 });
      fireEvent.pointerMove(row("b"), { pointerId: 1, buttons: 1, clientX: 60, clientY: 8 * 28 });

      const inside = Number.parseInt(tree.parentElement!.querySelector<HTMLElement>("[data-drop-line]")!.style.left, 10);

      fireEvent.pointerMove(row("b"), { pointerId: 1, buttons: 1, clientX: 2, clientY: 8 * 28 });

      expect(Number.parseInt(tree.parentElement!.querySelector<HTMLElement>("[data-drop-line]")!.style.left, 10)).toBe(inside - LAYER_INDENT);

      fireEvent.pointerUp(row("b"), { pointerId: 1, clientX: 2, clientY: 8 * 28 });

      expect(toNest()).toEqual(["a", "b", { Card: [{ Icon: ["c", "p1"] }] }, "d"]);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Move out of the group");
    });

    it("should be renamed by a double click", () => {
      grouped();
      fireEvent.doubleClick(groupRows("Card")[1]!);

      const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Group name" });

      expect(field.value).toBe("Card");

      fireEvent.change(field, { target: { value: "Window" } });
      fireEvent.keyDown(field, { key: "Enter" });

      expect(shownRows()).toEqual(["Window", "d", "Window", "a"]);
    });

    it("should be opened by what is found in them, and be closed again once nothing is searched for", () => {
      grouped();
      act(() => useLayersStore.getState().search(useProjectStore.getState().id, "b"));

      expect(shownRows()).toEqual(["Card", " b"]);

      // Closed by hand it stays closed for this search.
      fireEvent.click(groupRows("Card")[0]!.querySelector("[data-row-action=fold]")!);

      expect(shownRows()).toEqual(["Card"]);

      act(() => useLayersStore.getState().search(useProjectStore.getState().id, ""));

      expect(shownRows()).toEqual(["Card", "d", "Card", "a"]);
    });

    it("should be told to the canvas while the pointer is over their row", () => {
      grouped();
      fireEvent.pointerOver(groupRows("Card")[0]!);

      expect(useHoverStore.getState()).toMatchObject({ id: null, group: "Card" });
    });

    it("should show the worst issue in them while they are closed", () => {
      grouped();
      act(() => useIssuesStore.setState({ severities: new Map([["c", ESeverity.WARNING], ["b", ESeverity.ERROR]]) }));

      expect(groupRows("Card")[1]!.getAttribute("aria-label")).toContain("error");

      fireEvent.click(groupRows("Card")[1]!.querySelector("[data-row-action=fold]")!);

      expect(groupRows("Card")[1]!.getAttribute("aria-label")).not.toContain("error");
      expect(groupRows("Icon")[1]!.getAttribute("aria-label")).toContain("warning");
    });

    it("should be as quick with as many TextDraws as a server holds in 500 groups", () => {
      act(() => void editNest(...Array.from({ length: 500 }, (_, group) => ({ [`Group ${group}`]: Array.from({ length: group < 304 ? 5 : 4 }, (_, index) => `t${group}_${index}`) }))));
      render(<TooltipProvider><LayerList /></TooltipProvider>);

      expect(screen.getAllByRole("treeitem").length).toBeLessThan(40);
      expect(screen.getAllByRole("treeitem")[0]?.getAttribute("aria-setsize")).toBe("500");
    });
  });

  it("should be scrolled to where it was left in each project that is open, whichever row the keyboard is on there", () => {
    leaveFor(createDocument({ name: "one", textdraws: Array.from({ length: 60 }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}` })) }));
    render(<TooltipProvider><LayerList /></TooltipProvider>);

    const area = screen.getByRole("tree", { name: "Layers" }).parentElement!;

    act(() => useDocumentStore.getState().select(["t59"]));
    area.scrollTop = 900;
    fireEvent.scroll(area);
    act(() => leaveFor(createDocument({ name: "two", textdraws: [createTextDraw({ id: "x", name: "x" })] })));

    expect(area.scrollTop).toBe(0);

    act(() => void goToTab("one"));

    expect(area.scrollTop).toBe(900);
    expect(useDocumentStore.getState().selection).toEqual(["t59"]);
  });

  it("should stay where it is as a row that shows in part is pressed, and bring one into view that the keys go to or that is selected elsewhere", () => {
    useDocumentStore.getState().open(createDocument({ name: "one", textdraws: Array.from({ length: 60 }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}` })) }));
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(280);
    render(<TooltipProvider><LayerList /></TooltipProvider>);

    const tree = screen.getByRole("tree", { name: "Layers" });
    const scroller = tree.parentElement!;
    const row = screen.getByRole("treeitem", { name: /^t59/ });
    // Half of it is over the top of what shows.
    const half = Number.parseInt(row.style.top) + 14;

    scroller.scrollTop = half;
    fireEvent.pointerDown(row, { button: 0 });
    fireEvent.pointerUp(row, { button: 0 });

    expect(useDocumentStore.getState().selection).toEqual(["t59"]);
    expect(scroller.scrollTop).toBe(half);

    fireEvent.keyDown(tree, { key: "ArrowDown" });
    fireEvent.keyDown(tree, { key: "ArrowUp" });

    expect(scroller.scrollTop).toBe(half - 14);

    act(() => useDocumentStore.getState().select(["t0"]));

    expect(scroller.scrollTop).toBeGreaterThan(1000);
    vi.restoreAllMocks();
  });

  it("should be scrolled to where it was left once the panel it is in is opened again, and to what was selected elsewhere meanwhile", () => {
    leaveFor(createDocument({ name: "one", textdraws: Array.from({ length: 60 }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}` })) }));
    useDocumentStore.getState().select(["t0"]);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(280);

    const open = (): HTMLElement => {
      cleanup();
      render(<TooltipProvider><LayerList /></TooltipProvider>);

      return screen.getByRole("tree", { name: "Layers" }).parentElement!;
    };

    open().scrollTop = 900;

    expect(open().scrollTop).toBe(900);

    cleanup();
    useDocumentStore.getState().select(["t59"]);

    expect(open().scrollTop).toBeLessThan(100);
    vi.restoreAllMocks();
  });

  describe("searching", () => {
    /**
     * @description
     * Render a list with a card of texts and a box, of which two have "buy" in their name, and type what is searched for in the field over it
     *
     * @param text - What is typed
     * @returns The field
     */
    function search(text: string): HTMLInputElement {
      add(["buy_box", "price", "buy_text", "name"]);
      add(["buy_own"], EScope.PLAYER);
      render(<TooltipProvider><LayerList /></TooltipProvider>);

      const field = screen.getByRole<HTMLInputElement>("searchbox", { name: "Find a layer" });

      act(() => field.focus());
      fireEvent.change(field, { target: { value: text } });

      return field;
    }

    /**
     * @description
     * List the rows that show
     *
     * @returns The ids of their TextDraws, from the top
     */
    const shown = (): ReadonlyArray<string | undefined> => screen.queryAllByRole("treeitem").map(item => item.dataset.layer);

    it("should show what is found alone, under the scope it is of, with how many there are", () => {
      search("buy");

      expect(shown()).toEqual(["buy_own", "buy_text", "buy_box"]);
      expect(document.querySelector("[data-slot=layer-found]")?.textContent).toBe("3");
      expect(screen.getAllByRole("treeitem").map(item => `${item.getAttribute("aria-posinset")} of ${item.getAttribute("aria-setsize")}`)).toEqual(["1 of 1", "1 of 2", "2 of 2"]);
    });

    it("should leave out the head of a scope with nothing found, and count the rows from the first all the same", () => {
      search("price");

      expect([...document.querySelectorAll("[data-scope]")].map(head => head.textContent)).toEqual(["Global4 / 2048"]);
      expect(screen.getByRole("treeitem").getAttribute("aria-posinset")).toBe("1");
    });

    it("should say that nothing is found, with a button that shows all again and gives the keys back to the field", () => {
      const field = search("speedometer");

      expect(screen.queryByRole("tree")).toBeNull();
      expect(screen.getByText("No layer has that in its name, its text or its kind.")).toBeDefined();

      fireEvent.click(screen.getByRole("button", { name: "Show all" }));

      expect(shown()).toHaveLength(5);
      expect(field.value).toBe("");
      expect(document.activeElement).toBe(field);
    });

    it("should have the canvas frame no longer what the pointer was over once that is not found, whether anything is or not", () => {
      const field = search("");

      for (const text of ["price", "speedometer"]) {
        fireEvent.change(field, { target: { value: "" } });
        fireEvent.pointerOver(row("buy_text"));

        expect(useHoverStore.getState().id).toBe("buy_text");

        fireEvent.change(field, { target: { value: text } });

        expect(useHoverStore.getState().id, text).toBeNull();
      }
    });

    it("should leave the frame of what the pointer is over on the canvas while something else is searched for", () => {
      const field = search("");

      act(() => useHoverStore.getState().hover("buy_text"));
      fireEvent.change(field, { target: { value: "price" } });

      expect(useHoverStore.getState().id).toBe("buy_text");
    });

    it("should keep what is typed and what is selected while something is selected or changed, in the list or elsewhere", () => {
      const field = search("buy");

      act(() => useDocumentStore.getState().select(["price", "name"]));

      expect(shown()).toHaveLength(3);
      expect(selection()).toEqual(["price", "name"]);

      click("buy_text", { ctrlKey: true });

      expect(selection()).toEqual(["price", "name", "buy_text"]);

      fireEvent.change(field, { target: { value: "" } });

      expect(selection()).toEqual(["price", "name", "buy_text"]);
      expect(shown()).toHaveLength(5);
    });

    it("should follow the document, whose TextDraws can be found or not from one change to the next", () => {
      search("buy");
      act(() => useDocumentStore.getState().change("Rename", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "price" ? { ...textdraw, text: "Buy it" } : textdraw) })));

      expect(shown()).toEqual(["buy_own", "buy_text", "price", "buy_box"]);
    });

    it("should find a model once its name is known", () => {
      act(() => useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id: "bin", name: "bin", font: EFont.PREVIEW, preview: { model: 1337 } }))));
      search("rubbish");

      expect(shown()).toEqual([]);

      act(() => useModelStore.getState().take(new Map([[1337, "rubbish_01"]])));

      expect(shown()).toEqual(["bin"]);
    });

    it("should go to the first one that is found with an arrow down and leave the selection, and select it with Enter", () => {
      const field = search("buy");

      act(() => useDocumentStore.getState().select(["price"]));
      fireEvent.keyDown(field, { key: "ArrowDown" });

      const tree = screen.getByRole("tree", { name: "Layers" });

      expect(document.activeElement).toBe(tree);
      expect(tree.getAttribute("aria-activedescendant")).toBe("layer-buy_own");
      expect(selection()).toEqual(["price"]);

      expect(fireEvent.keyDown(tree, { key: "Enter" })).toBe(false);
      expect(selection()).toEqual(["buy_own"]);

      // Enter on a row that is selected is a shortcut of the editor, as it is without a search.
      expect(fireEvent.keyDown(tree, { key: "Enter" })).toBe(true);
    });

    it("should select the first one that is found with Enter in the field, and go on from it with the arrow keys", () => {
      const field = search("buy");

      fireEvent.keyDown(field, { key: "Enter" });

      expect(selection()).toEqual(["buy_own"]);

      fireEvent.keyDown(screen.getByRole("tree", { name: "Layers" }), { key: "ArrowDown" });

      expect(selection()).toEqual(["buy_text"]);
    });

    it("should go to the row the keyboard was on with an arrow down while nothing is searched for", () => {
      const field = search("");

      act(() => useDocumentStore.getState().select(["price"]));
      fireEvent.keyDown(field, { key: "ArrowDown" });

      expect(screen.getByRole("tree", { name: "Layers" }).getAttribute("aria-activedescendant")).toBe("layer-price");
    });

    it("should name no row the keyboard is on while that one is not found", () => {
      search("buy");
      act(() => useDocumentStore.getState().select(["price"]));

      expect(screen.getByRole("tree", { name: "Layers" }).hasAttribute("aria-activedescendant")).toBe(false);
    });

    it("should stretch a range over what is found alone, and begin one where the last pick is not there to count from", () => {
      search("buy");
      click("buy_own");
      click("buy_box", { shiftKey: true });

      expect(selection()).toEqual(["buy_own", "buy_text", "buy_box"]);

      act(() => useDocumentStore.getState().select(["price"]));
      click("buy_text", { shiftKey: true });

      expect(selection()).toEqual(["buy_text"]);
    });

    it("should show the TextDraw that is renamed though it is not found, until its name is given", () => {
      search("buy");
      act(() => useDocumentStore.getState().select(["price"]));
      act(() => useLayersStore.getState().rename("price"));

      expect(shown()).toEqual(["buy_own", "buy_text", "price", "buy_box"]);
      expect(document.querySelector("[data-slot=layer-found]")?.textContent).toBe("3");

      fireEvent.keyDown(screen.getByRole("textbox", { name: "TextDraw name" }), { key: "Enter" });

      expect(shown()).toEqual(["buy_own", "buy_text", "buy_box"]);
    });

    it("should drop a row between the two it is dropped between, whatever lies there that is not found", () => {
      search("buy");
      dragTo("buy_text", 5);
      fireEvent.pointerUp(document.querySelector("[data-layer=buy_text]")!, { pointerId: 1 });

      expect(useDocumentStore.getState().history.present.state.textdraws.map(({ id }) => id)).toEqual(["buy_text", "buy_box", "price", "name", "buy_own"]);
    });

    it("should show no line where a drop would leave what is found in its order, and move nothing", () => {
      search("buy");

      const { history } = useDocumentStore.getState();

      dragTo("buy_text", 3);

      expect(document.querySelector("[data-drop-line]")).toBeNull();

      fireEvent.pointerUp(document.querySelector("[data-layer=buy_text]")!, { pointerId: 1 });

      expect(useDocumentStore.getState().history).toBe(history);
    });

    it("should be that of the project it was typed in", () => {
      const field = search("buy");
      const { id } = useProjectStore.getState();

      act(() => useProjectStore.setState({ id: "another" }));

      expect(field.value).toBe("");
      expect(shown()).toHaveLength(5);

      act(() => useProjectStore.setState({ id }));

      expect(field.value).toBe("buy");
      expect(shown()).toHaveLength(3);
    });

    it("should be there in an empty document only while something is searched for", () => {
      render(<TooltipProvider><LayerList /></TooltipProvider>);

      expect(screen.queryByRole("searchbox")).toBeNull();

      act(() => useLayersStore.getState().search(useProjectStore.getState().id, "buy"));

      expect(screen.getByRole("searchbox", { name: "Find a layer" })).toBeDefined();
    });
  });
});
