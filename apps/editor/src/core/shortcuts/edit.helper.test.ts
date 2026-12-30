import type { ICommandDefault, IShortcut } from "@satd/keymap";

import { bindShortcut, createKeymap, findConflicts, findShortcuts } from "@satd/keymap";
import { describe, expect, it } from "vitest";

import { takeOverShortcut } from "./edit.helper.ts";



const MOD_Z: IShortcut = { mod: true, alt: false, shift: false, key: "z" };
const MOD_Y: IShortcut = { mod: true, alt: false, shift: false, key: "y" };
const MOD_D: IShortcut = { mod: true, alt: false, shift: false, key: "d" };

const DEFAULTS: ReadonlyArray<ICommandDefault> = [
  { command: "edit.undo", shortcuts: [MOD_Z] },
  { command: "edit.redo", shortcuts: [MOD_Y] },
  { command: "edit.duplicate", shortcuts: [MOD_D] },
];

describe("taking a shortcut over", () => {
  it("should remove the shortcut from the other command that has it, and settle the conflict", () => {
    const shared = bindShortcut(DEFAULTS, {}, "edit.redo", MOD_D);

    expect(findConflicts(createKeymap(DEFAULTS, shared))).toHaveLength(1);

    const settled = takeOverShortcut(DEFAULTS, shared, "edit.redo", MOD_D);
    const keymap = createKeymap(DEFAULTS, settled);

    expect(findConflicts(keymap)).toEqual([]);
    expect(findShortcuts(keymap, "edit.redo")).toEqual([MOD_Y, MOD_D]);
    expect(findShortcuts(keymap, "edit.duplicate")).toEqual([]);
  });

  it("should remove the shortcut from every other command that has it", () => {
    const shared = bindShortcut(DEFAULTS, bindShortcut(DEFAULTS, {}, "edit.undo", MOD_D), "edit.redo", MOD_D);
    const keymap = createKeymap(DEFAULTS, takeOverShortcut(DEFAULTS, shared, "edit.duplicate", MOD_D));

    expect(findShortcuts(keymap, "edit.undo")).toEqual([MOD_Z]);
    expect(findShortcuts(keymap, "edit.redo")).toEqual([MOD_Y]);
    expect(findShortcuts(keymap, "edit.duplicate")).toEqual([MOD_D]);
  });

  it("should leave the other shortcuts of the other command alone", () => {
    const shared = bindShortcut(DEFAULTS, {}, "edit.duplicate", MOD_Z);
    const keymap = createKeymap(DEFAULTS, takeOverShortcut(DEFAULTS, shared, "edit.undo", MOD_Z));

    expect(findShortcuts(keymap, "edit.duplicate")).toEqual([MOD_D]);
  });

  it("should leave a command alone that has the shortcut only where something else holds, and be the only one there that has it", () => {
    const defaults = [...DEFAULTS, { command: "edit.inside", shortcuts: [MOD_D], context: "groups" }];
    const shared = bindShortcut(defaults, {}, "edit.redo", MOD_D);
    const keymap = createKeymap(defaults, takeOverShortcut(defaults, shared, "edit.redo", MOD_D));

    expect(findShortcuts(keymap, "edit.duplicate")).toEqual([]);
    expect(findShortcuts(keymap, "edit.inside")).toEqual([MOD_D]);
    expect(takeOverShortcut(defaults, {}, "edit.inside", MOD_D)).toEqual({});
  });

  it("should give back the shortcuts it was given when no other command has the shortcut", () => {
    const overrides = bindShortcut(DEFAULTS, {}, "edit.undo", { mod: true, alt: false, shift: false, key: "u" });

    expect(takeOverShortcut(DEFAULTS, overrides, "edit.undo", MOD_Z)).toBe(overrides);
  });
});
