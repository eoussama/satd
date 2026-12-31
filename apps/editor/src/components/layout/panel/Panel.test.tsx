import { act, render, screen } from "@testing-library/react";
import { PanelRight } from "lucide-react";
import { describe, expect, it } from "vitest";

import { PANEL_DEFAULT_WIDTH } from "../../../core/consts/panel.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { ESheetTab } from "../../../core/enums/sheet-tab.enum.ts";
import { showSheet } from "../../../core/panel/sheet.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import SheetButton from "../../sheet/sheet-button/SheetButton.tsx";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import Panel from "./Panel.tsx";



/**
 * @description
 * Find the side panel
 *
 * @returns The panel, or null while it is closed
 */
function find(): HTMLElement | null {
  return document.querySelector<HTMLElement>("[data-panel=side]");
}

describe("the panel", () => {
  it("should be as wide as the settings say, and follow them", () => {
    render(<Panel panel={EPanel.SIDE}><p>Its content</p></Panel>);

    expect(find()?.style.width).toBe(`${PANEL_DEFAULT_WIDTH}px`);

    act(() => useSettingsStore.getState().resizePanel(EPanel.SIDE, 320));

    expect(find()?.style.width).toBe("320px");
  });

  it("should show what it holds", () => {
    render(<Panel panel={EPanel.SIDE}><p>Its content</p></Panel>);

    expect(find()?.contains(screen.getByText("Its content"))).toBe(true);
  });

  it("should hand the focus on to the button that toggles it, from anywhere in it and however it closes", () => {
    render(
      <>
        <CommandButton command={ECommand.TOGGLE_SIDE}><PanelRight /></CommandButton>
        <Panel panel={EPanel.SIDE}><input /></Panel>
      </>,
    );

    screen.getByRole("textbox").focus();
    act(() => useSettingsStore.getState().togglePanel(EPanel.SIDE));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Toggle side panel" }));
  });

  it("should hand it to the button of the code from either tab of the panel of the text, each of which has a command of its own", () => {
    render(
      <TooltipProvider>
        <SheetButton />
        <Panel panel={EPanel.SHEET}><input /></Panel>
      </TooltipProvider>,
    );

    for (const tab of Object.values(ESheetTab)) {
      act(() => showSheet(tab));
      screen.getByRole("textbox").focus();
      act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Code" }));
    }
  });

  it("should give the keys to the canvas from a field of code in it, as from any field that is left", () => {
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));
    render(
      <>
        <CommandButton command={ECommand.TOGGLE_SHEET}><PanelRight /></CommandButton>
        <div data-slot="canvas" tabIndex={0} />
        <Panel panel={EPanel.SHEET}><textarea data-slot="sheet-place" /></Panel>
      </>,
    );

    screen.getByRole("textbox").focus();
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

    expect(document.activeElement).toBe(document.querySelector("[data-slot=canvas]"));
  });

  it("should leave the focus where it is when it closes without it, or when the other panel does", () => {
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));
    render(
      <>
        <CommandButton command={ECommand.TOGGLE_SIDE}><PanelRight /></CommandButton>
        <Panel panel={EPanel.SHEET}><input aria-label="Text" /></Panel>
        <Panel panel={EPanel.SIDE}><input aria-label="Side" /></Panel>
      </>,
    );

    screen.getByRole("textbox", { name: "Text" }).focus();
    act(() => useSettingsStore.getState().togglePanel(EPanel.SIDE));

    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Text" }));

    act(() => useSettingsStore.getState().togglePanel(EPanel.SIDE));
    screen.getByRole("textbox", { name: "Side" }).focus();
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Side" }));
  });

  it("should not be rendered while it is closed, and come back at the width it had", () => {
    useSettingsStore.getState().resizePanel(EPanel.SIDE, 320);
    useSettingsStore.getState().togglePanel(EPanel.SIDE);
    render(<Panel panel={EPanel.SIDE}><p>Its content</p></Panel>);

    expect(find()).toBeNull();
    expect(screen.queryByText("Its content")).toBeNull();

    act(() => useSettingsStore.getState().togglePanel(EPanel.SIDE));

    expect(find()?.style.width).toBe("320px");
  });
});
