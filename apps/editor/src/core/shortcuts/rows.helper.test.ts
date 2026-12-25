import type { IShortcut } from "@satd/keymap";

import type { ICommand } from "../types/command.type.ts";

import { createKeymap, EPlatform } from "@satd/keymap";
import { describe, expect, it } from "vitest";

import { toCommandDefaults } from "../commands/keymap.helper.ts";
import { COMMANDS } from "../consts/commands.const.ts";
import { KEYMAP } from "../consts/keymap.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { filterShortcutGroups, isSameShortcutRow, omitShortcutRow, toShortcutGroups } from "./rows.helper.ts";



/**
 * @description
 * Make a command of the registry's shape, which does nothing
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param group - The group it is listed in
 * @param shortcuts - The shortcuts it starts with
 * @returns The command
 */
function command(id: ICommand["id"], title: string, group: ICommand["group"], shortcuts: ReadonlyArray<string>): ICommand {
  return { id, title, group, shortcuts, whileTyping: false, repeats: false, isAvailable: () => true, run: () => {} };
}

const LISTED: ReadonlyArray<ICommand> = [
  command(ECommand.UNDO, "Undo", ECommandGroup.EDIT, ["mod+z"]),
  command(ECommand.REDO, "Redo", ECommandGroup.EDIT, ["mod+shift+z", "mod+y"]),
  command(ECommand.ZOOM_IN, "Zoom in", ECommandGroup.VIEW, ["mod+plus"]),
  command(ECommand.DUPLICATE, "Duplicate", ECommandGroup.EDIT, ["mod+d"]),
  command(ECommand.TOGGLE_SCOPE, "Change scope", ECommandGroup.EDIT, []),
];

const DEFAULTS = toCommandDefaults(LISTED);
const MOD_D: IShortcut = { mod: true, alt: false, shift: false, key: "d" };
const MOD_T: IShortcut = { mod: true, alt: false, shift: false, key: "t" };

