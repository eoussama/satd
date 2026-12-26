import { act, fireEvent, render, screen } from "@testing-library/react";
import { Undo2 } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { addNewTextDraw } from "../../../core/commands/create.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import CommandButton from "./CommandButton.tsx";



describe("the command button", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be named after its command, and show the icon it is given", () => {
    render(<CommandButton command={ECommand.UNDO}><Undo2 data-testid="icon" /></CommandButton>);

    const button = screen.getByRole("button", { name: "Undo" });

    expect(button.contains(screen.getByTestId("icon"))).toBe(true);
  });

  it("should carry the id of its command", () => {
    render(<CommandButton command={ECommand.UNDO}><Undo2 /></CommandButton>);

    expect(screen.getByRole("button", { name: "Undo" }).dataset.command).toBe(ECommand.UNDO);
  });

  it("should be disabled while its command is not available, and still take the focus", () => {
    render(<CommandButton command={ECommand.UNDO}><Undo2 /></CommandButton>);

    const button = screen.getByRole("button", { name: "Undo" });

    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.tabIndex).toBe(0);
  });

  it("should be enabled as soon as its command is available", () => {
    render(<CommandButton command={ECommand.UNDO}><Undo2 /></CommandButton>);

    act(() => addNewTextDraw(ETextDrawKind.TEXT));

    expect(screen.getByRole("button", { name: "Undo" }).getAttribute("aria-disabled")).not.toBe("true");
  });

  it("should run its command when it is clicked", () => {
    render(<CommandButton command={ECommand.UNDO}><Undo2 /></CommandButton>);
    act(() => addNewTextDraw(ETextDrawKind.TEXT));

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(useDocumentStore.getState().history.present.state.textdraws).toEqual([]);
    expect(screen.getByRole("button", { name: "Undo" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("should run nothing when it is clicked while disabled", () => {
    render(<CommandButton command={ECommand.DELETE}><Undo2 /></CommandButton>);

    const { history } = useDocumentStore.getState();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(useDocumentStore.getState().history).toBe(history);
  });

  it("should show as pressed while what its command toggles is on", () => {
    render(<CommandButton command={ECommand.TOGGLE_LAYERS}><Undo2 /></CommandButton>);

    const button = screen.getByRole("button", { name: "Toggle layers panel" });

    expect(button.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(button);

    expect(useSettingsStore.getState().settings.panels[EPanel.LAYERS].collapsed).toBe(true);
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });

  it("should not show as pressed or not for a command that toggles nothing", () => {
    render(<CommandButton command={ECommand.UNDO}><Undo2 /></CommandButton>);

    expect(screen.getByRole("button", { name: "Undo" }).hasAttribute("aria-pressed")).toBe(false);
  });

  it("should be filled with the accent while its tool is on, when it is the button of a tool", () => {
    render(
      <>
        <CommandButton command={ECommand.HAND_TOOL} tool><Undo2 /></CommandButton>
        <CommandButton command={ECommand.TOGGLE_LAYERS}><Undo2 /></CommandButton>
      </>,
    );

    const tool = screen.getByRole("button", { name: "Hand tool" });
    const toggle = screen.getByRole("button", { name: "Toggle layers panel" });

    expect(tool.className).toContain("aria-pressed:bg-primary");
    expect(toggle.className).not.toContain("aria-pressed:bg-primary");
    expect(tool.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(tool);

    expect(tool.getAttribute("aria-pressed")).toBe("true");
  });

  it("should not say that what it toggles is on when it is told not to", () => {
    render(<CommandButton command={ECommand.TOGGLE_LAYERS} toggles={false}><Undo2 /></CommandButton>);

    expect(screen.getByRole("button", { name: "Toggle layers panel" }).hasAttribute("aria-pressed")).toBe(false);
  });

  it("should be the smaller button when asked", () => {
    render(
      <>
        <CommandButton command={ECommand.UNDO}><Undo2 /></CommandButton>
        <CommandButton command={ECommand.REDO} small><Undo2 /></CommandButton>
      </>,
    );

    expect(screen.getByRole("button", { name: "Undo" }).className).toContain("size-7");
    expect(screen.getByRole("button", { name: "Redo" }).className).toContain("size-6");
  });

  it("should say its title and its shortcut in a tooltip, when it takes the focus", async () => {
    vi.stubGlobal("navigator", { platform: "Win32" });
    render(<CommandButton command={ECommand.REDO}><Undo2 /></CommandButton>);

    expect(screen.queryByText("Ctrl+Shift+Z")).toBeNull();

    fireEvent.focus(screen.getByRole("button", { name: "Redo" }));

    expect((await screen.findByText("Ctrl+Shift+Z")).parentElement?.textContent).toBe("RedoCtrl+Shift+Z");
  });

  it("should say what its command would act on after its title", async () => {
    render(<CommandButton command={ECommand.UNDO}><Undo2 /></CommandButton>);
    act(() => addNewTextDraw(ETextDrawKind.TEXT));

    fireEvent.focus(screen.getByRole("button", { name: "Undo" }));

    expect(await screen.findByText("Undo Add text")).toBeDefined();
  });

  it("should say only its title for a command without a shortcut", async () => {
    render(<CommandButton command={ECommand.TOGGLE_SCOPE}><Undo2 /></CommandButton>);

    fireEvent.focus(screen.getByRole("button", { name: "Change scope" }));

    expect((await screen.findByText("Change scope")).querySelector("kbd")).toBeNull();
  });
});
