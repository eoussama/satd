import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { COMMANDS } from "../../../core/consts/commands.const.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../../../core/consts/settings.const.ts";
import { EAnswer } from "../../../core/enums/answer.enum.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EConfirmation } from "../../../core/enums/confirmation.enum.ts";
import { useAppStore } from "../../../state/app.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ShortcutsSettings from "./ShortcutsSettings.tsx";



/**
 * @description
 * Render the shortcuts section
 */
function mount(): void {
  render(
    <TooltipProvider>
      <ShortcutsSettings />
    </TooltipProvider>,
  );
}

/**
 * @description
 * List what the commands the section shows are called
 *
 * @returns What each row says first, in order
 */
function listed(): Array<string> {
  return screen.getAllByRole("listitem").map(row => row.querySelector("span")?.textContent ?? "");
}

describe("the shortcuts section of the settings", () => {
  it("should list every command of the editor, under the name of its group", () => {
    mount();

    expect(listed()).toEqual(COMMANDS.filter(command => command.id !== ECommand.INSTALL).map(command => command.title));
    expect(within(screen.getByRole("region", { name: "Edit" })).getByText("Undo")).toBeDefined();
    expect(within(screen.getByRole("region", { name: "View" })).getByText("Zoom in")).toBeDefined();
  });

  it("should be there with more than fits in the dialog first, and the rest right after", () => {
    // What is rendered to a string is the first render alone.
    const first = renderToString(<TooltipProvider><ShortcutsSettings /></TooltipProvider>);

    expect(first.match(/<section aria-label="[^"]+"/g)).toEqual(["<section aria-label=\"File\"", "<section aria-label=\"Document\""]);
    expect(first.match(/<li /g)?.length).toBeGreaterThan(16);
  });

  it("should list the command that installs the editor only while the browser offers to install it", () => {
    mount();

    expect(listed()).not.toContain("Install SATD");

    act(() => useAppStore.getState().offer(true));

    expect(listed()).toEqual(COMMANDS.map(command => command.title));
    expect(within(screen.getByRole("region", { name: "File" })).getByRole("button", { name: "Add a shortcut to Install SATD" })).toBeDefined();

    act(() => useAppStore.getState().offer(false));

    expect(listed()).not.toContain("Install SATD");
  });

  it("should keep of the list the commands whose name is searched for", () => {
    mount();
    fireEvent.change(screen.getByRole("textbox", { name: "Search commands" }), { target: { value: "zoom" } });

    expect(listed().every(title => title.toLowerCase().includes("zoom"))).toBe(true);
    expect(listed().length).toBeGreaterThan(1);
    expect(screen.queryByRole("region", { name: "Edit" })).toBeNull();
  });

  it("should keep of the list the command a shortcut that is pressed runs", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Search by pressing a shortcut" }));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Search by shortcut" }), { key: "z", code: "KeyZ", ctrlKey: true });

    expect(listed()).toEqual(["Undo"]);
  });

  it("should tell a screen reader how many commands were found, and nothing before any is searched for", () => {
    mount();

    const status = screen.getByRole("status");

    expect(status.textContent).toBe("");
    fireEvent.change(screen.getByRole("textbox", { name: "Search commands" }), { target: { value: "zoom" } });
    expect(status.textContent).toBe(`${listed().length} commands found`);
    fireEvent.change(screen.getByRole("textbox", { name: "Search commands" }), { target: { value: "undo" } });
    expect(status.textContent).toBe("1 command found");
  });

  it("should say so when no command is found", () => {
    mount();
    fireEvent.change(screen.getByRole("textbox", { name: "Search commands" }), { target: { value: "teleport" } });

    expect(screen.queryAllByRole("listitem")).toEqual([]);
    expect(screen.getByRole("status").textContent).toBe("No command found");
  });

  it("should show a shortcut as soon as it is recorded, and keep it in the settings", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Change Ctrl+Z, a shortcut of Undo" }));
    fireEvent.keyDown(screen.getByRole("button", { name: "Change Ctrl+Z, a shortcut of Undo" }), { key: "u", code: "KeyU", ctrlKey: true });

    expect(screen.getByRole("button", { name: "Change Ctrl+U, a shortcut of Undo" })).toBeDefined();
    expect(useSettingsStore.getState().settings.shortcuts).toEqual({ [ECommand.UNDO]: [{ mod: true, alt: false, shift: false, key: "u" }] });
  });

  it("should show a conflict as it arises, on both commands, and no longer once one takes the shortcut over", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Add a shortcut to Undo" }));
    fireEvent.keyDown(screen.getByRole("button", { name: "Add a shortcut to Undo" }), { key: "d", code: "KeyD", ctrlKey: true });

    expect([...document.querySelectorAll("[data-slot=shortcut-conflict] span")].map(line => line.textContent)).toEqual([
      "Ctrl+D is also a shortcut of Duplicate. It runs Undo.",
      "Ctrl+D is also a shortcut of Undo. It runs Undo.",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Take over Ctrl+D for Duplicate" }));

    expect(document.querySelector("[data-slot=shortcut-conflict]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Change Ctrl+D, a shortcut of Undo" })).toBeNull();
    expect(screen.getByRole("button", { name: "Change Ctrl+D, a shortcut of Duplicate" })).toBeDefined();
  });

  it("should offer to reset all only once a shortcut was changed", () => {
    mount();

    expect(screen.getByRole("button", { name: "Reset all" }).getAttribute("aria-disabled")).toBe("true");

    act(() => useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [] }));

    expect(screen.getByRole("button", { name: "Reset all" }).getAttribute("aria-disabled")).not.toBe("true");
  });

  it("should ask before it resets all, and leave the shortcuts alone when the answer is no", async () => {
    act(() => useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [] }));
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Reset all" }));

    expect(useDialogStore.getState().question?.title).toBe("Reset all shortcuts?");

    await act(async () => useDialogStore.getState().answer(EAnswer.CANCEL));

    expect(useSettingsStore.getState().settings.shortcuts).toEqual({ [ECommand.UNDO]: [] });
  });

  it("should give every command back its defaults once the answer is yes", async () => {
    act(() => useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [] }));
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Reset all" }));

    await act(async () => useDialogStore.getState().answer(EAnswer.CONFIRM));

    expect(useSettingsStore.getState().settings.shortcuts).toEqual({});
    expect(screen.getByRole("button", { name: "Change Ctrl+Z, a shortcut of Undo" })).toBeDefined();
  });

  it("should reset all without asking when the settings have the editor not ask", async () => {
    act(() => {
      useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [] });
      useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.RESET_SETTINGS]: false } });
    });
    mount();

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Reset all" })));

    expect(useDialogStore.getState().question).toBeNull();
    expect(useSettingsStore.getState().settings.shortcuts).toEqual({});
  });
});
