import type { ICommandDefault } from "../../src/types/keymap.type.ts";
import type { TOverrides } from "../../src/types/overrides.type.ts";
import type { IShortcut } from "../../src/types/shortcut.type.ts";

import { describe, expect, it } from "vitest";

import { bindShortcut, findOverride, rebindShortcut, resetCommand, unbindShortcut } from "../../src/helpers/overrides.helper.ts";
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
 * The commands of an app: one with a shortcut, one with two and one with none
 */
const DEFAULTS: ReadonlyArray<ICommandDefault> = freeze([
  { command: "edit.undo", shortcuts: [shortcut("mod+z")], context: "canvas" },
  { command: "edit.redo", shortcuts: [shortcut("mod+shift+z"), shortcut("mod+y")], context: "canvas" },
  { command: "view.rulers", shortcuts: [] },
]);

describe("findOverride", () => {
  it("should find the shortcuts the user left a command with", () => {
    const overrides = { "edit.undo": [shortcut("mod+z"), shortcut("alt+backspace")], "edit.redo": [shortcut("mod+y")] };

    expect(findOverride(overrides, "edit.undo")).toEqual([shortcut("mod+z"), shortcut("alt+backspace")]);
    expect(findOverride(overrides, "edit.redo")).toEqual([shortcut("mod+y")]);
  });

  it("should find the empty list of a command the user left with no shortcut", () => {
    expect(findOverride({ "edit.undo": [] }, "edit.undo")).toEqual([]);
  });

  it("should find nothing for a command the user left alone", () => {
    expect(findOverride({ "edit.undo": [shortcut("mod+z")] }, "edit.redo")).toBeNull();
    expect(findOverride({}, "edit.undo")).toBeNull();
  });

  it("should find nothing under a name every object answers to", () => {
    for (const command of ["constructor", "toString", "hasOwnProperty", "__proto__", "valueOf"]) {
      expect(findOverride({}, command)).toBeNull();
    }
  });

  it("should find the shortcuts of a command that is called what every object answers to", () => {
    const overrides = JSON.parse("{\"__proto__\":[],\"constructor\":[]}") as Record<string, Array<IShortcut>>;

    expect(findOverride(overrides, "__proto__")).toEqual([]);
    expect(findOverride(overrides, "constructor")).toEqual([]);
    expect(findOverride(overrides, "toString")).toBeNull();
  });
});

