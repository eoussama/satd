import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PANEL_DEFAULT_WIDTH } from "../../../core/consts/panel.const.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import Panel from "./Panel.tsx";



describe("the panel", () => {
  it("should be a region named after what it is, with its title as a heading", () => {
    render(
      <>
        <Panel panel={EPanel.LAYERS} />
        <Panel panel={EPanel.PROPERTIES} />
      </>,
    );

    const layers = screen.getByRole("complementary", { name: "Layers" });
    const properties = screen.getByRole("complementary", { name: "Properties" });

    expect(layers.querySelector("h2")?.textContent).toBe("Layers");
    expect(properties.querySelector("h2")?.textContent).toBe("Properties");
  });

  it("should be as wide as the settings say, and follow them", () => {
    render(<Panel panel={EPanel.LAYERS} />);

    const panel = screen.getByRole("complementary", { name: "Layers" });

    expect(panel.style.width).toBe(`${PANEL_DEFAULT_WIDTH}px`);

    act(() => useSettingsStore.getState().resizePanel(EPanel.LAYERS, 320));

    expect(panel.style.width).toBe("320px");
  });

  it("should show what it holds", () => {
    render(<Panel panel={EPanel.LAYERS}><p>Its content</p></Panel>);

    expect(screen.getByRole("complementary", { name: "Layers" }).contains(screen.getByText("Its content"))).toBe(true);
  });

  it("should have the edge that resizes it", () => {
    render(<Panel panel={EPanel.PROPERTIES} />);

    const panel = screen.getByRole("complementary", { name: "Properties" });

    expect(panel.contains(screen.getByRole("separator", { name: "Resize properties panel" }))).toBe(true);
  });

  it("should draw its border on the side of the stage", () => {
    render(
      <>
        <Panel panel={EPanel.LAYERS} />
        <Panel panel={EPanel.PROPERTIES} />
      </>,
    );

    expect(screen.getByRole("complementary", { name: "Layers" }).className).toContain("border-r");
    expect(screen.getByRole("complementary", { name: "Properties" }).className).toContain("border-l");
  });

  it("should collapse from the button in its header, and leave the other panel alone", () => {
    render(
      <>
        <Panel panel={EPanel.LAYERS} />
        <Panel panel={EPanel.PROPERTIES} />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Toggle layers panel" }));

    expect(useSettingsStore.getState().settings.panels.layers.collapsed).toBe(true);
    expect(screen.queryByRole("complementary", { name: "Layers" })).toBeNull();
    expect(screen.getByRole("complementary", { name: "Properties" })).toBeDefined();
  });

  it("should not be rendered while it is collapsed, and come back at the width it had", () => {
    useSettingsStore.getState().resizePanel(EPanel.LAYERS, 320);
    useSettingsStore.getState().togglePanel(EPanel.LAYERS);
    render(<Panel panel={EPanel.LAYERS}><p>Its content</p></Panel>);

    expect(screen.queryByRole("complementary")).toBeNull();
    expect(screen.queryByText("Its content")).toBeNull();

    act(() => useSettingsStore.getState().togglePanel(EPanel.LAYERS));

    expect(screen.getByRole("complementary", { name: "Layers" }).style.width).toBe("320px");
  });
});
