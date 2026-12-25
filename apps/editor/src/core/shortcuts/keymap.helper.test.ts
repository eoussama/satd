import { findShortcuts } from "@satd/keymap";
import { describe, expect, it } from "vitest";

import { KEYMAP } from "../consts/keymap.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { getKeymap } from "./keymap.helper.ts";



describe("the keymap in force", () => {
  it("should be the defaults of every command for someone who has changed no shortcut", () => {
    expect(getKeymap({})).toEqual(KEYMAP);
  });

  it("should give a command the shortcuts the user left it with, in place of its defaults", () => {
    const keymap = getKeymap({ [ECommand.UNDO]: [{ mod: true, alt: false, shift: false, key: "u" }] });

    expect(findShortcuts(keymap, ECommand.UNDO)).toEqual([{ mod: true, alt: false, shift: false, key: "u" }]);
    expect(findShortcuts(keymap, ECommand.REDO)).toEqual(findShortcuts(KEYMAP, ECommand.REDO));
  });

  it("should leave a command the user took every shortcut from with none", () => {
    expect(findShortcuts(getKeymap({ [ECommand.UNDO]: [] }), ECommand.UNDO)).toEqual([]);
  });

  it("should hand back the same keymap for as long as the shortcuts are the same", () => {
    const overrides = { [ECommand.UNDO]: [] };

    expect(getKeymap(overrides)).toBe(getKeymap(overrides));
    expect(getKeymap({ [ECommand.UNDO]: [] })).not.toBe(getKeymap(overrides));
  });
});