describe("bindShortcut", () => {
  it("should add a shortcut after the defaults of a command the user had left alone", () => {
    expect(bindShortcut(DEFAULTS, {}, "edit.undo", shortcut("alt+backspace"))).toEqual({
      "edit.undo": [shortcut("mod+z"), shortcut("alt+backspace")],
    });
    expect(bindShortcut(DEFAULTS, {}, "view.rulers", shortcut("mod+r"))).toEqual({ "view.rulers": [shortcut("mod+r")] });
  });

  it("should add a shortcut after the ones the user left a command with", () => {
    const overrides = { "edit.undo": [shortcut("f2"), shortcut("f3")] };

    expect(bindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("f4"))).toEqual({
      "edit.undo": [shortcut("f2"), shortcut("f3"), shortcut("f4")],
    });
  });

  it("should add a shortcut to a command the user had left with none", () => {
    expect(bindShortcut(DEFAULTS, { "edit.redo": [] }, "edit.redo", shortcut("f4"))).toEqual({ "edit.redo": [shortcut("f4")] });
  });

  it("should not add a shortcut the command has already, and give back the overrides it was given", () => {
    const none = {};
    const overrides = { "edit.redo": [shortcut("f4"), shortcut("f5")] };

    expect(bindShortcut(DEFAULTS, none, "edit.redo", shortcut("mod+y"))).toBe(none);
    expect(bindShortcut(DEFAULTS, overrides, "edit.redo", shortcut("f4"))).toBe(overrides);
    expect(overrides).toEqual({ "edit.redo": [shortcut("f4"), shortcut("f5")] });
  });

  it("should keep nothing for a command that is back to its defaults", () => {
    expect(bindShortcut(DEFAULTS, { "edit.undo": [] }, "edit.undo", shortcut("mod+z"))).toEqual({});
    expect(bindShortcut(DEFAULTS, { "edit.redo": [shortcut("mod+shift+z")] }, "edit.redo", shortcut("mod+y"))).toEqual({});
  });

  it("should keep the shortcuts of a command that has its defaults in another order", () => {
    expect(bindShortcut(DEFAULTS, { "edit.redo": [shortcut("mod+y")] }, "edit.redo", shortcut("mod+shift+z"))).toEqual({
      "edit.redo": [shortcut("mod+y"), shortcut("mod+shift+z")],
    });
  });

  it("should leave what the user did with other commands as it is, and where it is", () => {
    const overrides = { "edit.redo": [shortcut("f4")], "edit.undo": [shortcut("f2")], "view.grid": [shortcut("g")] };
    const bound = bindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("f3"));

    expect(bound).toEqual({ "edit.redo": [shortcut("f4")], "edit.undo": [shortcut("f2"), shortcut("f3")], "view.grid": [shortcut("g")] });
    expect(Object.keys(bound)).toEqual(["edit.redo", "edit.undo", "view.grid"]);
  });

  it("should add a shortcut to a command the app does not have", () => {
    expect(bindShortcut(DEFAULTS, {}, "view.grid", shortcut("g"))).toEqual({ "view.grid": [shortcut("g")] });
    expect(bindShortcut(DEFAULTS, { "view.grid": [shortcut("g")] }, "view.grid", shortcut("mod+g"))).toEqual({
      "view.grid": [shortcut("g"), shortcut("mod+g")],
    });
  });

  it("should add a shortcut to a command that is called what every object answers to", () => {
    const bound = bindShortcut(DEFAULTS, {}, "__proto__", shortcut("p"));

    expect(Object.keys(bound)).toEqual(["__proto__"]);
    expect(findOverride(bound, "__proto__")).toEqual([shortcut("p")]);
    expect(Object.getPrototypeOf(bound)).toBe(Object.prototype);
    expect(findOverride(bindShortcut(DEFAULTS, bound, "__proto__", shortcut("q")), "__proto__")).toEqual([shortcut("p"), shortcut("q")]);
  });

  it("should change nothing of what it is given", () => {
    const overrides: TOverrides = freeze({ "edit.undo": [shortcut("f2")] });

    expect(bindShortcut(DEFAULTS, overrides, "edit.undo", freeze(shortcut("f3")))).toEqual({ "edit.undo": [shortcut("f2"), shortcut("f3")] });
    expect(overrides).toEqual({ "edit.undo": [shortcut("f2")] });
  });
});

