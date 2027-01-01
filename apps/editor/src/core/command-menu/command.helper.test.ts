import type { IKeyPress } from "@satd/keymap";

import type { IMenuItem, IMenuPage } from "../types/menu.type.ts";

import { invariant } from "@eoussama/core";
import { EPieceKind } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { fillDocument, findRow, toRows } from "../../test/menu.ts";
import { editPiece } from "../../test/pieces.ts";
import { COMMANDS } from "../consts/commands.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EMenuPress } from "../enums/menu-press.enum.ts";
import { listCommandItems, listShortcutItems } from "./command.helper.ts";



/**
 * @description
 * Find the row of a command
 *
 * @param id - The id of the command
 * @returns The row
 */
function command(id: string): IMenuItem {
  return findRow(listCommandItems(), `command:${id}`);
}

/**
 * @description
 * Open the level of the shortcut of a command
 *
 * @param id - The id of the command
 * @returns The level
 */
function openShortcut(id: string): IMenuPage {
  const page = findRow(listShortcutItems(), `shortcut:${id}`).open?.();

  invariant(page, `The shortcut of ${id} opens nothing`);

  return page;
}

/**
 * @description
 * Press a key on the level a row opens
 *
 * @param page - The level the row is on
 * @param title - What the row is called
 * @param key - The key, with Control unless it is Escape
 * @returns What becomes of the level
 */
function press(page: IMenuPage, title: string, key: string): string | undefined {
  const event: IKeyPress = { key, code: `Key${key.toUpperCase()}`, ctrlKey: key !== "Escape" && key !== "Control", metaKey: false, altKey: false, shiftKey: false };

  return toRows(page.list("")).find(row => row.title === title)?.open?.().press?.(event);
}

/**
 * @description
 * List what can be done on a level
 *
 * @param page - The level
 * @returns The titles of its rows
 */
function titles(page: IMenuPage): ReadonlyArray<string> {
  return toRows(page.list("")).map(row => row.title);
}

describe("the commands in the command menu", () => {
  it("should be every command there is but the one of the menu", () => {
    expect(listCommandItems().map(item => item.id)).toEqual(COMMANDS.filter(other => other.id !== ECommand.COMMAND_MENU).map(other => `command:${other.id}`));
  });

  it("should have the title, the shortcut and the group of the command", () => {
    expect(command(ECommand.NEW_BOX)).toMatchObject({ title: "New box", shortcut: "B", place: "Document", problem: null });
    expect(command(ECommand.INSTALL)).toMatchObject({ shortcut: null, problem: "This browser does not offer to, or it is installed" });
  });

  it("should have no shortcut that does something else for what is selected", () => {
    editPiece(EPieceKind.BUTTON);

    expect(command(ECommand.EDIT_CONTENT)).toMatchObject({ shortcut: null, problem: null });
    expect(command(ECommand.SELECT_INSIDE)).toMatchObject({ shortcut: "Enter" });
  });

  it("should have the name it has for what it would act on, and be found by the one it has at other times", () => {
    expect(command(ECommand.CLOSE_PROJECT)).toMatchObject({ title: "Close project", words: "close tab, close file" });

    useProjectStore.setState({ prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } });

    expect(command(ECommand.CLOSE_PROJECT)).toMatchObject({ title: "Close prefab", words: "Close project, close tab, close file" });
  });

  it("should run it, and say what it would act on", () => {
    fillDocument({ id: "Speedo" });

    expect(command(ECommand.UNDO)).toMatchObject({ title: "Undo Fill", problem: null });

    command(ECommand.UNDO).run?.();

    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(0);
    expect(command(ECommand.UNDO).problem).toBe("There is nothing to undo");
  });

  it("should switch what can be seen to change, with the menu open, and not what opens a dialog or takes up a tool", () => {
    const grid = command(ECommand.TOGGLE_GRID);

    expect(grid).toMatchObject({ active: false, stays: true });

    grid.run?.();

    expect(useViewStore.getState().options.grid).toBe(true);
    expect(grid.said?.()).toBe("Grid: On");
    expect(command(ECommand.SETTINGS).active).toBeUndefined();
    expect(command(ECommand.HAND_TOOL).stays).toBeUndefined();
  });
});

describe("the shortcuts in the command menu", () => {
  it("should be there for every command, found by its name", () => {
    expect(listShortcutItems().map(item => item.id)).toEqual(expect.arrayContaining(COMMANDS.map(other => `shortcut:${other.id}`)));
    expect(findRow(listShortcutItems(), `shortcut:${ECommand.REDO}`)).toMatchObject({ title: "Shortcut of Redo", shortcut: "Ctrl+Shift+Z, Ctrl+Y" });
  });

  it("should be changed by the next one that is pressed, and go on waiting for a modifier alone", () => {
    const page = openShortcut(ECommand.UNDO);

    expect(titles(page)).toEqual(["Change Ctrl+Z", "Add a shortcut", "Remove Ctrl+Z"]);
    expect(press(page, "Change Ctrl+Z", "Control")).toBe(EMenuPress.WAIT);
    expect(press(page, "Change Ctrl+Z", "u")).toBe(EMenuPress.DONE);
    expect(titles(page)).toEqual(["Change Ctrl+U", "Add a shortcut", "Remove Ctrl+U", "Reset to the default"]);
    expect(command(ECommand.UNDO).shortcut).toBe("Ctrl+U");
  });

  it("should be left with Escape", () => {
    const page = openShortcut(ECommand.UNDO);

    expect(press(page, "Add a shortcut", "Escape")).toBe(EMenuPress.LEAVE);
    expect(useSettingsStore.getState().settings.shortcuts).toEqual({});
  });

  it("should be added beside the ones there are, removed, and given back", () => {
    const page = openShortcut(ECommand.UNDO);

    press(page, "Add a shortcut", "u");

    expect(command(ECommand.UNDO).shortcut).toBe("Ctrl+Z");
    expect(titles(page)).toContain("Remove Ctrl+U");

    toRows(page.list("")).find(row => row.title === "Remove Ctrl+Z")?.run?.();

    expect(command(ECommand.UNDO).shortcut).toBe("Ctrl+U");

    toRows(page.list("")).find(row => row.title === "Reset to the default")?.run?.();

    expect(command(ECommand.UNDO).shortcut).toBe("Ctrl+Z");
  });

  it("should say that another command has it too, and take it over", () => {
    const page = openShortcut(ECommand.UNDO);

    press(page, "Change Ctrl+Z", "d");

    expect(page.list("").note).toBe("Ctrl+D is also a shortcut of Duplicate. It runs Undo.");

    const takeOver = toRows(page.list("")).find(row => row.title === "Take Ctrl+D over");

    expect(takeOver?.value).toBe("From Duplicate");

    takeOver?.run?.();

    expect(page.list("").note).toBeNull();
    expect(command(ECommand.DUPLICATE).shortcut).toBeNull();
  });

  it("should say that the browser keeps it for itself", () => {
    const page = openShortcut(ECommand.UNDO);

    press(page, "Change Ctrl+Z", "n");

    expect(page.list("").note).toBe("Ctrl+N may never reach the editor. Browsers open a new window.");
  });

  it("should close the menu for a panel that is typed in, which has the keys then, and say whether it is open", () => {
    const text = command(ECommand.TOGGLE_SHEET);

    expect(text).toMatchObject({ active: false });
    expect(text.stays).toBeUndefined();

    text.run?.();

    expect(useSheetStore.getState().asked).toBe("");
    expect(text.said?.()).toBe("Toggle text panel: On");
  });
});
