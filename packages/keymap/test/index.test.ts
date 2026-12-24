import type {
  IBinding,
  ICommandDefault,
  IConflict,
  IKeyPress,
  IOverridesProblem,
  IReservedShortcut,
  IShortcut,
  TKeymap,
  TNamedKey,
  TOverrides,
  TPlatform,
} from "../src/index.ts";

import { describe, expect, it } from "vitest";

import * as keymap from "../src/index.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * Freeze a value and everything it holds, so that changing any of it throws
 *
 * @param value - The value to freeze
 * @returns The same value, frozen
 */
function freeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(freeze);
  }

  return Object.freeze(value);
}

/**
 * @description
 * Read a shortcut the tests write as text, which fails the test when the text is not one
 *
 * @param text - The text of the shortcut
 * @returns The shortcut
 */
function shortcut(text: string): IShortcut {
  const [error, read] = keymap.parseShortcut(text);

  expect(error).toBeNull();

  return read!;
}

/**
 * @description
 * Make a key press the way a browser tells of one
 *
 * @param key - What the key types, or what it is called
 * @param code - The place of the key on the keyboard
 * @param held - The modifiers held, none unless given
 * @returns The key press
 */
function press(key: string, code: string, held: Partial<IKeyPress> = {}): IKeyPress {
  return { key, code, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...held };
}

/**
 * @description
 * The commands of an app, as it would give them
 */
const DEFAULTS: ReadonlyArray<ICommandDefault> = freeze([
  { command: "edit.undo", shortcuts: [shortcut("mod+z")], context: "canvas" },
  { command: "edit.redo", shortcuts: [shortcut("mod+shift+z"), shortcut("mod+y")], context: "canvas" },
  { command: "view.zoom-in", shortcuts: [shortcut("mod+plus"), shortcut("mod+=")], context: "canvas" },
  { command: "view.zoom-to-fit", shortcuts: [shortcut("shift+1")], context: "canvas" },
  { command: "text.commit", shortcuts: [shortcut("enter")], context: "text" },
  { command: "help.shortcuts", shortcuts: [shortcut("?")] },
]);