describe("unbindShortcut", () => {
  it("should remove one of the defaults of a command the user had left alone", () => {
    expect(unbindShortcut(DEFAULTS, {}, "edit.redo", shortcut("mod+y"))).toEqual({ "edit.redo": [shortcut("mod+shift+z")] });
    expect(unbindShortcut(DEFAULTS, {}, "edit.redo", shortcut("mod+shift+z"))).toEqual({ "edit.redo": [shortcut("mod+y")] });
  });

  it("should remove one of the shortcuts the user left a command with", () => {
    const overrides = { "edit.undo": [shortcut("f2"), shortcut("f3"), shortcut("f4")] };

    expect(unbindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("f3"))).toEqual({ "edit.undo": [shortcut("f2"), shortcut("f4")] });
  });

  it("should leave a command with none when its last shortcut is removed, not give it its defaults back", () => {
    expect(unbindShortcut(DEFAULTS, {}, "edit.undo", shortcut("mod+z"))).toEqual({ "edit.undo": [] });
    expect(unbindShortcut(DEFAULTS, { "edit.undo": [shortcut("f2")] }, "edit.undo", shortcut("f2"))).toEqual({ "edit.undo": [] });
  });

  it("should give back the overrides it was given when the command does not have the shortcut", () => {
    const none = {};
    const overrides = { "edit.undo": [shortcut("f2")] };

    expect(unbindShortcut(DEFAULTS, none, "edit.undo", shortcut("f2"))).toBe(none);
    expect(unbindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("mod+z"))).toBe(overrides);
    expect(unbindShortcut(DEFAULTS, overrides, "edit.redo", shortcut("f2"))).toBe(overrides);
    expect(unbindShortcut(DEFAULTS, overrides, "view.rulers", shortcut("f2"))).toBe(overrides);
    expect(overrides).toEqual({ "edit.undo": [shortcut("f2")] });
  });

  it("should keep nothing for a command neither the app nor the user has", () => {
    const overrides = { "edit.undo": [shortcut("f2")] };

    expect(unbindShortcut(DEFAULTS, overrides, "view.grid", shortcut("g"))).toBe(overrides);
  });

  it("should keep nothing for a command that is back to its defaults", () => {
    expect(unbindShortcut(DEFAULTS, { "edit.undo": [shortcut("mod+z"), shortcut("f2")] }, "edit.undo", shortcut("f2"))).toEqual({});
    expect(unbindShortcut(DEFAULTS, { "view.rulers": [shortcut("mod+r")] }, "view.rulers", shortcut("mod+r"))).toEqual({});
  });

  it("should leave each shortcut once in a list that had one twice", () => {
    const overrides = { "edit.undo": [shortcut("f2"), shortcut("f3"), shortcut("f2"), shortcut("f4")] };

    expect(unbindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("f4"))).toEqual({ "edit.undo": [shortcut("f2"), shortcut("f3")] });
    expect(bindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("f5"))).toEqual({
      "edit.undo": [shortcut("f2"), shortcut("f3"), shortcut("f4"), shortcut("f5")],
    });
  });

  it("should remove a shortcut that is there more than once altogether", () => {
    const overrides = { "edit.undo": [shortcut("f2"), shortcut("f3"), shortcut("f2")] };

    expect(unbindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("f2"))).toEqual({ "edit.undo": [shortcut("f3")] });
  });

  it("should keep the empty list of a command the app does not have, which is another build's to give defaults", () => {
    expect(unbindShortcut(DEFAULTS, { "view.grid": [shortcut("g")] }, "view.grid", shortcut("g"))).toEqual({ "view.grid": [] });
  });

  it("should change nothing of what it is given", () => {
    const overrides: TOverrides = freeze({ "edit.undo": [shortcut("f2"), shortcut("f3")] });

    expect(unbindShortcut(DEFAULTS, overrides, "edit.undo", freeze(shortcut("f3")))).toEqual({ "edit.undo": [shortcut("f2")] });
    expect(overrides).toEqual({ "edit.undo": [shortcut("f2"), shortcut("f3")] });
  });
});

