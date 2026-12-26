import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH, PANEL_RESIZE_STEP } from "../../../core/consts/panel.const.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import PanelResizer from "./PanelResizer.tsx";



describe("the panel resizer", () => {
  beforeEach(() => {
    vi.stubGlobal("innerWidth", 1920);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be a separator named after its panel, that takes the focus", () => {
    render(<PanelResizer panel={EPanel.LAYERS} />);

    const edge = screen.getByRole("separator", { name: "Resize layers panel" });

    expect(edge.getAttribute("aria-orientation")).toBe("vertical");
    expect(edge.tabIndex).toBe(0);
  });

  it("should tell how wide its panel is, between the narrowest and the widest it can be", () => {
    render(<PanelResizer panel={EPanel.PROPERTIES} />);

    const edge = screen.getByRole("separator", { name: "Resize properties panel" });

    expect(edge.getAttribute("aria-valuenow")).toBe(String(PANEL_DEFAULT_WIDTH));
    expect(edge.getAttribute("aria-valuemin")).toBe(String(PANEL_MIN_WIDTH));
    expect(edge.getAttribute("aria-valuemax")).toBe(String(PANEL_MAX_WIDTH));

    act(() => useSettingsStore.getState().resizePanel(EPanel.PROPERTIES, 320));

    expect(edge.getAttribute("aria-valuenow")).toBe("320");
  });

  it("should lie over the edge of its panel that is toward the stage", () => {
    render(
      <>
        <PanelResizer panel={EPanel.LAYERS} />
        <PanelResizer panel={EPanel.PROPERTIES} />
      </>,
    );

    expect(screen.getByRole("separator", { name: "Resize layers panel" }).className).toContain("-right-1");
    expect(screen.getByRole("separator", { name: "Resize properties panel" }).className).toContain("-left-1");
  });

  it("should resize its panel as it is dragged, and show that it is being dragged", () => {
    render(<PanelResizer panel={EPanel.LAYERS} />);

    const edge = screen.getByRole("separator");

    expect(edge.hasAttribute("data-dragging")).toBe(false);

    fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 248 });
    fireEvent.pointerMove(edge, { pointerId: 1, clientX: 320 });

    expect(edge.hasAttribute("data-dragging")).toBe(true);
    expect(useSettingsStore.getState().settings.panels.layers.width).toBe(PANEL_DEFAULT_WIDTH + 72);
    expect(edge.getAttribute("aria-valuenow")).toBe(String(PANEL_DEFAULT_WIDTH + 72));

    fireEvent.pointerUp(edge, { pointerId: 1, clientX: 320 });

    expect(edge.hasAttribute("data-dragging")).toBe(false);
  });

  it("should resize its panel with the arrow keys", () => {
    render(<PanelResizer panel={EPanel.LAYERS} />);

    fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });

    expect(useSettingsStore.getState().settings.panels.layers.width).toBe(PANEL_DEFAULT_WIDTH + PANEL_RESIZE_STEP);
  });

  it("should say in a tooltip how it is used, when it takes the focus", async () => {
    render(<PanelResizer panel={EPanel.LAYERS} />);

    expect(screen.queryByText("Drag or use the arrow keys to resize, double-click or press Enter to reset")).toBeNull();

    fireEvent.focus(screen.getByRole("separator"));

    expect(await screen.findByText("Drag or use the arrow keys to resize, double-click or press Enter to reset")).toBeDefined();
  });

  it("should give its panel its default width back on a double click", () => {
    useSettingsStore.getState().resizePanel(EPanel.LAYERS, 400);
    render(<PanelResizer panel={EPanel.LAYERS} />);

    fireEvent.doubleClick(screen.getByRole("separator"));

    expect(useSettingsStore.getState().settings.panels.layers.width).toBe(PANEL_DEFAULT_WIDTH);
  });
});