describe("the keymap", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(keymap).sort()).toEqual([
      "ENamedKey",
      "EPlatform",
      "OVERRIDES_VERSION",
      "OverridesError",
      "RESERVED_SHORTCUTS",
      "bindShortcut",
      "createKeymap",
      "findConflicts",
      "findOverride",
      "findReserved",
      "findShortcuts",
      "findUnknownCommands",
      "formatShortcut",
      "isKey",
      "isNamedKey",
      "isSameShortcut",
      "isSymbolKey",
      "parseOverrides",
      "parseShortcut",
      "readShortcut",
      "rebindShortcut",
      "resetCommand",
      "resolveCommand",
      "serializeOverrides",
      "serializeShortcut",
      "toPlatform",
      "unbindShortcut",
    ]);
  });

  it("should export its types", () => {
    expectType<IBinding>();
    expectType<ICommandDefault>();
    expectType<IConflict>();
    expectType<IKeyPress>();
    expectType<IOverridesProblem>();
    expectType<IReservedShortcut>();
    expectType<IShortcut>();
    expectType<TKeymap>();
    expectType<TNamedKey>();
    expectType<TOverrides>();
    expectType<TPlatform>();
  });

  it("should run the command of a key press, on the platform and in the context it is pressed", () => {
    const bindings = keymap.createKeymap(DEFAULTS);
    const windows = keymap.toPlatform("Win32");
    const mac = keymap.toPlatform("MacIntel");
    const undo = keymap.readShortcut(press("z", "KeyZ", { ctrlKey: true }), windows);
    const redo = keymap.readShortcut(press("Z", "KeyZ", { metaKey: true, shiftKey: true }), mac);
    const fit = keymap.readShortcut(press("!", "Digit1", { shiftKey: true }), windows);
    const help = keymap.readShortcut(press("?", "Slash", { shiftKey: true }), mac);

    expect(keymap.resolveCommand(bindings, undo!, "canvas")).toBe("edit.undo");
    expect(keymap.resolveCommand(bindings, undo!, "text")).toBeNull();
    expect(keymap.resolveCommand(bindings, redo!, "canvas")).toBe("edit.redo");
    expect(keymap.resolveCommand(bindings, fit!, "canvas")).toBe("view.zoom-to-fit");
    expect(keymap.resolveCommand(bindings, help!, "text")).toBe("help.shortcuts");
    expect(keymap.readShortcut(press("Shift", "ShiftLeft", { shiftKey: true }), windows)).toBeNull();
  });

  it("should show the shortcut of a command the way the platform writes it", () => {
    const [redo] = keymap.findShortcuts(keymap.createKeymap(DEFAULTS), "edit.redo");

    expect(keymap.formatShortcut(redo!, keymap.EPlatform.APPLE)).toBe("⇧⌘Z");
    expect(keymap.formatShortcut(redo!, keymap.EPlatform.OTHER)).toBe("Ctrl+Shift+Z");
  });

  it("should keep what the user changes through saving it and reading it back", () => {
    const added = keymap.bindShortcut(DEFAULTS, {}, "edit.undo", shortcut("alt+backspace"));
    const replaced = keymap.rebindShortcut(DEFAULTS, added, "edit.redo", shortcut("mod+y"), shortcut("f4"));
    const removed = keymap.unbindShortcut(DEFAULTS, replaced, "view.zoom-in", shortcut("mod+="));
    const [error, read] = keymap.parseOverrides(keymap.serializeOverrides(removed));
    const bindings = keymap.createKeymap(DEFAULTS, read!);

    expect(error).toBeNull();
    expect(read).toEqual(removed);
    expect(keymap.findShortcuts(bindings, "edit.undo")).toEqual([shortcut("mod+z"), shortcut("alt+backspace")]);
    expect(keymap.findShortcuts(bindings, "edit.redo")).toEqual([shortcut("mod+shift+z"), shortcut("f4")]);
    expect(keymap.findShortcuts(bindings, "view.zoom-in")).toEqual([shortcut("mod+plus")]);
    expect(keymap.resolveCommand(bindings, shortcut("mod+y"), "canvas")).toBeNull();
    expect(keymap.createKeymap(DEFAULTS, keymap.resetCommand(keymap.resetCommand(keymap.resetCommand(read!, "edit.undo"), "edit.redo"), "view.zoom-in"))).toEqual(keymap.createKeymap(DEFAULTS));
  });

  it("should warn of a shortcut the user gives a command that another has, or that the browser keeps", () => {
    const overrides = keymap.bindShortcut(DEFAULTS, {}, "edit.redo", shortcut("mod+z"));
    const closing = keymap.bindShortcut(DEFAULTS, overrides, "help.shortcuts", shortcut("mod+w"));

    expect(keymap.findConflicts(keymap.createKeymap(DEFAULTS))).toEqual([]);
    expect(keymap.findConflicts(keymap.createKeymap(DEFAULTS, closing))).toEqual([
      { shortcut: shortcut("mod+z"), context: "canvas", commands: ["edit.undo", "edit.redo"] },
    ]);
    expect(keymap.findReserved(shortcut("mod+w"), keymap.EPlatform.OTHER)?.reason).toBe("Browsers close the tab.");
    expect(keymap.findReserved(shortcut("mod+z"), keymap.EPlatform.OTHER)).toBeNull();
  });

  it("should keep the shortcuts of a command only a newer build has, and tell of them", () => {
    const [, read] = keymap.parseOverrides("{\"version\":1,\"overrides\":{\"view.rulers\":[\"shift+r\"],\"edit.undo\":[\"f2\"]}}");
    const changed = keymap.bindShortcut(DEFAULTS, read!, "edit.undo", shortcut("f3"));

    expect(keymap.findUnknownCommands(DEFAULTS, changed)).toEqual(["view.rulers"]);
    expect(keymap.createKeymap(DEFAULTS, changed).some(binding => binding.command === "view.rulers")).toBe(false);
    expect(JSON.parse(keymap.serializeOverrides(changed))).toEqual({
      version: keymap.OVERRIDES_VERSION,
      overrides: { "view.rulers": ["shift+r"], "edit.undo": ["f2", "f3"] },
    });
  });

  it("should change nothing of what it is given", () => {
    const overrides: TOverrides = freeze({ "edit.undo": [shortcut("f2")], "view.rulers": [shortcut("shift+r")] });
    const pressed = freeze(press("Z", "KeyZ", { ctrlKey: true, shiftKey: true }));
    const redo = freeze(keymap.readShortcut(pressed, keymap.EPlatform.OTHER)!);
    const bindings = freeze(keymap.createKeymap(DEFAULTS, overrides));

    expect(keymap.resolveCommand(bindings, redo, "canvas")).toBe("edit.redo");
    expect(keymap.findShortcuts(bindings, "edit.undo")).toEqual([shortcut("f2")]);
    expect(keymap.findConflicts(bindings)).toEqual([]);
    expect(keymap.findUnknownCommands(DEFAULTS, overrides)).toEqual(["view.rulers"]);
    expect(keymap.findReserved(redo, keymap.EPlatform.OTHER)).toBeNull();
    expect(keymap.formatShortcut(redo, keymap.EPlatform.OTHER)).toBe("Ctrl+Shift+Z");
    expect(keymap.serializeShortcut(redo)).toBe("mod+shift+z");
    expect(keymap.bindShortcut(DEFAULTS, overrides, "edit.undo", redo)).not.toBe(overrides);
    expect(keymap.unbindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("f2"))).not.toBe(overrides);
    expect(keymap.rebindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("f2"), redo)).not.toBe(overrides);
    expect(keymap.resetCommand(overrides, "edit.undo")).toEqual({ "view.rulers": [shortcut("shift+r")] });
    expect(keymap.parseOverrides(keymap.serializeOverrides(overrides))).toEqual([null, overrides]);
    expect(keymap.RESERVED_SHORTCUTS.every(reserved => keymap.isKey(reserved.shortcut.key))).toBe(true);
  });
});
