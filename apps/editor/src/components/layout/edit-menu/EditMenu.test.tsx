import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { addSprite } from "../../../test/pointer.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import EditMenu from "./EditMenu.tsx";



/**
 * @description
 * Render the Edit menu and open it
 */
function open(): void {
  render(<TooltipProvider><EditMenu /></TooltipProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
}

describe("the edit menu", () => {
  it("should be closed until its button is clicked", () => {
    render(<TooltipProvider><EditMenu /></TooltipProvider>);

    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("should select everything and nothing", () => {
    addSprite("a", 100, 100);
    addSprite("b", 200, 100);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: /^Select all/ }));

    expect(useDocumentStore.getState().selection).toEqual(["a", "b"]);

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /^Deselect all/ }));

    expect(useDocumentStore.getState().selection).toEqual([]);
  });

  it("should offer what can be done with the selected TextDraws", () => {
    addSprite("a", 100, 100);
    act(() => useDocumentStore.getState().select(["a"]));
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: /^Duplicate/ }));

    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
  });

  it("should have what the clipboard does first, then what selects, and then what changes the selected ones", () => {
    open();

    expect(screen.getAllByRole("menuitem").map(item => item.textContent?.replace(/(?<=[a-z…])(Ctrl|Shift|Alt|Del|Esc|Enter|F2).*$/, ""))).toEqual([
      "Cut",
      "Copy",
      "Paste",
      "Duplicate",
      "Repeat in a grid…",
      "Delete",
      "Select all",
      "Deselect all",
      "Find a layer",
      "Edit content",
      "Rename",
      "Group",
      "Ungroup",
      "Make a prefab",
      "Order",
      "Align",
      "Mirror",
      "Make per-player",
      "Hide",
      "Lock",
    ]);
  });
});
