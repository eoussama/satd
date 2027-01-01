import type { ICanvasSettings } from "../../../core/types/settings.type.ts";

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SNAP_THRESHOLD_MAX } from "../../../core/consts/settings.const.ts";
import { DEFAULT_VIEW_OPTIONS } from "../../../core/consts/view.const.ts";
import { EAlignTarget } from "../../../core/enums/align-target.enum.ts";
import { ERulerUnit } from "../../../core/enums/ruler-unit.enum.ts";
import { EWheelAction } from "../../../core/enums/wheel-action.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { pickOption } from "../../../test/select.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import CanvasSettings from "./CanvasSettings.tsx";



/**
 * @description
 * Render the canvas section
 */
function mount(): void {
  render(
    <TooltipProvider>
      <CanvasSettings />
    </TooltipProvider>,
  );
}

/**
 * @description
 * Type a number in a field of the section, and press Enter
 *
 * @param name - What the field is called
 * @param value - What to type
 */
function type(name: string, value: string): void {
  const field = screen.getByRole("spinbutton", { name });

  fireEvent.change(field, { target: { value } });
  fireEvent.keyDown(field, { key: "Enter" });
}

/**
 * @description
 * Read how the canvas behaves, as the settings have it
 *
 * @returns The settings of the canvas
 */
function canvas(): ICanvasSettings {
  return useSettingsStore.getState().settings.canvas;
}

describe("the canvas section of the settings", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should group its settings under what they are about", () => {
    mount();

    expect(screen.getAllByRole("region").map(group => group.getAttribute("aria-labelledby") === null ? "" : within(group).getByRole("heading").textContent)).toEqual(["Grid", "Snapping", "Moving", "Rulers and guides", "Wheel"]);
  });

  it("should show the settings as they are", () => {
    mount();

    expect(screen.getByRole("switch", { name: "Show the grid" }).getAttribute("aria-checked")).toBe(String(DEFAULT_VIEW_OPTIONS.grid));
    expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Grid size" }).value).toBe("10");
    expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Snapping distance" }).value).toBe("6");
    expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Nudge" }).value).toBe("1");
    expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Big nudge" }).value).toBe("10");
    expect(screen.getByRole("combobox", { name: "Ruler units" }).textContent).toBe("Canvas units");
    expect(screen.getByRole("combobox", { name: "Mouse wheel" }).textContent).toBe("Pans");
  });

  it("should toggle the grid, the rulers and snapping as the view options, at once", () => {
    mount();
    fireEvent.click(screen.getByRole("switch", { name: "Show the grid" }));
    fireEvent.click(screen.getByRole("switch", { name: "Show the rulers" }));
    fireEvent.click(screen.getByRole("switch", { name: "Snapping" }));

    expect(useViewStore.getState().options).toEqual({ ...DEFAULT_VIEW_OPTIONS, grid: !DEFAULT_VIEW_OPTIONS.grid, rulers: !DEFAULT_VIEW_OPTIONS.rulers, snapping: !DEFAULT_VIEW_OPTIONS.snapping });
    expect(useSettingsStore.getState().settings.view).toEqual(useViewStore.getState().options);
  });

  it("should follow a view option that is toggled elsewhere", () => {
    mount();
    act(() => useViewStore.getState().toggleOption("grid"));

    expect(screen.getByRole("switch", { name: "Show the grid" }).getAttribute("aria-checked")).toBe(String(!DEFAULT_VIEW_OPTIONS.grid));
  });

  it("should set the size of the grid", () => {
    mount();
    type("Grid size", "16");

    expect(useViewStore.getState().options.gridSize).toBe(16);
  });

  it("should set the distance things snap from, within its limits", () => {
    mount();
    type("Snapping distance", "12");

    expect(canvas().snapThreshold).toBe(12);

    type("Snapping distance", "400");

    expect(canvas().snapThreshold).toBe(SNAP_THRESHOLD_MAX);
  });

  it("should turn what things snap to on and off, each by itself", () => {
    mount();
    fireEvent.click(screen.getByRole("switch", { name: "Snap to the grid" }));
    fireEvent.click(screen.getByRole("switch", { name: "Snap to TextDraws" }));

    expect(canvas().snapTargets).toEqual({ guides: true, grid: false, screen: true, textdraws: false });

    fireEvent.click(screen.getByRole("switch", { name: "Snap to the grid" }));

    expect(canvas().snapTargets).toEqual({ guides: true, grid: true, screen: true, textdraws: false });
  });

  it("should set how far the arrow keys move, in parts of a unit as well", () => {
    mount();
    type("Nudge", "0.5");
    type("Big nudge", "8");

    expect(canvas()).toMatchObject({ nudge: 0.5, bigNudge: 8 });
  });

  it("should turn the rounding of positions off, and set its step", () => {
    mount();
    fireEvent.click(screen.getByRole("switch", { name: "Round positions" }));
    type("Rounding step", "0.25");

    expect(canvas()).toMatchObject({ round: false, roundStep: 0.25 });
  });

  it("should have several TextDraws aligned to the screen", () => {
    mount();
    pickOption("Align to", "Screen");

    expect(canvas().alignTo).toBe(EAlignTarget.SCREEN);
  });

  it("should have the rulers count in the pixels of the screen", () => {
    mount();
    pickOption("Ruler units", "Screen pixels");

    expect(canvas().rulerUnit).toBe(ERulerUnit.PIXELS);
  });

  it("should have the wheel zoom", () => {
    mount();
    pickOption("Mouse wheel", "Zooms");

    expect(canvas().wheel).toBe(EWheelAction.ZOOM);
  });

  it("should name the key that makes the wheel zoom on the platform", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    mount();

    expect(screen.getByText(/It always zooms with Command held/)).toBeDefined();
  });
});
