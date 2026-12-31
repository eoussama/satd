import { undoLabel } from "@satd/history";
import { EAxis } from "@satd/snap";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { SELECTION_PART } from "../../../core/consts/part.const.ts";
import { runCommand } from "../../../core/commands/command.helper.ts";
import { GUIDE_LIMIT } from "../../../core/consts/guide.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useGuideStore } from "../../../state/guide.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { layGuides, readPlaces } from "../../../test/guides.ts";
import { countSteps } from "../../../test/menu.ts";
import PropertiesPanel from "../../layout/properties-panel/PropertiesPanel.tsx";
import { TooltipProvider } from "../../ui/tooltip.tsx";



/**
 * @description
 * Find the field of where the guide is
 *
 * @param axis - The letter of its axis, that of an upright one unless given
 * @returns The field
 */
function field(axis: string = "X"): HTMLInputElement {
  return screen.getByRole("spinbutton", { name: `Position ${axis}` });
}

describe("the properties of a guide", () => {
  beforeAll(async () => void await SELECTION_PART.load());

  beforeEach(() => {
    layGuides([EAxis.X, 320], [EAxis.Y, 100]);
    render(<TooltipProvider><PropertiesPanel /></TooltipProvider>);
    act(() => useGuideStore.getState().select("x320"));
  });

  it("should show in the panel in the place of the document, and say which way it runs and where it is", () => {
    expect(screen.getByRole("group", { name: "Properties of the guide" })).toBeDefined();
    expect(screen.getByText("Vertical guide")).toBeDefined();
    expect(field().value).toBe("320");
    expect(screen.queryByRole("region", { name: "Document" })).toBeNull();

    act(() => useGuideStore.getState().select("y100"));

    expect(screen.getByText("Horizontal guide")).toBeDefined();
    expect(field("Y").value).toBe("100");

    act(() => useGuideStore.getState().select(null));

    expect(screen.getByRole("group", { name: "Properties of the document" })).toBeDefined();
  });

  it("should move it to the number that is typed, as one step, and not beyond how far one can be", () => {
    fireEvent.change(field(), { target: { value: "12.5" } });
    fireEvent.keyDown(field(), { key: "Enter" });

    expect(readPlaces()).toEqual(["x 12.5", "y 100"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Move guide");
    expect(countSteps()).toBe(2);

    fireEvent.change(field(), { target: { value: "1e9" } });
    fireEvent.change(field(), { target: { value: "100000000" } });
    fireEvent.keyDown(field(), { key: "Enter" });

    expect(readPlaces()).toEqual([`x ${GUIDE_LIMIT}`, "y 100"]);
  });

  it("should step it with the arrow keys, a run of them as one step", () => {
    fireEvent.keyDown(field(), { key: "ArrowUp" });
    fireEvent.keyDown(field(), { key: "ArrowUp", shiftKey: true });
    fireEvent.keyDown(field(), { key: "ArrowDown", altKey: true });

    expect(readPlaces()).toEqual(["x 330.9", "y 100"]);
    expect(countSteps()).toBe(2);
  });

  it("should scrub it by its letter, as one step, and put it back when that is given up", () => {
    const label = screen.getByText("X");

    fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(label, { pointerId: 1, clientX: 110 });
    fireEvent.pointerMove(label, { pointerId: 1, clientX: 130 });
    fireEvent.pointerUp(label, { pointerId: 1, clientX: 130 });

    expect(readPlaces()).toEqual(["x 350", "y 100"]);
    expect(countSteps()).toBe(2);

    fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(label, { pointerId: 1, clientX: 130 });
    fireEvent.pointerCancel(label, { pointerId: 1 });

    expect(readPlaces()).toEqual(["x 350", "y 100"]);
    expect(countSteps()).toBe(2);
  });

  it("should go along while it is dragged on the canvas, and show where it is again when that is given up", () => {
    act(() => {
      useToolStore.getState().hold(useDocumentStore.getState());
      useGuideStore.getState().show({ id: "x320", axis: EAxis.X, position: 333, isLost: false, pointer: { x: 0, y: 0 } });
    });

    expect(field().value).toBe("333");

    act(() => {
      useGuideStore.getState().show(null);
      useToolStore.getState().hold(null);
    });

    expect(field().value).toBe("320");
  });

  it("should take the caret as the number is asked for", () => {
    act(() => void runCommand(ECommand.EDIT_CONTENT));

    expect(document.activeElement).toBe(field());
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 3]);
  });

  it("should delete it with the button, and leave the focus in the panel", () => {
    const button = screen.getByRole("button", { name: "Delete" });

    button.focus();
    fireEvent.click(button);

    expect(readPlaces()).toEqual(["y 100"]);
    expect(document.activeElement).toBe(screen.getByRole("group", { name: "Properties of the document" }));
  });
});
