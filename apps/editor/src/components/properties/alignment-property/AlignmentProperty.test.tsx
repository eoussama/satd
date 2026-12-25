import type { JSX } from "react";

import { undoLabel } from "@satd/history";
import { createTextDraw, EAlignment } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import AlignmentProperty from "./AlignmentProperty.tsx";



/**
 * @description
 * The alignment of what is selected, as the properties panel renders it
 *
 * @returns The rendered buttons
 */
function Selected(): JSX.Element {
  const textdraws = useDocumentStore(state => state.history.present.state.textdraws);
  const selection = useDocumentStore(state => state.selection);

  return <TooltipProvider delay={0}><AlignmentProperty textdraws={textdraws.filter(textdraw => selection.includes(textdraw.id))} /></TooltipProvider>;
}

/**
 * @description
 * Render the alignment for a selection
 *
 * @param ids - The ids of the TextDraws to select
 */
function buttons(ids: ReadonlyArray<string>): void {
  act(() => useDocumentStore.getState().select(ids));
  render(<Selected />);
}

/**
 * @description
 * Read which sides are pressed
 *
 * @returns The name of each pressed button
 */
function pressed(): Array<string | null> {
  return screen.getAllByRole("button").filter(button => button.getAttribute("aria-pressed") === "true").map(button => button.getAttribute("aria-label"));
}

/**
 * @description
 * Read the alignment of each TextDraw of the store's document
 *
 * @returns The alignments, in the order of the document
 */
function alignments(): Array<number> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.alignment);
}

describe("the alignment property", () => {
  beforeEach(() => {
    for (const [id, alignment] of [["a", EAlignment.LEFT], ["b", EAlignment.LEFT], ["c", EAlignment.RIGHT]] as const) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, alignment })));
    }
  });

  it("should offer the three sides, under one name", () => {
    buttons(["a"]);

    expect(screen.getByRole("group", { name: "Alignment" })).toBeDefined();
    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-label"))).toEqual(["Left", "Center", "Right"]);
  });

  it("should press the side the selected TextDraws are aligned to", () => {
    buttons(["a", "b"]);

    expect(pressed()).toEqual(["Left"]);

    act(() => useDocumentStore.getState().select(["c"]));

    expect(pressed()).toEqual(["Right"]);
  });

  it("should press no side when they differ", () => {
    buttons(["a", "c"]);

    expect(pressed()).toEqual([]);
  });

  it("should align every selected TextDraw to the side that is clicked, as one step", () => {
    buttons(["a", "c"]);

    const before = useDocumentStore.getState().history.past.length;

    fireEvent.click(screen.getByRole("button", { name: "Center" }));

    expect(alignments()).toEqual([EAlignment.CENTER, EAlignment.LEFT, EAlignment.CENTER]);
    expect(useDocumentStore.getState().history.past).toHaveLength(before + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Align");
    expect(pressed()).toEqual(["Center"]);
  });

  it("should change nothing when the pressed side is clicked, and keep it pressed", () => {
    buttons(["a"]);

    const { history } = useDocumentStore.getState();

    fireEvent.click(screen.getByRole("button", { name: "Left" }));

    expect(useDocumentStore.getState().history).toBe(history);
    expect(pressed()).toEqual(["Left"]);
  });

  it("should name each side in a tooltip", async () => {
    buttons(["a"]);
    fireEvent.focus(screen.getByRole("button", { name: "Right" }));

    expect(await screen.findByText("Align right")).toBeDefined();
  });
});
