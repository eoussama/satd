import type { IBinding, IShortcut } from "@satd/keymap";

import type { ICommand } from "../types/command.type.ts";

import { createKeymap, EPlatform, findConflicts, findReserved, findShortcuts, resolveCommand } from "@satd/keymap";
import { describe, expect, it } from "vitest";

import { COMMANDS } from "../consts/commands.const.ts";
import { KEYMAP } from "../consts/keymap.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EShortcutContext } from "../enums/shortcut-context.enum.ts";
import { formatCommandShortcut, toCommandDefaults } from "./keymap.helper.ts";
import { undoCommand } from "./undo.command.ts";



describe("the keymap of the editor", () => {
  describe("the defaults of the commands", () => {
    it("should read the shortcuts of each command, in their order", () => {
      const [defaults] = toCommandDefaults([{ ...undoCommand, shortcuts: ["mod+z", "alt+backspace"] }]);

      expect(defaults).toEqual({
        command: ECommand.UNDO,
        shortcuts: [
          { mod: true, alt: false, shift: false, key: "z" },
          { mod: false, alt: true, shift: false, key: "backspace" },
        ],
      });
    });

    it("should give a command without shortcuts none", () => {
      expect(toCommandDefaults([{ ...undoCommand, shortcuts: [] }])).toEqual([{ command: ECommand.UNDO, shortcuts: [] }]);
    });

    it("should throw for a shortcut that cannot be read, naming the command and the shortcut", () => {
      const broken: ICommand = { ...undoCommand, shortcuts: ["mod+zz"] };

      expect(() => toCommandDefaults([broken])).toThrow(/edit\.undo.*"mod\+zz"/);
    });
  });

  describe("the shortcuts in force", () => {
    it("should run each command with its first default shortcut, where it counts", () => {
      for (const command of COMMANDS) {
        const [shortcut] = findShortcuts(KEYMAP, command.id);

        expect(shortcut === undefined ? null : resolveCommand(KEYMAP, shortcut, command.context)).toBe(command.shortcuts.length > 0 ? command.id : null);
      }
    });

    it("should leave a shortcut to the command that has it everywhere, where that of another does not count", () => {
      const [enter, escape] = ["enter", "escape"].map(key => ({ key, mod: false, alt: false, shift: false })) as [IShortcut, IShortcut];

      expect(resolveCommand(KEYMAP, enter)).toBe(ECommand.EDIT_CONTENT);
      expect(resolveCommand(KEYMAP, enter, EShortcutContext.GROUPS)).toBe(ECommand.SELECT_INSIDE);
      expect(resolveCommand(KEYMAP, escape)).toBe(ECommand.DESELECT);
      expect(resolveCommand(KEYMAP, escape, EShortcutContext.INSIDE)).toBe(ECommand.SELECT_AROUND);
    });

    it("should have no shortcut that two commands share", () => {
      expect(findConflicts(KEYMAP)).toEqual([]);
    });

    it("should have no shortcut a browser or a system keeps for itself", () => {
      for (const { shortcut } of KEYMAP) {
        expect(findReserved(shortcut, EPlatform.APPLE)).toBeNull();
        expect(findReserved(shortcut, EPlatform.OTHER)).toBeNull();
      }
    });
  });

  describe("the shortcut shown for a command", () => {
    it("should be the first of its shortcuts, written the way the platform writes one", () => {
      expect(formatCommandShortcut(KEYMAP, ECommand.REDO, EPlatform.OTHER)).toBe("Ctrl+Shift+Z");
      expect(formatCommandShortcut(KEYMAP, ECommand.REDO, EPlatform.APPLE)).toBe("⇧⌘Z");
    });

    it("should be the key every Mac has of the two that delete, unless the other alone does", () => {
      const alone = createKeymap(toCommandDefaults([{ ...undoCommand, shortcuts: ["delete"] }]));

      expect(formatCommandShortcut(KEYMAP, ECommand.DELETE, EPlatform.APPLE)).toBe("⌫");
      expect(formatCommandShortcut(KEYMAP, ECommand.DELETE, EPlatform.OTHER)).toBe("Delete");
      expect(formatCommandShortcut(alone, ECommand.UNDO, EPlatform.APPLE)).toBe("⌦");
    });

    it("should be one that runs the command, and not one the user has another command under that comes first", () => {
      const [group, grid] = [ECommand.GROUP, ECommand.TOGGLE_GRID].map(command => ({ command, shortcut: { mod: true, alt: false, shift: false, key: "g" }, context: null })) as [IBinding, IBinding];
      const other = { ...grid, shortcut: { ...grid.shortcut, mod: false, shift: true } };

      expect(formatCommandShortcut([group, grid], ECommand.GROUP, EPlatform.OTHER)).toBe("Ctrl+G");
      expect(formatCommandShortcut([group, grid], ECommand.TOGGLE_GRID, EPlatform.OTHER)).toBeNull();
      expect(formatCommandShortcut([group, grid, other], ECommand.TOGGLE_GRID, EPlatform.OTHER)).toBe("Shift+G");
    });

    it("should be one that counts only where something holds, whatever it runs elsewhere", () => {
      expect(formatCommandShortcut(KEYMAP, ECommand.SELECT_INSIDE, EPlatform.OTHER)).toBe("Enter");
      expect(formatCommandShortcut(KEYMAP, ECommand.EDIT_CONTENT, EPlatform.OTHER)).toBe("Enter");
    });

    it("should be nothing for a command whose shortcut runs another one as things are", () => {
      const contexts = [EShortcutContext.GROUPS];

      expect(formatCommandShortcut(KEYMAP, ECommand.EDIT_CONTENT, EPlatform.OTHER, contexts)).toBeNull();
      expect(formatCommandShortcut(KEYMAP, ECommand.SELECT_INSIDE, EPlatform.OTHER, contexts)).toBe("Enter");
      expect(formatCommandShortcut(KEYMAP, ECommand.REDO, EPlatform.OTHER, contexts)).toBe("Ctrl+Shift+Z");
    });

    it("should be nothing for a command no shortcut runs", () => {
      expect(formatCommandShortcut(KEYMAP, ECommand.TOGGLE_SCOPE, EPlatform.OTHER)).toBeNull();
      expect(formatCommandShortcut(KEYMAP, "edit.nothing", EPlatform.OTHER)).toBeNull();
    });
  });
});