describe("rebindShortcut", () => {
  it("should put a shortcut in the place of one of the defaults", () => {
    expect(rebindShortcut(DEFAULTS, {}, "edit.redo", shortcut("mod+shift+z"), shortcut("f4"))).toEqual({
      "edit.redo": [shortcut("f4"), shortcut("mod+y")],
    });
    expect(rebindShortcut(DEFAULTS, {}, "edit.redo", shortcut("mod+y"), shortcut("f4"))).toEqual({
      "edit.redo": [shortcut("mod+shift+z"), shortcut("f4")],
    });
  });

  it("should put a shortcut in the place of one the user left a command with", () => {
    const overrides = { "edit.undo": [shortcut("f2"), shortcut("f3"), shortcut("f4")] };

    expect(rebindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("f3"), shortcut("f5"))).toEqual({
      "edit.undo": [shortcut("f2"), shortcut("f5"), shortcut("f4")],
    });
  });

  it("should give back the overrides it was given when the command does not have the shortcut to replace", () => {
    const none = {};
    const overrides = { "edit.undo": [shortcut("f2")] };

    expect(rebindShortcut(DEFAULTS, none, "edit.undo", shortcut("f2"), shortcut("f3"))).toBe(none);
    expect(rebindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("mod+z"), shortcut("f3"))).toBe(overrides);
    expect(rebindShortcut(DEFAULTS, overrides, "view.rulers", shortcut("mod+r"), shortcut("r"))).toBe(overrides);
    expect(rebindShortcut(DEFAULTS, overrides, "view.grid", shortcut("g"), shortcut("mod+g"))).toBe(overrides);
    expect(overrides).toEqual({ "edit.undo": [shortcut("f2")] });
  });

  it("should give back the overrides it was given when a shortcut is replaced with itself", () => {
    const none = {};
    const overrides = { "edit.undo": [shortcut("f2")] };

    expect(rebindShortcut(DEFAULTS, none, "edit.undo", shortcut("mod+z"), shortcut("mod+z"))).toBe(none);
    expect(rebindShortcut(DEFAULTS, overrides, "edit.undo", shortcut("f2"), shortcut("f2"))).toBe(overrides);
  });

  it("should not leave a command with twice the shortcut it had already", () => {
    expect(rebindShortcut(DEFAULTS, {}, "edit.redo", shortcut("mod+y"), shortcut("mod+shift+z"))).toEqual({
      "edit.redo": [shortcut("mod+shift+z")],
    });
    expect(rebindShortcut(DEFAULTS, {}, "edit.redo", shortcut("mod+shift+z"), shortcut("mod+y"))).toEqual({
      "edit.redo": [shortcut("mod+y")],
    });
  });

  it("should keep nothing for a command that is back to its defaults", () => {
    expect(rebindShortcut(DEFAULTS, { "edit.undo": [shortcut("f2")] }, "edit.undo", shortcut("f2"), shortcut("mod+z"))).toEqual({});
  });

  it("should change nothing of what it is given", () => {
    const overrides: TOverrides = freeze({ "edit.undo": [shortcut("f2"), shortcut("f3")] });

    expect(rebindShortcut(DEFAULTS, overrides, "edit.undo", freeze(shortcut("f2")), freeze(shortcut("f4")))).toEqual({
      "edit.undo": [shortcut("f4"), shortcut("f3")],
    });
    expect(overrides).toEqual({ "edit.undo": [shortcut("f2"), shortcut("f3")] });
  });
});

describe("resetCommand", () => {
  it("should forget what the user left a command with", () => {
    expect(resetCommand({ "edit.undo": [shortcut("f2")] }, "edit.undo")).toEqual({});
    expect(resetCommand({ "edit.undo": [] }, "edit.undo")).toEqual({});
  });

  it("should leave what the user did with other commands as it is", () => {
    const overrides = { "edit.undo": [shortcut("f2")], "edit.redo": [shortcut("f4")], "view.grid": [] };

    expect(resetCommand(overrides, "edit.redo")).toEqual({ "edit.undo": [shortcut("f2")], "view.grid": [] });
  });

  it("should give back the overrides it was given for a command the user had left alone", () => {
    const none = {};
    const overrides = { "edit.undo": [shortcut("f2")] };

    expect(resetCommand(overrides, "edit.redo")).toBe(overrides);
    expect(resetCommand(none, "edit.undo")).toBe(none);
    expect(resetCommand(overrides, "constructor")).toBe(overrides);
    expect(overrides).toEqual({ "edit.undo": [shortcut("f2")] });
  });

  it("should change nothing of what it is given", () => {
    const overrides: TOverrides = freeze({ "edit.undo": [shortcut("f2")], "edit.redo": [shortcut("f4")] });

    expect(resetCommand(overrides, "edit.undo")).toEqual({ "edit.redo": [shortcut("f4")] });
    expect(overrides).toEqual({ "edit.undo": [shortcut("f2")], "edit.redo": [shortcut("f4")] });
  });
});
