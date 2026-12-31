import { EAxis } from "@satd/snap";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DEFAULT_VIEW_OPTIONS, GRID_SIZES } from "../../../core/consts/view.const.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { layGuides, readPlaces } from "../../../test/guides.ts";
import { TEST_REPORT } from "../../../test/report.ts";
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

  it("should list what is shown over the canvas and the panels, each checked while it is on", () => {
    open();

    const items = screen.getAllByRole("menuitemcheckbox");

    expect(items.map(item => item.textContent?.replace(/(Ctrl|Shift|⌘|⇧).*$/, ""))).toEqual(["Grid", "Rulers", "Guides", "Snapping", "Side panel", "Properties", "Layers", "Text", "Pawn code"]);
    expect(items.map(item => item.getAttribute("aria-checked"))).toEqual([
      String(DEFAULT_VIEW_OPTIONS.grid),
      String(DEFAULT_VIEW_OPTIONS.rulers),
      String(DEFAULT_VIEW_OPTIONS.guides),
      String(DEFAULT_VIEW_OPTIONS.snapping),
      "true",
      "true",
      "true",
      "false",
      "false",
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

  it("should have a guide of either way made at a place that is typed, and all of them removed while there are any", () => {
    layGuides([EAxis.X, 320]);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Remove all guides" }));

    expect(readPlaces()).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "View" }));

    expect(screen.getByRole("menuitem", { name: "Remove all guides" }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("menuitem", { name: "New horizontal guide…" })).toBeDefined();
    expect(screen.getByRole("menuitem", { name: "New vertical guide…" })).toBeDefined();
  });

  it("should offer the sizes of the grid in a menu of its own, with the one in use checked", () => {
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Grid size" }));

    // The two views of the stage are picked the same way, in the menu the sizes are opened from.
    const sizes = screen.getAllByRole("menuitemradio").filter(item => /unit/.test(item.textContent ?? ""));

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

  describe("the two views", () => {
    /**
     * @description
     * Find the item of one of the two views
     *
     * @param name - What the view is called
     * @returns The item
     */
    function view(name: "Game" | "Outline"): HTMLElement {
      return screen.getByRole("menuitemradio", { name: new RegExp(`^${name}`) });
    }

    it("should list the game view and the outline view, with the shortcut that switches them", () => {
      open();

      expect(view("Game").textContent).toBe("Game");
      expect(view("Outline").textContent).toMatch(/^Outline(Shift\+O|⇧O)$/);
    });

    it("should have the outline view checked and the game view off while nothing is known of the game, and offer the way to its files", () => {
      open();

      expect(view("Outline").getAttribute("aria-checked")).toBe("true");
      expect(view("Game").getAttribute("aria-disabled")).toBe("true");

      fireEvent.click(screen.getByRole("menuitem", { name: "Game files" }));

      expect(useDialogStore.getState().settings).toBe(true);
      expect(useDialogStore.getState().section).toBe(ESettingsSection.GAME);
    });

    it("should have the game view checked once files of the game are known, and offer nothing more", () => {
      useGameStore.getState().take(TEST_REPORT);
      open();

      expect(view("Game").getAttribute("aria-checked")).toBe("true");
      expect(view("Game").getAttribute("aria-disabled")).not.toBe("true");
      expect(screen.queryByRole("menuitem", { name: "Game files" })).toBeNull();
    });

    it("should switch to the view that is picked, and keep it in the settings", () => {
      useGameStore.getState().take(TEST_REPORT);
      open();
      fireEvent.click(view("Outline"));

      expect(useViewStore.getState().options.outline).toBe(true);
      expect(useSettingsStore.getState().settings.view.outline).toBe(true);
      expect(view("Outline").getAttribute("aria-checked")).toBe("true");

      fireEvent.click(view("Game"));

      expect(useViewStore.getState().options.outline).toBe(false);
    });

    it("should leave the view as it is when the one that shows is picked again", () => {
      useGameStore.getState().take(TEST_REPORT);
      open();
      fireEvent.click(view("Game"));

      expect(useViewStore.getState().options.outline).toBe(false);
    });

    it("should say that the browser gives no WebGL2 when that is what the game view is missing", () => {
      useGameStore.getState().take(TEST_REPORT);
      useViewStore.getState().setWebgl(false);
      open();

      expect(view("Game").getAttribute("aria-disabled")).toBe("true");
      expect(screen.getByText("This browser gives no WebGL2")).toBeDefined();
      expect(screen.queryByRole("menuitem", { name: "Game files" })).toBeNull();
    });

    it("should say that the graphics card paints nothing for as long as the game view cannot show for that", () => {
      useGameStore.getState().take(TEST_REPORT);
      useViewStore.getState().setPainting(false);
      open();

      expect(view("Game").getAttribute("aria-disabled")).toBe("true");
      expect(screen.getByText("The graphics card paints nothing now")).toBeDefined();
    });
  });
});
