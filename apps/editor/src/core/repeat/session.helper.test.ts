import { undoLabel } from "@satd/history";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useRepeatStore } from "../../state/repeat.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { editNest } from "../../test/groups.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { askGrid, cancelGrid, keepGrid, openGrid, settleGrid } from "./session.helper.ts";



/**
 * @description
 * List what the document has now, by name
 *
 * @returns The names
 */
function names(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.name);
}

/**
 * @description
 * Tell whether a grid is open, how many steps there are, and what the last is called
 *
 * @returns The three
 */
function readStep(): [open: boolean, steps: number, name: string | null] {
  const { history } = useDocumentStore.getState();

  return [useRepeatStore.getState().repeated !== null, history.past.length, undoLabel(history)];
}

/**
 * @description
 * Add an element to the page
 *
 * @param slot - What it is
 * @returns The element, which can have the focus
 */
function mount(slot: string): HTMLElement {
  const element = document.body.appendChild(document.createElement("div"));

  element.dataset.slot = slot;
  element.tabIndex = 0;

  return element;
}

describe("the grid while its numbers are asked for", () => {
  let canvas: HTMLElement;
  let popover: HTMLElement;

  beforeEach(() => {
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => {
      callback();

      return 0;
    });
    canvas = mount("canvas");
    popover = mount("repeat-popover");
    popover.setAttribute("role", "dialog");
    editNest("under", { slot: ["back", "icon"] }, "over");
    selectUnits([toGroupUnit("slot")]);
  });

  afterEach(() => {
    cancelGrid();
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it("should be in the document from the start and with each number that is asked for, all of it selected", () => {
    openGrid();
    askGrid({ columns: 2, rows: 1 });

    expect(names()).toEqual(["under", "back", "icon", "back2", "icon2", "over"]);
    expect(useDocumentStore.getState()).toMatchObject({ selection: ["back", "icon", "back2", "icon2"], selectedGroups: ["slot", "slot 2"] });

    askGrid({ rows: 2 });
    expect(names()).toHaveLength(10);

    askGrid({ columns: 1, rows: 1 });
    expect(names()).toEqual(["under", "back", "icon", "over"]);
    expect(useDocumentStore.getState().selection).toEqual(["back", "icon"]);
  });

  it("should be one step once it is kept, however many numbers were asked for, and start the next one with its numbers", () => {
    openGrid();
    askGrid({ columns: 3 });
    askGrid({ rows: 1, gap: { x: 1, y: 2 } });
    keepGrid();

    expect(readStep()).toEqual([false, 1, "Repeat in a grid"]);
    expect(names()).toHaveLength(8);

    useDocumentStore.getState().undo();
    expect(names()).toHaveLength(4);
    expect(useDocumentStore.getState().selectedGroups).toEqual(["slot"]);

    openGrid();
    expect(useRepeatStore.getState().asked).toEqual({ columns: 3, rows: 1, gap: { x: 1, y: 2 } });
  });

  it("should be gone once it is given up, with what was selected and no step", () => {
    openGrid();
    cancelGrid();

    expect(readStep()).toEqual([false, 0, null]);
    expect(names()).toHaveLength(4);
    expect(useDocumentStore.getState()).toMatchObject({ selection: ["back", "icon"], selectedGroups: ["slot"] });
    expect(useRepeatStore.getState().used).toBeNull();
    expect(document.activeElement).toBe(canvas);
  });

  it("should stay at the last one a server holds, and not be kept by Repeat until one is asked for that it does", () => {
    openGrid();
    askGrid({ columns: 5, rows: 1 });
    askGrid({ columns: 2000 });
    expect(names()).toHaveLength(12);

    keepGrid();
    expect(readStep()[0]).toBe(true);

    askGrid({ columns: 6 });
    keepGrid();
    expect(names()).toHaveLength(14);
    expect(readStep()[0]).toBe(false);
  });

  it("should not be kept by Repeat while it has only one in it", () => {
    openGrid();
    askGrid({ columns: 1, rows: 1 });
    keepGrid();
    expect(readStep()[0]).toBe(true);

    settleGrid();
    expect(readStep()).toEqual([false, 0, null]);
  });

  it("should be kept by a press anywhere else, before what is pressed hears of it", () => {
    const seen = vi.fn(() => readStep());

    canvas.addEventListener("pointerdown", seen);
    openGrid();
    popover.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    canvas.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 1 }));
    expect(seen).toHaveLastReturnedWith([true, 1, "Repeat in a grid"]);

    canvas.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    expect(seen).toHaveLastReturnedWith([false, 1, "Repeat in a grid"]);
  });

  it("should stay open while a press only moves the view, but not on a press beside the canvas", () => {
    openGrid();
    useViewStore.getState().toggleHand();
    canvas.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    expect(readStep()[0]).toBe(true);

    useViewStore.getState().toggleHand();
    useToolStore.getState().take(EStageTool.ZOOM);
    canvas.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    expect(readStep()[0]).toBe(true);

    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    expect(readStep()[0]).toBe(false);
  });

  it("should be kept as something else takes the keys, and stay open as the canvas does, from where Enter keeps it and Escape gives it up", () => {
    openGrid();
    popover.focus();
    canvas.focus();
    expect(readStep()[0]).toBe(true);

    canvas.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(readStep()).toEqual([false, 0, null]);

    openGrid();
    canvas.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(readStep()).toEqual([false, 1, "Repeat in a grid"]);

    openGrid();
    mount("dialog-content").focus();
    expect(readStep()[0]).toBe(false);

    // Past the last field the canvas has the keys, and not what tells the popover that it is left.
    openGrid();

    const guard = mount("guard");

    // It hands the focus on to the other side of the popover by itself, which is gone by then.
    guard.setAttribute("data-base-ui-focus-guard", "");
    guard.addEventListener("focusin", () => popover.focus());
    guard.focus();
    expect(document.activeElement).toBe(canvas);
  });

  it("should be kept before a shortcut does anything with the document, and stay open for one that only changes how it is looked at", () => {
    openGrid();
    popover.dispatchEvent(new KeyboardEvent("keydown", { key: "=", code: "Equal", ctrlKey: true, bubbles: true }));
    popover.dispatchEvent(new KeyboardEvent("keydown", { key: "g", code: "KeyG", ctrlKey: true, bubbles: true }));
    canvas.dispatchEvent(new KeyboardEvent("keydown", { key: "h", code: "KeyH", bubbles: true }));
    expect(readStep()[0]).toBe(true);

    popover.dispatchEvent(new KeyboardEvent("keydown", { key: "s", code: "KeyS", ctrlKey: true, bubbles: true }));
    expect(readStep()).toEqual([false, 1, "Repeat in a grid"]);

    openGrid();
    canvas.dispatchEvent(new KeyboardEvent("keydown", { key: "g", code: "KeyG", ctrlKey: true, bubbles: true }));
    expect(readStep()).toEqual([false, 2, "Repeat in a grid"]);

    openGrid();
    popover.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", ctrlKey: true, bubbles: true }));
    expect(readStep()[0]).toBe(false);
  });

  it("should end by itself with any other change of the document, which goes on from it, and with undo, which takes it along", () => {
    openGrid();
    askGrid({ columns: 2, rows: 1 });
    useDocumentStore.getState().change("Rename", document => ({ ...document, name: "Shop" }));

    expect(readStep()).toEqual([false, 2, "Rename"]);
    expect(names()).toHaveLength(6);

    openGrid();
    useDocumentStore.getState().undo();
    expect(readStep()).toEqual([false, 2, "Rename"]);
    expect(names()).toHaveLength(6);

    // It is a step that can be done again, and the next one starts with its numbers.
    openGrid();
    askGrid({ columns: 5 });
    useDocumentStore.getState().undo();
    openGrid();
    expect(useRepeatStore.getState().asked.columns).toBe(5);
  });

  it("should not begin while something is being changed little by little, nor twice, nor with nothing that shows", () => {
    useDocumentStore.getState().beginGesture("Move");
    openGrid();
    expect(readStep()[0]).toBe(false);

    useDocumentStore.getState().cancelGesture();
    openGrid();
    askGrid({ columns: 7 });
    openGrid();
    expect(useRepeatStore.getState().asked.columns).toBe(7);

    cancelGrid();
    useDocumentStore.getState().setHidden(["back", "icon"], true);
    openGrid();
    expect(readStep()[0]).toBe(false);
  });

  it("should show and be free, whatever is kept of TextDraws that had the names of the copies before", () => {
    useDocumentStore.getState().setHidden(["icon2"], true);
    useDocumentStore.getState().setLocked(["back", "back2"], true);
    openGrid();

    expect([useDocumentStore.getState().hidden, useDocumentStore.getState().locked]).toEqual([new Set(), new Set(["back"])]);
  });
});
