import type { JSX } from "react";

import { undoLabel } from "@satd/history";
import { createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { TOGGLE_FIELDS } from "../../../core/consts/fields.const.ts";
import { addTextDraw } from "../../../core/document/document.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import ToggleProperty from "./ToggleProperty.tsx";



/**
 * @description
 * The switch of the box of what is selected, as the properties panel renders it
 *
 * @returns The rendered switch
 */
function Selected(): JSX.Element {
  const textdraws = useDocumentStore(state => state.history.present.state.textdraws);
  const selection = useDocumentStore(state => state.selection);

  return <ToggleProperty textdraws={textdraws.filter(textdraw => selection.includes(textdraw.id))} field={TOGGLE_FIELDS.useBox} />;
}

/**
 * @description
 * Render the switch of the box for a selection
 *
 * @param ids - The ids of the TextDraws to select
 * @returns The switch
 */
function toggle(ids: ReadonlyArray<string>): HTMLElement {
  act(() => useDocumentStore.getState().select(ids));
  render(<Selected />);

  return screen.getByRole("switch", { name: "Use box" });
}

/**
 * @description
 * Read whether each TextDraw of the store's document has its box on
 *
 * @returns What each has, in the order of the document
 */
function boxes(): Array<boolean> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.useBox);
}

describe("the toggle property", () => {
  beforeEach(() => {
    for (const [id, useBox] of [["a", false], ["b", true], ["c", true]] as const) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, useBox })));
    }
  });

  it("should be off when what it is for is off, and on when it is on", () => {
    const off = toggle(["a"]);

    expect(off.getAttribute("aria-checked")).toBe("false");

    act(() => useDocumentStore.getState().select(["b", "c"]));

    expect(off.getAttribute("aria-checked")).toBe("true");
  });

  it("should turn it on for every selected TextDraw at a click, as one step named after the change, and off at the next", () => {
    const control = toggle(["a"]);
    const before = useDocumentStore.getState().history.past.length;

    fireEvent.click(control);

    expect(boxes()).toEqual([true, true, true]);
    expect(useDocumentStore.getState().history.past).toHaveLength(before + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Toggle box");
    expect(control.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(control);

    expect(boxes()).toEqual([false, true, true]);
  });

  it("should say Mixed and show off when it is on for some and off for others", () => {
    const control = toggle(["a", "b"]);

    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText("Mixed")).toBeDefined();
  });

  it("should turn it on for all of them at a click when they differ", () => {
    fireEvent.click(toggle(["a", "b"]));

    expect(boxes()).toEqual([true, true, true]);
    expect(screen.queryByText("Mixed")).toBeNull();
  });

  it("should not say Mixed when they agree", () => {
    toggle(["b", "c"]);

    expect(screen.queryByText("Mixed")).toBeNull();
  });
});
