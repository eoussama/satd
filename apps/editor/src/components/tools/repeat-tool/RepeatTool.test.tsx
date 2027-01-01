import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { REPEAT_PART } from "../../../core/consts/part.const.ts";
import { askForGrid } from "../../../core/repeat/tool.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { editNest } from "../../../test/groups.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import RepeatTool from "./RepeatTool.tsx";



/**
 * @description
 * Find a field of the popover
 *
 * @param name - What it is called
 * @returns The field
 */
function field(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("spinbutton", { name });
}

/**
 * @description
 * Count what the document has now
 *
 * @returns How many TextDraws there are
 */
function count(): number {
  return useDocumentStore.getState().history.present.state.textdraws.length;
}

/**
 * @description
 * Type a number in a field, and press Enter
 *
 * @param name - What the field is called
 * @param text - What is typed
 */
function enter(name: string, text: string): void {
  act(() => field(name).focus());
  fireEvent.change(field(name), { target: { value: text } });
  fireEvent.keyDown(field(name), { key: "Enter" });
}

describe("what asks for the numbers of a grid", () => {
  beforeAll(async () => {
    await REPEAT_PART.load();
  });

  beforeEach(() => {
    editNest("a");
    useDocumentStore.getState().select(["a"]);
    render(
      <TooltipProvider>
        <main data-area="stage"><div data-slot="canvas" tabIndex={0} /></main>
        <RepeatTool />
      </TooltipProvider>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    act(askForGrid);
  });

  it("should ask for columns, rows and gaps, with the columns to be typed first, and say how much that makes", async () => {
    expect(screen.getByRole("dialog", { name: "Repeat in a grid" })).toBeDefined();
    expect(["Columns", "Rows", "Gap, across", "Gap, down"].map(name => field(name).value)).toEqual(["4", "3", "8", "8"]);
    expect(screen.getByRole("status").textContent).toBe("12 in all, 12 TextDraws");
    await waitFor(() => expect(document.activeElement).toBe(field("Columns")));

    enter("Columns", "2");
    fireEvent.keyDown(field("Rows"), { key: "ArrowDown" });
    expect(screen.getByRole("status").textContent).toBe("4 in all, 4 TextDraws");
    await waitFor(() => expect(count()).toBe(4));
  });

  it("should keep the grid with Enter once nothing is being typed, and not while a number is", async () => {
    enter("Columns", "5");
    expect(screen.queryByRole("dialog")).not.toBeNull();

    fireEvent.keyDown(field("Columns"), { key: "Enter", repeat: true });
    expect(screen.queryByRole("dialog")).not.toBeNull();

    fireEvent.keyDown(field("Columns"), { key: "Enter" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(count()).toBe(15);
    expect(document.activeElement).toBe(document.querySelector("[data-slot=canvas]"));
  });

  it("should take a number that is typed as it was for one that is typed", () => {
    act(() => field("Rows").focus());
    fireEvent.input(field("Rows"), { target: { value: "3" } });
    fireEvent.keyDown(field("Rows"), { key: "Escape" });
    fireEvent.input(field("Rows"), { target: { value: "3" } });
    fireEvent.keyDown(field("Rows"), { key: "Enter" });
    expect(screen.queryByRole("dialog")).not.toBeNull();

    fireEvent.keyDown(field("Rows"), { key: "Enter" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(count()).toBe(12);
  });

  it("should give up on what is typed with Escape first, and on the grid with the next", () => {
    act(() => field("Rows").focus());
    fireEvent.change(field("Rows"), { target: { value: "9" } });
    fireEvent.keyDown(field("Rows"), { key: "Escape" });
    expect(field("Rows").value).toBe("3");
    expect([field("Rows").selectionStart, field("Rows").selectionEnd]).toEqual([0, 1]);

    fireEvent.keyDown(field("Rows"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(count()).toBe(1);
  });

  it("should keep the grid with its button, with a number that is still being typed, and give it up with the other", () => {
    act(() => field("Columns").focus());
    fireEvent.change(field("Columns"), { target: { value: "6" } });
    fireEvent.click(screen.getByRole("button", { name: "Repeat" }));
    expect(count()).toBe(18);

    act(() => useDocumentStore.getState().undo());
    act(askForGrid);
    expect(field("Columns").value).toBe("6");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(count()).toBe(1);
  });

  it("should keep the grid with its button as that had nothing to do until the number that is still being typed", () => {
    const button = screen.getByRole("button", { name: "Repeat" });

    enter("Columns", "1");
    enter("Rows", "1");
    expect(button.getAttribute("aria-disabled")).toBe("true");

    act(() => field("Rows").focus());
    fireEvent.change(field("Rows"), { target: { value: "4" } });
    fireEvent.pointerDown(button, { button: 0, isPrimary: true });
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(count()).toBe(4);
  });

  it("should say what a server holds, and have nothing to press until the numbers fit, or make more than one", () => {
    enter("Columns", "2000");
    expect(screen.getByRole("status").textContent).toBe("That makes 6000 global TextDraws. A server holds 2048.");
    expect(screen.getByRole("button", { name: "Repeat" }).getAttribute("aria-disabled")).toBe("true");

    enter("Rows", "1");
    expect(screen.getByRole("status").textContent).toBe("2000 in all, 2000 TextDraws");
    expect(screen.getByRole("button", { name: "Repeat" }).getAttribute("aria-disabled")).not.toBe("true");

    enter("Columns", "0");
    expect(screen.getByRole("status").textContent).toBe("1 in all, 1 TextDraw");
    expect(screen.getByRole("button", { name: "Repeat" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("should be scrubbed by its letters, a column for a dozen pixels, and be as it was when that is given up", () => {
    const [letter] = screen.getAllByText("×");

    fireEvent.pointerDown(letter!, { button: 0, pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(letter!, { pointerId: 1, clientX: 124 });
    expect(field("Columns").value).toBe("6");
    fireEvent.pointerMove(letter!, { pointerId: 1, clientX: 88 });
    expect(field("Columns").value).toBe("3");

    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(field("Columns").value).toBe("4");
    expect(screen.queryByRole("dialog")).not.toBeNull();
  });

  it("should take the grid back with undo where nothing is being typed, and keep the shortcut that opened it from the browser", () => {
    expect(fireEvent.keyDown(field("Columns"), { key: "d", code: "KeyD", ctrlKey: true, shiftKey: true })).toBe(false);
    expect(screen.queryByRole("dialog")).not.toBeNull();

    act(() => field("Columns").focus());
    fireEvent.change(field("Columns"), { target: { value: "9" } });
    expect(fireEvent.keyDown(field("Columns"), { key: "z", code: "KeyZ", ctrlKey: true })).toBe(true);
    fireEvent.keyDown(field("Columns"), { key: "Escape" });
    expect(fireEvent.keyDown(field("Columns"), { key: "z", code: "KeyZ", ctrlKey: true })).toBe(false);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(count()).toBe(1);
  });
});
