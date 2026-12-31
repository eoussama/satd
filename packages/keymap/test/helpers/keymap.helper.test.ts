import type { ICommandDefault } from "../../src/types/keymap.type.ts";
import type { IShortcut } from "../../src/types/shortcut.type.ts";

import { describe, expect, it } from "vitest";

import { createKeymap, findConflicts, findShortcuts, resolveCommand } from "../../src/helpers/keymap.helper.ts";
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

  it("should keep a command in its place and in its context when the user changes its shortcuts, and tell those it was given from its own", () => {
    expect(createKeymap(DEFAULTS, { "edit.redo": [shortcut("mod+y"), shortcut("f4")], "help.shortcuts": [shortcut("f1")] })).toEqual([
      { command: "edit.undo", shortcut: shortcut("mod+z"), context: "canvas" },
      { command: "edit.redo", shortcut: shortcut("mod+y"), context: "canvas" },
      { command: "edit.redo", shortcut: shortcut("f4"), context: "canvas", isGiven: true },
      { command: "selection.delete", shortcut: shortcut("delete"), context: "canvas" },
      { command: "selection.delete", shortcut: shortcut("backspace"), context: "canvas" },
      { command: "text.commit", shortcut: shortcut("enter"), context: "text" },
      { command: "help.shortcuts", shortcut: shortcut("f1"), context: null, isGiven: true },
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

    expect(createKeymap(defaults, overrides)).toEqual([{ command: "edit.undo", shortcut: shortcut("f4"), context: null, isGiven: true }]);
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

describe("resolveCommand", () => {
  it("should find the command a shortcut runs in the context it is pressed in", () => {
    const keymap = createKeymap(DEFAULTS);

    expect(resolveCommand(keymap, shortcut("mod+z"), "canvas")).toBe("edit.undo");
    expect(resolveCommand(keymap, shortcut("enter"), "text")).toBe("text.commit");
  });

  it("should find a command by any of its shortcuts", () => {
    const keymap = createKeymap(DEFAULTS);

    expect(resolveCommand(keymap, shortcut("mod+shift+z"), "canvas")).toBe("edit.redo");
    expect(resolveCommand(keymap, shortcut("mod+y"), "canvas")).toBe("edit.redo");
  });

  it("should find nothing for a shortcut that runs no command", () => {
    const keymap = createKeymap(DEFAULTS);

    expect(resolveCommand(keymap, shortcut("mod+k"), "canvas")).toBeNull();
    expect(resolveCommand(keymap, shortcut("mod+k"))).toBeNull();
    expect(resolveCommand([], shortcut("mod+z"), "canvas")).toBeNull();
  });

  it("should find nothing for a shortcut that only runs a command in another context", () => {
    const keymap = createKeymap(DEFAULTS);

    expect(resolveCommand(keymap, shortcut("mod+z"), "text")).toBeNull();
    expect(resolveCommand(keymap, shortcut("enter"), "canvas")).toBeNull();
    expect(resolveCommand(keymap, shortcut("mod+z"), "layers")).toBeNull();
  });

  it("should find nothing in no context for a shortcut that runs a command in one", () => {
    const keymap = createKeymap(DEFAULTS);

    expect(resolveCommand(keymap, shortcut("mod+z"))).toBeNull();
    expect(resolveCommand(keymap, shortcut("mod+z"), null)).toBeNull();
  });

  it("should find a command that has no context in every context, and in none", () => {
    const keymap = createKeymap(DEFAULTS);

    expect(resolveCommand(keymap, shortcut("?"), "canvas")).toBe("help.shortcuts");
    expect(resolveCommand(keymap, shortcut("?"), "text")).toBe("help.shortcuts");
    expect(resolveCommand(keymap, shortcut("?"), "layers")).toBe("help.shortcuts");
    expect(resolveCommand(keymap, shortcut("?"))).toBe("help.shortcuts");
  });

  it("should tell a shortcut from one that holds another modifier with the same key", () => {
    const keymap = createKeymap(DEFAULTS);

    expect(resolveCommand(keymap, shortcut("z"), "canvas")).toBeNull();
    expect(resolveCommand(keymap, shortcut("mod+alt+z"), "canvas")).toBeNull();
    expect(resolveCommand(keymap, shortcut("mod+alt+shift+z"), "canvas")).toBeNull();
  });

  it("should find a different command for the same shortcut in each context that has one", () => {
    const keymap = createKeymap([
      { command: "selection.edit", shortcuts: [shortcut("enter")], context: "canvas" },
      { command: "text.commit", shortcuts: [shortcut("enter")], context: "text" },
    ]);

    expect(resolveCommand(keymap, shortcut("enter"), "canvas")).toBe("selection.edit");
    expect(resolveCommand(keymap, shortcut("enter"), "text")).toBe("text.commit");
  });

  it("should find the command of the context before the one that runs everywhere, whichever comes first", () => {
    const everywhere = { command: "app.close", shortcuts: [shortcut("escape")] };
    const text = { command: "text.cancel", shortcuts: [shortcut("escape")], context: "text" };

    for (const keymap of [createKeymap([everywhere, text]), createKeymap([text, everywhere])]) {
      expect(resolveCommand(keymap, shortcut("escape"), "text")).toBe("text.cancel");
      expect(resolveCommand(keymap, shortcut("escape"), "canvas")).toBe("app.close");
      expect(resolveCommand(keymap, shortcut("escape"))).toBe("app.close");
    }
  });

  it("should find the first of two commands the same shortcut runs in the same context", () => {
    const keymap = createKeymap([
      { command: "edit.duplicate", shortcuts: [shortcut("mod+d")], context: "canvas" },
      { command: "selection.clear", shortcuts: [shortcut("mod+d")], context: "canvas" },
    ]);

    expect(resolveCommand(keymap, shortcut("mod+d"), "canvas")).toBe("edit.duplicate");
  });

  it("should find the command the user gave a shortcut to before one that has it by default, wherever each is listed", () => {
    const defaults = [{ command: "edit.group", shortcuts: [shortcut("mod+g")] }, { command: "view.grid", shortcuts: [shortcut("g")] }];

    expect(resolveCommand(createKeymap(defaults, { "view.grid": [shortcut("mod+g")] }), shortcut("mod+g"))).toBe("view.grid");
    expect(resolveCommand(createKeymap(defaults, { "edit.group": [shortcut("g")] }), shortcut("g"))).toBe("edit.group");
    // The other is still only by default under the shortcut when the user gives it one more.
    expect(resolveCommand(createKeymap(defaults, { "edit.group": [shortcut("mod+g"), shortcut("f6")], "view.grid": [shortcut("mod+g")] }), shortcut("mod+g"))).toBe("view.grid");
  });

  it("should follow the user's overrides", () => {
    const keymap = createKeymap(DEFAULTS, { "edit.redo": [shortcut("f4")] });

    expect(resolveCommand(keymap, shortcut("f4"), "canvas")).toBe("edit.redo");
    expect(resolveCommand(keymap, shortcut("mod+y"), "canvas")).toBeNull();
    expect(resolveCommand(keymap, shortcut("mod+shift+z"), "canvas")).toBeNull();
  });
});

describe("findConflicts", () => {
  it("should find none where every shortcut runs one command", () => {
    expect(findConflicts(createKeymap(DEFAULTS))).toEqual([]);
    expect(findConflicts([])).toEqual([]);
  });

  it("should find a shortcut two commands have in the same context", () => {
    const keymap = createKeymap([
      { command: "edit.duplicate", shortcuts: [shortcut("mod+d")], context: "canvas" },
      { command: "edit.undo", shortcuts: [shortcut("mod+z")], context: "canvas" },
      { command: "selection.clear", shortcuts: [shortcut("escape"), shortcut("mod+d")], context: "canvas" },
    ]);

    expect(findConflicts(keymap)).toEqual([
      { shortcut: shortcut("mod+d"), context: "canvas", commands: ["edit.duplicate", "selection.clear"] },
    ]);
  });

  it("should find a shortcut two commands without a context have", () => {
    const keymap = createKeymap([
      { command: "help.shortcuts", shortcuts: [shortcut("?")] },
      { command: "help.about", shortcuts: [shortcut("?")] },
    ]);

    expect(findConflicts(keymap)).toEqual([
      { shortcut: shortcut("?"), context: null, commands: ["help.shortcuts", "help.about"] },
    ]);
  });

  it("should tell every command that has the shortcut, the one it runs first", () => {
    const keymap = createKeymap([
      { command: "tool.select", shortcuts: [shortcut("v")], context: "canvas" },
      { command: "tool.move", shortcuts: [shortcut("v")], context: "canvas" },
      { command: "edit.paste", shortcuts: [shortcut("v")], context: "canvas" },
    ]);
    const [conflict] = findConflicts(keymap);

    expect(conflict?.commands).toEqual(["tool.select", "tool.move", "edit.paste"]);
    expect(resolveCommand(keymap, shortcut("v"), "canvas")).toBe(conflict?.commands[0]);
  });

  it("should tell the command first that the user gave the shortcut, which is the one it runs", () => {
    const keymap = createKeymap(DEFAULTS, { "selection.delete": [shortcut("delete"), shortcut("mod+z")] });

    expect(findConflicts(keymap)).toEqual([{ shortcut: shortcut("mod+z"), context: "canvas", commands: ["selection.delete", "edit.undo"] }]);
    expect(resolveCommand(keymap, shortcut("mod+z"), "canvas")).toBe("selection.delete");
  });

  it("should find each shortcut once, in the order the keymap comes to them", () => {
    const keymap = createKeymap([
      { command: "one", shortcuts: [shortcut("a"), shortcut("b")], context: "canvas" },
      { command: "two", shortcuts: [shortcut("b"), shortcut("a")], context: "canvas" },
      { command: "three", shortcuts: [shortcut("b")], context: "canvas" },
    ]);

    expect(findConflicts(keymap)).toEqual([
      { shortcut: shortcut("a"), context: "canvas", commands: ["one", "two"] },
      { shortcut: shortcut("b"), context: "canvas", commands: ["one", "two", "three"] },
    ]);
  });

  it("should find none for a shortcut two commands have in different contexts", () => {
    const keymap = createKeymap([
      { command: "selection.edit", shortcuts: [shortcut("enter")], context: "canvas" },
      { command: "text.commit", shortcuts: [shortcut("enter")], context: "text" },
    ]);

    expect(findConflicts(keymap)).toEqual([]);
  });

  it("should find none for a shortcut one command has in a context and another has without one", () => {
    const keymap = createKeymap([
      { command: "app.close", shortcuts: [shortcut("escape")] },
      { command: "text.cancel", shortcuts: [shortcut("escape")], context: "text" },
    ]);

    expect(findConflicts(keymap)).toEqual([]);
  });

  it("should find the same shortcut once for each context it is shared in", () => {
    const keymap = createKeymap([
      { command: "one", shortcuts: [shortcut("a")], context: "canvas" },
      { command: "two", shortcuts: [shortcut("a")], context: "canvas" },
      { command: "three", shortcuts: [shortcut("a")], context: "text" },
      { command: "four", shortcuts: [shortcut("a")], context: "text" },
    ]);

    expect(findConflicts(keymap)).toEqual([
      { shortcut: shortcut("a"), context: "canvas", commands: ["one", "two"] },
      { shortcut: shortcut("a"), context: "text", commands: ["three", "four"] },
    ]);
  });

  it("should find none for two shortcuts that hold different modifiers with the same key", () => {
    const keymap = createKeymap([
      { command: "edit.undo", shortcuts: [shortcut("mod+z")], context: "canvas" },
      { command: "edit.redo", shortcuts: [shortcut("mod+shift+z")], context: "canvas" },
      { command: "view.zoom", shortcuts: [shortcut("z")], context: "canvas" },
    ]);

    expect(findConflicts(keymap)).toEqual([]);
  });

  it("should find none for a command that has the same shortcut twice", () => {
    const keymap = createKeymap([{ command: "edit.undo", shortcuts: [shortcut("mod+z"), shortcut("mod+z")], context: "canvas" }]);

    expect(findConflicts(keymap)).toEqual([]);
  });

  it("should tell a command once that has the shared shortcut twice", () => {
    const keymap = createKeymap([
      { command: "edit.undo", shortcuts: [shortcut("mod+z"), shortcut("mod+z")], context: "canvas" },
      { command: "view.zoom", shortcuts: [shortcut("mod+z")], context: "canvas" },
    ]);

    expect(findConflicts(keymap)).toEqual([
      { shortcut: shortcut("mod+z"), context: "canvas", commands: ["edit.undo", "view.zoom"] },
    ]);
  });

  it("should find a shortcut the user gave a command that another command has", () => {
    const keymap = createKeymap(DEFAULTS, { "edit.undo": [shortcut("mod+z"), shortcut("mod+y")] });

    expect(findConflicts(keymap)).toEqual([
      { shortcut: shortcut("mod+y"), context: "canvas", commands: ["edit.undo", "edit.redo"] },
    ]);
  });
});
