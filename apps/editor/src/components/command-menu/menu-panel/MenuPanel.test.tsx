import type { IAheadKey } from "../../../core/types/ahead.type.ts";

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ESide } from "../../../core/enums/side.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { pressAhead } from "../../../test/keys.ts";
import { fillDocument } from "../../../test/menu.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import MenuPanel from "./MenuPanel.tsx";



/**
 * @description
 * How tall the list is taken to be, which the test environment lays out as nothing
 */
const HEIGHT = 390;

/**
 * @description
 * Render the menu
 *
 * @param start - What was typed before it was there
 * @param ahead - What was pressed after that
 * @returns Where it is to stand, and its field
 */
function open(start: string = "", ahead?: ReadonlyArray<IAheadKey>): { readonly field: HTMLElement; readonly onAside: ReturnType<typeof vi.fn> } {
  const onAside = vi.fn();

  act(() => useDialogStore.getState().openMenu());
  render(<TooltipProvider><MenuPanel start={start} ahead={ahead} onAside={onAside} /></TooltipProvider>);

  return { field: screen.getByRole("combobox"), onAside };
}

/**
 * @description
 * Tell which row the field says is on
 *
 * @returns What it is called
 */
function on(): string | null | undefined {
  return document.getElementById(screen.getByRole("combobox").getAttribute("aria-activedescendant") ?? "")?.getAttribute("aria-label");
}

describe("what the command menu holds", () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(HEIGHT);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be a field with a list, which has the focus and says which row is on", () => {
    const { field } = open();

    expect(document.activeElement).toBe(field);
    expect(field.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(field.getAttribute("aria-controls") ?? "")?.getAttribute("role")).toBe("listbox");
    expect(on()).toBe("New text, Document, T");

    fireEvent.keyDown(field, { key: "ArrowDown" });

    expect(on()).toBe("New box, Document, B");
  });

  it("should go on from what was typed before it was there", () => {
    const { field } = open("undo");

    expect((field as HTMLInputElement).value).toBe("undo");
    expect((field as HTMLInputElement).selectionStart).toBe(4);
    expect(on()).toBe("Undo, Edit, There is nothing to undo, Ctrl+Z");
  });

  it("should do all that was pressed before it was there in its order, with no frame in between, and in the level that opened what came after Enter", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 0);
    open("", pressAhead("ArrowDown", "ArrowDown", "ArrowUp"));
    await act(async () => {});
    expect(on()).toBe("New box, Document, B");
    cleanup();

    open("background", pressAhead("Enter", "ArrowDown"));
    await act(async () => {});
    expect(screen.getByRole("combobox", { name: "Background" })).toBe(document.activeElement);
    expect(on()).toBe("White");
    vi.unstubAllGlobals();
  });

  it("should list what answers under quiet headings, with the letters marked", () => {
    const { field } = open();

    fireEvent.change(field, { target: { value: "grid" } });

    expect(screen.getByText("Commands").getAttribute("role")).toBe("presentation");
    expect(screen.getByRole("option", { name: /^Grid size/ }).querySelector("mark")?.textContent).toBe("Grid");
  });

  it("should render the rows in view alone, however many there are", () => {
    const { field } = open();

    fireEvent.change(field, { target: { value: "models" } });
    fireEvent.click(screen.getByRole("option", { name: /^Models/ }));

    expect(screen.getAllByRole("option").length).toBeLessThan(30);
    expect(Number(screen.getAllByRole("option")[0]?.getAttribute("aria-setsize"))).toBeGreaterThan(2000);
  });

  it("should say which level it is on, with the way back", () => {
    const { field } = open("resolution");

    fireEvent.keyDown(field, { key: "Enter" });

    expect(screen.getByRole("combobox", { name: "Resolution" })).toBeDefined();
    expect(on()).toBe("1920 × 1080, 16:9, set now");
    expect(document.activeElement).toBe(field);

    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect((field as HTMLInputElement).value).toBe("resolution");
  });

  it("should have a text stand in the field of its level, all of it selected", () => {
    fillDocument({ id: "Speedo", text: "120 km/h" });

    const { field } = open("text");

    fireEvent.keyDown(field, { key: "Enter" });

    expect(field).toMatchObject({ value: "120 km/h", selectionStart: 0, selectionEnd: 8 });
  });

  it("should have only the level of a project's name take a name that is free to be anything, with its own quotes and dashes", () => {
    fillDocument({ id: "Speedo", text: "120 km/h" });

    const { field } = open("rename the project");

    expect(field.hasAttribute("data-free-name")).toBe(false);

    fireEvent.keyDown(field, { key: "Enter" });

    expect(field.hasAttribute("data-free-name")).toBe(true);

    fireEvent.keyDown(field, { key: "Escape" });
    fireEvent.change(field, { target: { value: "text" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(field).toHaveProperty("value", "120 km/h");
    expect(field.hasAttribute("data-free-name")).toBe(false);
  });

  it("should make room for what a level shows on the canvas, and be in the middle again after it", () => {
    useViewStore.getState().resizeStage({ x: 264, y: 40, width: 500, height: 600 });

    const { field, onAside } = open("background");

    expect(onAside).toHaveBeenLastCalledWith(null);

    fireEvent.keyDown(field, { key: "Enter" });

    expect(onAside).toHaveBeenLastCalledWith(ESide.LEFT);

    fireEvent.keyDown(field, { key: "Escape" });

    expect(onAside).toHaveBeenLastCalledWith(null);
  });

  it("should say that nothing is found, and what the keys do", () => {
    const { field } = open();

    fireEvent.change(field, { target: { value: "qwxz" } });

    expect(screen.getByText("Nothing is called “qwxz”.")).toBeDefined();
    expect(screen.queryByText("Enter")).toBeNull();

    fireEvent.keyDown(field, { key: "ArrowDown" });

    expect(screen.getByText("Open")).toBeDefined();
  });

  it("should wait for a shortcut in a field nothing can be typed in", () => {
    const { field } = open("shortcut undo");

    fireEvent.keyDown(field, { key: "Enter" });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(field).toMatchObject({ readOnly: true, placeholder: "Press a shortcut for Undo" });
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });
});
