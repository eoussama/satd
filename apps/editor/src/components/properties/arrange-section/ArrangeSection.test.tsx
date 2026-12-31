import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { EAlignTarget } from "../../../core/enums/align-target.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { addSprite } from "../../../test/pointer.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ArrangeSection from "./ArrangeSection.tsx";



/**
 * @description
 * Read where each TextDraw is across the screen
 *
 * @returns The positions, in the order of the document
 */
function across(): Array<number> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.position.x);
}

/**
 * @description
 * Pick what the selected TextDraws are aligned and spaced out to
 *
 * @param name - What it is called
 */
function pickTarget(name: string): void {
  fireEvent.click(screen.getByRole("combobox", { name: "Align and space out" }));

  const option = screen.getByRole("option", { name });

  fireEvent.pointerDown(option);
  fireEvent.mouseDown(option);
  fireEvent.pointerUp(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
}

describe("the arrange section", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 640, height: 448 } });
    addSprite("a", 100, 100);
    addSprite("b", 200, 150);
    addSprite("c", 400, 200);
    useDocumentStore.getState().select(["a", "b", "c"]);
    render(<TooltipProvider><ArrangeSection /></TooltipProvider>);
  });

  it("should have a button for every way to arrange, under the name of its command, those that belong together in one box", () => {
    const groups = [...screen.getByRole("region", { name: "Arrange" }).querySelectorAll<HTMLElement>("[data-slot='arrange-group']")];

    expect(groups.map(group => within(group).getAllByRole("button").map(button => button.getAttribute("aria-label")))).toEqual([
      ["Align left", "Align center", "Align right"],
      ["Align top", "Align middle", "Align bottom"],
      ["Bring to front", "Bring forward", "Send backward", "Send to back"],
      ["Space out horizontally", "Space out vertically"],
      ["Mirror horizontally", "Mirror vertically"],
    ]);
  });

  it("should have each row under a name, as every other section does", () => {
    const rows = [...document.querySelectorAll("[data-slot='property-row']")].map(row => row.firstElementChild?.textContent);

    expect(rows).toEqual(["Align", "Order", "Space out"]);
    expect(screen.getByText("Mirror")).toBeDefined();
  });

  it("should call what mirrors and what spaces out by the word that stands before it", () => {
    expect(screen.getAllByRole("button", { name: /^Space out / })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: /^Mirror / })).toHaveLength(2);
  });

  it("should align to each other, and to the screen once that is picked in its heading", () => {
    fireEvent.click(screen.getByRole("button", { name: "Align left" }));

    expect(across()).toEqual([100, 100, 100]);
    expect(screen.getByRole("combobox", { name: "Align and space out" }).textContent).toBe("to each other");

    pickTarget("to the screen");

    expect(useSettingsStore.getState().settings.canvas.alignTo).toBe(EAlignTarget.SCREEN);
    expect(screen.getByRole("combobox", { name: "Align and space out" }).textContent).toBe("to the screen");

    fireEvent.click(screen.getByRole("button", { name: "Align left" }));

    expect(across()).toEqual([0, 0, 0]);

    pickTarget("to each other");

    expect(useSettingsStore.getState().settings.canvas.alignTo).toBe(EAlignTarget.SELECTION);
  });

  it("should have distributing disabled while two are selected, which are spread already", () => {
    expect(screen.getByRole("button", { name: "Space out horizontally" }).getAttribute("aria-disabled")).not.toBe("true");

    act(() => useDocumentStore.getState().select(["a", "b"]));

    expect(screen.getByRole("button", { name: "Space out horizontally" }).getAttribute("aria-disabled")).toBe("true");
  });
});
