import type { IShortcut } from "@satd/keymap";

import type { TCommand } from "../../../core/enums/command.enum.ts";
import type { IShortcutRow } from "../../../core/types/shortcut.type.ts";

import { EPlatform, findShortcuts } from "@satd/keymap";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { COMMANDS } from "../../../core/consts/commands.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { getKeymap } from "../../../core/shortcuts/keymap.helper.ts";
import { toShortcutGroups } from "../../../core/shortcuts/rows.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ShortcutRow from "./ShortcutRow.tsx";



const MOD_D: IShortcut = { mod: true, alt: false, shift: false, key: "d" };
const MOD_U: IShortcut = { mod: true, alt: false, shift: false, key: "u" };

/**
 * @description
 * Find a command as the list of shortcuts has it now, with the shortcuts of the settings
 *
 * @param command - The id of the command
 * @returns The command with its shortcuts
 */
function find(command: TCommand): IShortcutRow {
  const { shortcuts } = useSettingsStore.getState().settings;
  const row = toShortcutGroups(COMMANDS, getKeymap(shortcuts), shortcuts, EPlatform.OTHER).flatMap(group => group.rows).find(item => item.command === command);

  if (row === undefined) {
    throw new Error(`The editor has no command under the id ${command}`);
  }

  return row;
}

/**
 * @description
 * Render the row of a command, with the shortcuts of the settings
 *
 * @param command - The id of the command
 */
function mount(command: TCommand): void {
  render(
    <TooltipProvider>
      <ul><ShortcutRow row={find(command)} /></ul>
    </TooltipProvider>,
  );
}

/**
 * @description
 * Read the shortcuts in force for a command
 *
 * @param command - The id of the command
 * @returns Its shortcuts
 */
function bound(command: TCommand): ReadonlyArray<IShortcut> {
  return findShortcuts(getKeymap(useSettingsStore.getState().settings.shortcuts), command);
}

describe("a row of the list of shortcuts", () => {
  it("should name the command and show each of its shortcuts", () => {
    mount(ECommand.REDO);

    expect(screen.getByRole("listitem").textContent).toContain("Redo");
    expect(screen.getByRole("button", { name: "Change Ctrl+Shift+Z, a shortcut of Redo" }).textContent).toBe("Ctrl+Shift+Z");
    expect(screen.getByRole("button", { name: "Change Ctrl+Y, a shortcut of Redo" }).textContent).toBe("Ctrl+Y");
  });

  it("should put the shortcut that is recorded in the place of the one it was recorded over", () => {
    mount(ECommand.REDO);
    fireEvent.click(screen.getByRole("button", { name: "Change Ctrl+Y, a shortcut of Redo" }));
    fireEvent.keyDown(screen.getByRole("button", { name: "Change Ctrl+Y, a shortcut of Redo" }), { key: "u", code: "KeyU", ctrlKey: true });

    expect(bound(ECommand.REDO)).toEqual([{ mod: true, alt: false, shift: true, key: "z" }, MOD_U]);
  });

  it("should add the shortcut that is recorded from the button that adds one", () => {
    mount(ECommand.UNDO);
    fireEvent.click(screen.getByRole("button", { name: "Add a shortcut to Undo" }));
    fireEvent.keyDown(screen.getByRole("button", { name: "Add a shortcut to Undo" }), { key: "u", code: "KeyU", ctrlKey: true });

    expect(bound(ECommand.UNDO)).toEqual([{ mod: true, alt: false, shift: false, key: "z" }, MOD_U]);
  });

  it("should remove a shortcut, and leave a command with none when its last one goes", () => {
    mount(ECommand.UNDO);
    fireEvent.click(screen.getByRole("button", { name: "Remove Ctrl+Z from Undo" }));

    expect(bound(ECommand.UNDO)).toEqual([]);
    expect(useSettingsStore.getState().settings.shortcuts).toEqual({ [ECommand.UNDO]: [] });
  });

  it("should offer to reset a command only once its shortcuts were changed, and give it back its defaults", () => {
    mount(ECommand.UNDO);

    expect(screen.getByRole("button", { name: "Reset the shortcuts of Undo" }).hasAttribute("disabled")).toBe(true);

    useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [MOD_U] });
    mount(ECommand.UNDO);

    const [, reset] = screen.getAllByRole("button", { name: "Reset the shortcuts of Undo" });

    fireEvent.click(reset!);

    expect(useSettingsStore.getState().settings.shortcuts).toEqual({});
  });

  it("should say nothing is wrong with shortcuts no other command has", () => {
    mount(ECommand.UNDO);

    expect(document.querySelector("[data-slot=shortcut-conflict]")).toBeNull();
    expect(document.querySelector("[data-slot=shortcut-reserved]")).toBeNull();
  });

  it("should say which other command has a shortcut too, and which of them it runs", () => {
    useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [MOD_D] });
    mount(ECommand.UNDO);

    expect(document.querySelector("[data-slot=shortcut-conflict]")?.textContent).toContain("Ctrl+D is also a shortcut of Duplicate. It runs Undo.");
  });

  it("should tell a screen reader of it from the row that is gone to, and not from that of the other command", () => {
    const live = (): string | null | undefined => screen.getByRole("listitem").querySelector("[aria-live]")?.getAttribute("aria-live");

    mount(ECommand.REDO);
    expect(live()).toBe("off");

    fireEvent.focus(screen.getByRole("button", { name: /^Add a shortcut to/ }));
    expect(live()).toBe("polite");

    fireEvent.blur(screen.getByRole("button", { name: /^Add a shortcut to/ }));
    expect(live()).toBe("off");
  });

  it("should take the shortcut over from the other command, which settles the conflict", () => {
    useSettingsStore.getState().setShortcuts({ [ECommand.DUPLICATE]: [MOD_D, { mod: true, alt: false, shift: false, key: "z" }] });
    mount(ECommand.DUPLICATE);

    expect(document.querySelector("[data-slot=shortcut-conflict]")?.textContent).toContain("Ctrl+Z is also a shortcut of Undo. It runs Duplicate.");

    fireEvent.click(screen.getByRole("button", { name: "Take over Ctrl+Z for Duplicate" }));

    expect(bound(ECommand.UNDO)).toEqual([]);
    expect(bound(ECommand.DUPLICATE)).toEqual([MOD_D, { mod: true, alt: false, shift: false, key: "z" }]);
  });

  it("should warn of a shortcut the browser keeps for itself, with what it does with it", () => {
    useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [{ mod: true, alt: false, shift: false, key: "t" }] });
    mount(ECommand.UNDO);

    expect(document.querySelector("[data-slot=shortcut-reserved]")?.textContent).toBe("Ctrl+T may never reach the editor. Browsers open a new tab.");
  });
});
