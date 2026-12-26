import { describe, expect, it } from "vitest";

import { useToolStore } from "../../state/tool.state.ts";
import { COMMANDS } from "../consts/commands.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { findCommand, isNativeShortcut, runCommand } from "./command.helper.ts";



describe("the commands", () => {
  describe("the registry", () => {
    it("should have one command for each id, and no other", () => {
      expect(COMMANDS.map(command => command.id).toSorted()).toEqual(Object.values(ECommand).toSorted());
    });

    it("should give every command a title and a group", () => {
      for (const command of COMMANDS) {
        expect(command.title).not.toBe("");
        expect(Object.values(ECommandGroup)).toContain(command.group);
      }
    });

    it("should list the commands of a group together", () => {
      const groups = COMMANDS.map(command => command.group).filter((group, index, all) => group !== all[index - 1]);

      expect(new Set(groups).size).toBe(groups.length);
    });
  });

  describe("finding", () => {
    it("should find a command by its id", () => {
      expect(findCommand(ECommand.UNDO)?.title).toBe("Undo");
      expect(findCommand("edit.redo")?.id).toBe(ECommand.REDO);
    });

    it("should find nothing under an id the editor does not have", () => {
      expect(findCommand("edit.nothing")).toBeNull();
      expect(findCommand("")).toBeNull();
    });

    it("should tell a shortcut the browser does what a command does with from any other", () => {
      expect(isNativeShortcut("mod+v")).toBe(true);
      expect(isNativeShortcut("mod+d")).toBe(false);
    });
  });

  describe("running", () => {
    it("should run a command that is available, and tell that it ran", () => {
      expect(runCommand(ECommand.NEW_TEXTDRAW)).toBe(true);
      expect(useToolStore.getState().tool).toBe(ETextDrawKind.TEXT);
    });

    it("should not run a command that is not available, and tell that it did not", () => {
      expect(runCommand(ECommand.UNDO)).toBe(false);
      expect(runCommand(ECommand.DELETE)).toBe(false);
    });

    it("should run nothing under an id the editor does not have", () => {
      expect(runCommand("edit.nothing")).toBe(false);
    });
  });
});