describe("the list of shortcuts", () => {
  describe("listing", () => {
    it("should list the commands group after group, in the order of the registry", () => {
      const groups = toShortcutGroups(LISTED, createKeymap(DEFAULTS), {}, EPlatform.OTHER);

      expect(groups.map(group => [group.group, group.title, group.rows.map(row => row.title)])).toEqual([
        [ECommandGroup.EDIT, "Edit", ["Undo", "Redo", "Duplicate", "Change scope"]],
        [ECommandGroup.VIEW, "View", ["Zoom in"]],
      ]);
    });

    it("should give each command its shortcuts in force, written for the platform", () => {
      const [edit] = toShortcutGroups(LISTED, createKeymap(DEFAULTS), {}, EPlatform.OTHER);
      const [apple] = toShortcutGroups(LISTED, createKeymap(DEFAULTS), {}, EPlatform.APPLE);

      expect(edit?.rows[1]?.keys.map(key => [key.id, key.label])).toEqual([["mod+shift+z", "Ctrl+Shift+Z"], ["mod+y", "Ctrl+Y"]]);
      expect(apple?.rows[1]?.keys.map(key => key.label)).toEqual(["⇧⌘Z", "⌘Y"]);
      expect(edit?.rows[3]?.keys).toEqual([]);
    });

    it("should tell the commands the user changed from the ones left alone", () => {
      const overrides = { [ECommand.UNDO]: [MOD_D] };
      const [edit] = toShortcutGroups(LISTED, createKeymap(DEFAULTS, overrides), overrides, EPlatform.OTHER);

      expect(edit?.rows.map(row => row.changed)).toEqual([true, false, false, false]);
      expect(edit?.rows[0]?.keys.map(key => key.label)).toEqual(["Ctrl+D"]);
    });

    it("should say of a shortcut two commands have which the other is and which of them it runs", () => {
      const overrides = { [ECommand.UNDO]: [MOD_D] };
      const [edit] = toShortcutGroups(LISTED, createKeymap(DEFAULTS, overrides), overrides, EPlatform.OTHER);

      expect(edit?.rows[0]?.keys[0]?.conflict).toEqual({ rivals: ["Duplicate"], runner: "Undo" });
      expect(edit?.rows[2]?.keys[0]?.conflict).toEqual({ rivals: ["Undo"], runner: "Undo" });
      expect(edit?.rows[1]?.keys.every(key => key.conflict === null)).toBe(true);
    });

    it("should say what the browser does with a shortcut it keeps for itself", () => {
      const overrides = { [ECommand.UNDO]: [MOD_T] };
      const [edit] = toShortcutGroups(LISTED, createKeymap(DEFAULTS, overrides), overrides, EPlatform.OTHER);

      expect(edit?.rows[0]?.keys[0]?.reserved).toBe("Browsers open a new tab.");
      expect(edit?.rows[1]?.keys[0]?.reserved).toBeNull();
    });

    it("should list every command of the editor, each group under a name", () => {
      const groups = toShortcutGroups(COMMANDS, KEYMAP, {}, EPlatform.OTHER);

      expect(groups.flatMap(group => group.rows.map(row => row.command))).toHaveLength(COMMANDS.length);
      expect(groups.every(group => group.title !== "")).toBe(true);
      expect(groups.flatMap(group => group.rows).every(row => !row.changed && row.keys.every(key => key.conflict === null))).toBe(true);
    });
  });

  describe("leaving a command out", () => {
    const groups = toShortcutGroups(LISTED, createKeymap(DEFAULTS), {}, EPlatform.OTHER);

    it("should list every other command, in the same groups", () => {
      const left = omitShortcutRow(groups, ECommand.REDO);

      expect(left.map(group => [group.title, group.rows.map(row => row.title)])).toEqual([
        ["Edit", ["Undo", "Duplicate", "Change scope"]],
        ["View", ["Zoom in"]],
      ]);
    });

    it("should leave out a group whose only command it was", () => {
      expect(omitShortcutRow(groups, ECommand.ZOOM_IN).map(group => group.title)).toEqual(["Edit"]);
    });

    it("should still name the command to the ones that share a shortcut with it", () => {
      const shared = toShortcutGroups(LISTED, createKeymap(DEFAULTS, { [ECommand.DUPLICATE]: [MOD_D], [ECommand.REDO]: [MOD_D] }), {}, EPlatform.OTHER);
      const [edit] = omitShortcutRow(shared, ECommand.REDO);
      const duplicate = edit?.rows.find(row => row.command === ECommand.DUPLICATE);

      expect(duplicate?.keys[0]?.conflict?.rivals).toEqual(["Redo"]);
    });

    it("should change nothing of a list the command is not in", () => {
      expect(omitShortcutRow(groups, ECommand.INSTALL)).toEqual(groups);
    });
  });

  describe("searching", () => {
    const groups = toShortcutGroups(LISTED, createKeymap(DEFAULTS), {}, EPlatform.OTHER);

    /**
     * @description
     * List what the commands a search finds are called
     *
     * @param text - What is typed
     * @param shortcut - The shortcut that is pressed, none unless given
     * @returns What each command found is called
     */
    function find(text: string, shortcut: IShortcut | null = null): Array<string> {
      return filterShortcutGroups(groups, { text, shortcut }).flatMap(group => group.rows.map(row => row.title));
    }

    it("should give back every group for a search for nothing", () => {
      expect(filterShortcutGroups(groups, { text: "", shortcut: null })).toBe(groups);
      expect(filterShortcutGroups(groups, { text: "   ", shortcut: null })).toBe(groups);
    });

    it("should find the commands by part of what they are called, whatever the case", () => {
      expect(find("do")).toEqual(["Undo", "Redo"]);
      expect(find("ZOOM")).toEqual(["Zoom in"]);
    });

    it("should find the commands of a group by what the group is called", () => {
      expect(find("view")).toEqual(["Zoom in"]);
    });

    it("should look for every word typed, in any order", () => {
      expect(find("in zoom")).toEqual(["Zoom in"]);
      expect(find("zoom out")).toEqual([]);
    });

    it("should leave out a group none of whose commands is found", () => {
      expect(filterShortcutGroups(groups, { text: "undo", shortcut: null }).map(group => group.title)).toEqual(["Edit"]);
    });

    it("should find the command a shortcut runs, by any of its shortcuts", () => {
      expect(find("", { mod: true, alt: false, shift: false, key: "y" })).toEqual(["Redo"]);
      expect(find("", MOD_D)).toEqual(["Duplicate"]);
      expect(find("", MOD_T)).toEqual([]);
    });

    it("should find every command that has a shortcut two of them share", () => {
      const overrides = { [ECommand.UNDO]: [MOD_D] };
      const shared = toShortcutGroups(LISTED, createKeymap(DEFAULTS, overrides), overrides, EPlatform.OTHER);

      expect(filterShortcutGroups(shared, { text: "", shortcut: MOD_D }).flatMap(group => group.rows.map(row => row.title))).toEqual(["Undo", "Duplicate"]);
    });

    it("should look for both the name and the shortcut when it is given both", () => {
      expect(find("redo", { mod: true, alt: false, shift: false, key: "y" })).toEqual(["Redo"]);
      expect(find("undo", { mod: true, alt: false, shift: false, key: "y" })).toEqual([]);
    });
  });

  describe("telling a command that is listed the same way twice", () => {
    /**
     * @description
     * List the commands with the user's own shortcuts, and find one of them in the list
     *
     * @param overrides - The user's own shortcuts
     * @param title - What the command is called
     * @returns The command as it is listed
     */
    const list = (overrides: Record<string, ReadonlyArray<IShortcut>>, title: string) => {
      const row = toShortcutGroups(LISTED, createKeymap(DEFAULTS, overrides), overrides, EPlatform.OTHER).flatMap(group => group.rows).find(item => item.title === title);

      expect(row).toBeDefined();

      return row!;
    };

    it("should be the same when the list is made anew from the same shortcuts", () => {
      expect(list({}, "Redo")).not.toBe(list({}, "Redo"));
      expect(isSameShortcutRow(list({}, "Redo"), list({}, "Redo"))).toBe(true);
    });

    it("should be the same for a command another command's change left alone", () => {
      expect(isSameShortcutRow(list({}, "Redo"), list({ [ECommand.ZOOM_IN]: [MOD_T] }, "Redo"))).toBe(true);
    });

    it("should differ once the command has another shortcut, one more, one fewer, or the same ones in another order", () => {
      const redo = list({}, "Redo");
      const [first, second] = redo.keys.map(key => key.shortcut);

      expect(isSameShortcutRow(redo, list({ [ECommand.REDO]: [first!, MOD_T] }, "Redo"))).toBe(false);
      expect(isSameShortcutRow(redo, list({ [ECommand.REDO]: [first!, second!, MOD_T] }, "Redo"))).toBe(false);
      expect(isSameShortcutRow(redo, list({ [ECommand.REDO]: [first!] }, "Redo"))).toBe(false);
      expect(isSameShortcutRow(redo, list({ [ECommand.REDO]: [second!, first!] }, "Redo"))).toBe(false);
    });

    it("should differ once the command is one the user changed, though it shows the shortcuts it started with", () => {
      const undo = list({}, "Undo");

      expect(isSameShortcutRow(undo, { ...undo, changed: true })).toBe(false);
    });

    it("should differ once another command takes one of its shortcuts, and once what that shortcut runs changes", () => {
      const alone = list({}, "Duplicate");
      const shared = list({ [ECommand.UNDO]: [MOD_D] }, "Duplicate");
      const [key] = shared.keys;

      expect(isSameShortcutRow(alone, shared)).toBe(false);
      expect(isSameShortcutRow(shared, list({ [ECommand.UNDO]: [MOD_D] }, "Duplicate"))).toBe(true);
      expect(isSameShortcutRow(shared, list({ [ECommand.UNDO]: [MOD_D], [ECommand.REDO]: [MOD_D] }, "Duplicate"))).toBe(false);
      expect(isSameShortcutRow(shared, { ...shared, keys: [{ ...key!, conflict: { rivals: ["Undo"], runner: "Duplicate" } }] })).toBe(false);
    });

    it("should differ once the browser is found to keep one of its shortcuts", () => {
      const undo = list({}, "Undo");
      const [key] = undo.keys;

      expect(isSameShortcutRow(undo, { ...undo, keys: [{ ...key!, reserved: "Browsers close the tab." }] })).toBe(false);
    });

    it("should differ for another command", () => {
      expect(isSameShortcutRow(list({}, "Undo"), list({}, "Duplicate"))).toBe(false);
    });
  });
});
