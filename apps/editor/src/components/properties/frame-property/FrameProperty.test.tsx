import type { TFrameKey } from "../../../core/types/frame-field.type.ts";

import { undoLabel } from "@satd/history";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { FRAME_FIELDS } from "../../../core/consts/frame-fields.const.ts";
import { selectUnits, toGroupUnit } from "../../../core/group/unit.helper.ts";
import { shiftTextDraws } from "../../../core/move/move.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { editNest } from "../../../test/groups.ts";
import { readTextDraws } from "../../../test/selection.tsx";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import FrameProperty from "./FrameProperty.tsx";



/**
 * @description
 * Render the field of one of the numbers of the frame around what is selected
 *
 * @param part - Which number
 * @returns The field
 */
function field(part: TFrameKey): HTMLInputElement {
  render(<TooltipProvider><FrameProperty part={part} /></TooltipProvider>);

  return screen.getByLabelText<HTMLInputElement>(FRAME_FIELDS[part].title);
}

/**
 * @description
 * Read where the TextDraws are across the canvas, and how wide
 *
 * @returns The x and the width of each
 */
function across(): Array<readonly [x: number, width: number]> {
  return readTextDraws().map(({ position, textSize }) => [position.x, textSize.x]);
}

describe("the numbers of the frame around a group", () => {
  // The group is from 100 to 250 across and from 100 to 150 down.
  beforeEach(() => {
    useViewStore.getState().setScreen({ width: 640, height: 448 });
    editNest("a", { Card: ["b", "c"] });
    act(() => selectUnits([toGroupUnit("Card")]));
  });

  it.each<[TFrameKey, string]>([["x", "100"], ["y", "100"], ["width", "150"], ["height", "50"]])("should say its %s", (part, value) => {
    expect(field(part).value).toBe(value);
  });

  it("should move all of it to what is typed, as one step", () => {
    const input = field("x");

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "40" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(across()).toEqual([[0, 50], [40, 50], [140, 50]]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Move");
    expect(useDocumentStore.getState().history.past).toHaveLength(1);
  });

  it("should scale all of it to what is typed", () => {
    const input = field("width");

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "300" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(across()).toEqual([[0, 50], [100, 100], [300, 100]]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Resize");
  });

  it("should be stepped with the arrow keys, a burst of them as one step", () => {
    const input = field("x");

    act(() => input.focus());
    fireEvent.keyDown(input, { key: "ArrowUp" });
    fireEvent.keyDown(input, { key: "ArrowUp", repeat: true });

    expect(across().slice(1)).toEqual([[102, 50], [202, 50]]);
    expect(useDocumentStore.getState().history.past).toHaveLength(1);
  });

  it("should go along with a drag on the canvas without a render", () => {
    const input = field("x");

    useToolStore.getState().hold(useDocumentStore.getState());
    useDocumentStore.getState().beginGesture("Move");
    useDocumentStore.getState().updateGesture(document => shiftTextDraws(document, ["b", "c"], { x: 7, y: 0 }));

    expect(input.value).toBe("107");

    act(() => {
      useDocumentStore.getState().cancelGesture();
      useToolStore.getState().hold(null);
    });

    expect(input.value).toBe("100");
  });
});
