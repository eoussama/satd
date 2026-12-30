import { act, fireEvent, render, screen } from "@testing-library/react";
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

  it("should have what it is given in its header, before the button that collapses it", () => {
    render(<Panel panel={EPanel.PROPERTIES} actions={<button type="button">Copy</button>} />);

    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-label") ?? button.textContent)).toEqual(["Copy", "Toggle properties panel"]);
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

  it("should have that button in a narrow window alone when the top bar has one for it, which is where it is far away", () => {
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    render(
      <>
        <Panel panel={EPanel.LAYERS} bare />
        <Panel panel={EPanel.SHEET} />
      </>,
    );

    expect(screen.getByRole("button", { name: "Toggle layers panel" }).parentElement?.classList.contains("sm:hidden")).toBe(true);
    expect(screen.getByRole("button", { name: "Toggle text panel" }).parentElement?.classList.contains("sm:hidden")).toBe(false);
  });

  it("should hand the focus in it to the other button that toggles it when it collapses", () => {
    render(
      <>
        <CommandButton command={ECommand.TOGGLE_LAYERS}><PanelLeft /></CommandButton>
        <Panel panel={EPanel.LAYERS} />
      </>,
    );

    const [outside, inside] = screen.getAllByRole("button", { name: "Toggle layers panel" });

    inside?.focus();
    fireEvent.click(inside!);

    expect(screen.queryByRole("complementary", { name: "Layers" })).toBeNull();
    expect(document.activeElement).toBe(outside);
  });

  it("should hand the focus on from anywhere in it, however it collapses", () => {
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
