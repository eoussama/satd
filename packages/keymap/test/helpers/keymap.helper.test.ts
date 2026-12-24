import type { ICommandDefault } from "../../src/types/keymap.type.ts";
import type { IShortcut } from "../../src/types/shortcut.type.ts";

import { describe, expect, it } from "vitest";

import { createKeymap, findShortcuts } from "../../src/helpers/keymap.helper.ts";
import { parseShortcut } from "../../src/helpers/shortcut.helper.ts";



/**
 * @description
 * Read a shortcut the tests write as text, which fails the test when the text is not one
 *
 * @param text - The text of the shortcut
 * @returns The shortcut
 */
function shortcut(text: string): IShortcut {
  const [error, read] = parseShortcut(text);

  expect(error).toBeNull();

  return read!;
}

/**
 * @description
 * The commands of an app: two of the canvas, one of which has two shortcuts,
 * one of a text field with a shortcut the canvas has too, and one that runs everywhere
 */
const DEFAULTS: ReadonlyArray<ICommandDefault> = [
  { command: "edit.undo", shortcuts: [shortcut("mod+z")], context: "canvas" },
  { command: "edit.redo", shortcuts: [shortcut("mod+shift+z"), shortcut("mod+y")], context: "canvas" },
  { command: "selection.delete", shortcuts: [shortcut("delete"), shortcut("backspace")], context: "canvas" },
  { command: "text.commit", shortcuts: [shortcut("enter")], context: "text" },
  { command: "help.shortcuts", shortcuts: [shortcut("?")] },
];

describe("createKeymap", () => {
  it("should bind every shortcut of every command, in the order they are given", () => {
    expect(createKeymap(DEFAULTS)).toEqual([
      { command: "edit.undo", shortcut: shortcut("mod+z"), context: "canvas" },
      { command: "edit.redo", shortcut: shortcut("mod+shift+z"), context: "canvas" },
      { command: "edit.redo", shortcut: shortcut("mod+y"), context: "canvas" },
      { command: "selection.delete", shortcut: shortcut("delete"), context: "canvas" },
      { command: "selection.delete", shortcut: shortcut("backspace"), context: "canvas" },
      { command: "text.commit", shortcut: shortcut("enter"), context: "text" },
      { command: "help.shortcuts", shortcut: shortcut("?"), context: null },
    ]);
  });

  it("should bind a command without a context to no context", () => {
    expect(createKeymap([{ command: "help.shortcuts", shortcuts: [shortcut("?")] }])).toEqual([
      { command: "help.shortcuts", shortcut: shortcut("?"), context: null },
    ]);
    expect(createKeymap([{ command: "help.shortcuts", shortcuts: [shortcut("?")], context: undefined }])).toEqual([
      { command: "help.shortcuts", shortcut: shortcut("?"), context: null },
    ]);
  });

  it("should bind nothing for an app without commands, or for a command without shortcuts", () => {
    expect(createKeymap([])).toEqual([]);
    expect(createKeymap([{ command: "edit.undo", shortcuts: [] }])).toEqual([]);
  });

  it("should bind the same without overrides as with none", () => {
    expect(createKeymap(DEFAULTS, {})).toEqual(createKeymap(DEFAULTS));
  });

  it("should bind the shortcuts the user left a command with in place of its defaults", () => {
    const keymap = createKeymap(DEFAULTS, { "edit.redo": [shortcut("mod+shift+y")] });

    expect(findShortcuts(keymap, "edit.redo")).toEqual([shortcut("mod+shift+y")]);
  });

  it("should bind a shortcut the user added, one they replaced and none of what they removed", () => {
    const keymap = createKeymap(DEFAULTS, {
      "edit.undo": [shortcut("mod+z"), shortcut("alt+backspace")],
      "edit.redo": [shortcut("mod+shift+z"), shortcut("f4")],
      "selection.delete": [shortcut("delete")],
    });

    expect(findShortcuts(keymap, "edit.undo")).toEqual([shortcut("mod+z"), shortcut("alt+backspace")]);
    expect(findShortcuts(keymap, "edit.redo")).toEqual([shortcut("mod+shift+z"), shortcut("f4")]);
    expect(findShortcuts(keymap, "selection.delete")).toEqual([shortcut("delete")]);
  });

  it("should bind nothing to a command the user left with no shortcut", () => {
    const keymap = createKeymap(DEFAULTS, { "edit.redo": [] });

    expect(findShortcuts(keymap, "edit.redo")).toEqual([]);
    expect(keymap).toHaveLength(5);
  });

  it("should leave the commands the user did not change with their defaults", () => {
    const keymap = createKeymap(DEFAULTS, { "edit.redo": [shortcut("f4")] });

    expect(findShortcuts(keymap, "edit.undo")).toEqual([shortcut("mod+z")]);
    expect(findShortcuts(keymap, "selection.delete")).toEqual([shortcut("delete"), shortcut("backspace")]);
  });

  it("should keep a command in its place and in its context when the user changes its shortcuts", () => {
    expect(createKeymap(DEFAULTS, { "edit.redo": [shortcut("f4")], "help.shortcuts": [shortcut("f1")] })).toEqual([
      { command: "edit.undo", shortcut: shortcut("mod+z"), context: "canvas" },
      { command: "edit.redo", shortcut: shortcut("f4"), context: "canvas" },
      { command: "selection.delete", shortcut: shortcut("delete"), context: "canvas" },
      { command: "selection.delete", shortcut: shortcut("backspace"), context: "canvas" },
      { command: "text.commit", shortcut: shortcut("enter"), context: "text" },
      { command: "help.shortcuts", shortcut: shortcut("f1"), context: null },
    ]);
  });

  it("should bind nothing for the overrides of a command the app does not have", () => {
    expect(createKeymap(DEFAULTS, { "view.rulers": [shortcut("mod+r")] })).toEqual(createKeymap(DEFAULTS));
  });

  it("should bind the defaults of a command that is called what every object answers to", () => {
    const defaults = [{ command: "constructor", shortcuts: [shortcut("c")] }, { command: "__proto__", shortcuts: [shortcut("p")] }];

    expect(createKeymap(defaults)).toEqual([
      { command: "constructor", shortcut: shortcut("c"), context: null },
      { command: "__proto__", shortcut: shortcut("p"), context: null },
    ]);
  });

  it("should change nothing of what it is given", () => {
    const defaults = Object.freeze([Object.freeze({ command: "edit.undo", shortcuts: Object.freeze([Object.freeze(shortcut("mod+z"))]) })]);
    const overrides = Object.freeze({ "edit.undo": Object.freeze([Object.freeze(shortcut("f4"))]) });

    expect(createKeymap(defaults, overrides)).toEqual([{ command: "edit.undo", shortcut: shortcut("f4"), context: null }]);
  });
});

describe("findShortcuts", () => {
  it("should find the shortcuts that run a command, in their order", () => {
    const keymap = createKeymap(DEFAULTS);

    expect(findShortcuts(keymap, "edit.undo")).toEqual([shortcut("mod+z")]);
    expect(findShortcuts(keymap, "edit.redo")).toEqual([shortcut("mod+shift+z"), shortcut("mod+y")]);
    expect(findShortcuts(keymap, "help.shortcuts")).toEqual([shortcut("?")]);
  });

  it("should find none for a command nothing runs", () => {
    expect(findShortcuts(createKeymap(DEFAULTS), "view.rulers")).toEqual([]);
    expect(findShortcuts(createKeymap(DEFAULTS, { "edit.undo": [] }), "edit.undo")).toEqual([]);
    expect(findShortcuts([], "edit.undo")).toEqual([]);
  });
});
