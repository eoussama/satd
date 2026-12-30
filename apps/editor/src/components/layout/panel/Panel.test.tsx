import { act, render, screen } from "@testing-library/react";
import { PanelLeft } from "lucide-react";
import { describe, expect, it } from "vitest";

import { PANEL_DEFAULT_WIDTH } from "../../../core/consts/panel.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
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

  it("should have what it is given at the end of its header, and no button of its own", () => {
    render(<Panel panel={EPanel.PROPERTIES} actions={<button type="button">Copy</button>} />);

    expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Copy"]);
  });

  it("should show what it is given in its header in place of its title, which is still its heading", () => {
    render(<Panel panel={EPanel.LAYERS} header={<p>Tabs</p>} />);

    const heading = screen.getByRole("heading", { level: 2, name: "Layers" });

    expect(heading.classList.contains("sr-only")).toBe(true);
    expect(heading.parentElement?.contains(screen.getByText("Tabs"))).toBe(true);
  });

  it("should show what it holds", () => {
    render(<Panel panel={EPanel.LAYERS}><p>Its content</p></Panel>);

    expect(screen.getByRole("complementary", { name: "Layers" }).contains(screen.getByText("Its content"))).toBe(true);
  });

  it("should be no stop of the Tab key where it scrolls, which Firefox makes of it unless it is told not to", () => {
    render(<Panel panel={EPanel.LAYERS}><p>Its content</p></Panel>);

    expect(screen.getByText("Its content").parentElement!.getAttribute("tabindex")).toBe("-1");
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

  it("should hand the focus on to the button that toggles it, from anywhere in it and however it collapses", () => {
    render(
      <>
        <CommandButton command={ECommand.TOGGLE_LAYERS}><PanelLeft /></CommandButton>
        <Panel panel={EPanel.LAYERS} />
      </>,
    );

    screen.getByRole("separator", { name: "Resize layers panel" }).focus();
    act(() => useSettingsStore.getState().togglePanel(EPanel.LAYERS));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Toggle layers panel" }));
  });

  it("should give the keys to the canvas from a field of code in it, as from any field that is left", () => {
    render(
      <>
        <CommandButton command={ECommand.TOGGLE_LAYERS}><PanelLeft /></CommandButton>
        <div data-slot="canvas" tabIndex={0} />
        <Panel panel={EPanel.LAYERS}><textarea data-slot="sheet-place" /></Panel>
      </>,
    );

    screen.getByRole("textbox").focus();
    act(() => useSettingsStore.getState().togglePanel(EPanel.LAYERS));

    expect(document.activeElement).toBe(document.querySelector("[data-slot=canvas]"));
  });

  it("should leave the focus where it is when it collapses without it, or when another panel does", () => {
    render(
      <>
        <CommandButton command={ECommand.TOGGLE_LAYERS}><PanelLeft /></CommandButton>
        <Panel panel={EPanel.LAYERS} />
        <Panel panel={EPanel.PROPERTIES} />
      </>,
    );

    const edge = screen.getByRole("separator", { name: "Resize properties panel" });

    edge.focus();
    act(() => useSettingsStore.getState().togglePanel(EPanel.LAYERS));

    expect(document.activeElement).toBe(edge);

    act(() => useSettingsStore.getState().togglePanel(EPanel.LAYERS));
    screen.getByRole("separator", { name: "Resize layers panel" }).focus();
    act(() => useSettingsStore.getState().togglePanel(EPanel.PROPERTIES));

    expect(document.activeElement).toBe(screen.getByRole("separator", { name: "Resize layers panel" }));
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
