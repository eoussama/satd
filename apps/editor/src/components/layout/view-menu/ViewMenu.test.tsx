import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DEFAULT_VIEW_OPTIONS, GRID_SIZES } from "../../../core/consts/view.const.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ViewMenu from "./ViewMenu.tsx";



/**
 * @description
 * Render the view menu and open it
 */
function open(): void {
  render(<TooltipProvider><ViewMenu /></TooltipProvider>);
  fireEvent.click(screen.getByRole("button", { name: "View" }));
}

describe("the view menu", () => {
  it("should be a button of the top bar that says what it opens", () => {
    render(<TooltipProvider><ViewMenu /></TooltipProvider>);

    expect(screen.getByRole("button", { name: "View" }).getAttribute("aria-haspopup")).toBe("menu");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("should list the grid, the rulers and snapping, each checked while it is on", () => {
    open();

    const items = screen.getAllByRole("menuitemcheckbox");

    expect(items.map(item => item.textContent?.replace(/(Ctrl|Shift|⌘|⇧).*$/, ""))).toEqual(["Grid", "Rulers", "Snapping"]);
    expect(items.map(item => item.getAttribute("aria-checked"))).toEqual([
      String(DEFAULT_VIEW_OPTIONS.grid),
      String(DEFAULT_VIEW_OPTIONS.rulers),
      String(DEFAULT_VIEW_OPTIONS.snapping),
    ]);
  });

  it("should toggle an option from its item, and stay open for the next", () => {
    open();

    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: /Grid/ }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: /Rulers/ }));

    expect(useViewStore.getState().options).toMatchObject({ grid: true, rulers: false, snapping: true });
    expect(screen.getByRole("menuitemcheckbox", { name: /Grid/ }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("menuitemcheckbox", { name: /Rulers/ }).getAttribute("aria-checked")).toBe("false");
  });

  it("should offer the sizes of the grid in a menu of its own, with the one in use checked", () => {
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Grid size" }));

    const sizes = screen.getAllByRole("menuitemradio");

    expect(sizes.map(size => size.textContent)).toEqual(GRID_SIZES.map(size => size === 1 ? "1 unit" : `${size} units`));
    expect(sizes.filter(size => size.getAttribute("aria-checked") === "true").map(size => size.textContent)).toEqual(["10 units"]);
  });

  it("should set the size of the grid that is picked, and keep it in the settings", () => {
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Grid size" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "16 units" }));

    expect(useViewStore.getState().options.gridSize).toBe(16);
    expect(useSettingsStore.getState().settings.view.gridSize).toBe(16);
  });
});
