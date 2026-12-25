import type { ICommandDefault } from "../../src/types/keymap.type.ts";
import type { TOverrides } from "../../src/types/overrides.type.ts";
import type { IShortcut } from "../../src/types/shortcut.type.ts";

import { describe, expect, it } from "vitest";

import { OverridesError } from "../../src/errors/overrides.error.ts";
import {
  bindShortcut,
  findOverride,
  findUnknownCommands,
  parseOverrides,
  rebindShortcut,
  resetCommand,
  serializeOverrides,
  unbindShortcut,
} from "../../src/helpers/overrides.helper.ts";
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

/**
 * @description
 * What a user left three commands with: one with two shortcuts, one with none, and one the app does not have
 */
const OVERRIDES: TOverrides = freeze({
  "edit.undo": [shortcut("mod+z"), shortcut("alt+backspace")],
  "edit.redo": [],
  "view.grid": [shortcut("mod+alt+plus"), shortcut("?"), shortcut("shift+f12")],
});

/**
 * @description
 * Write what is saved for a list of commands, the way the format has it
 *
 * @param overrides - What is saved under each command, which need not be what the format expects
 * @returns The JSON text
 */
function write(overrides: unknown): string {
  return JSON.stringify({ version: 1, overrides });
}

/**
 * @description
 * Read the problems a text is refused for, which fails the test when the text is read
 *
 * @param text - The text to read
 * @returns What the error holds
 */
function problems(text: string): OverridesError["problems"] {
  const [error, overrides] = parseOverrides(text);

  expect(overrides).toBeNull();
  expect(error).toBeInstanceOf(OverridesError);

  return error!.problems;
}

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

  it("should keep the one shortcut of a command whose two defaults write the same when put end to end", () => {
    const defaults = [{ command: "view.rulers", shortcuts: [shortcut("f1"), shortcut("2")] }];

    expect(bindShortcut(defaults, { "view.rulers": [] }, "view.rulers", shortcut("f12"))).toEqual({ "view.rulers": [shortcut("f12")] });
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

describe("findUnknownCommands", () => {
  it("should find none when the app has every command the user has shortcuts for", () => {
    expect(findUnknownCommands(DEFAULTS, {})).toEqual([]);
    expect(findUnknownCommands(DEFAULTS, { "edit.undo": [shortcut("f2")], "view.rulers": [] })).toEqual([]);
  });

  it("should find the commands the app does not have, in the order the overrides have them", () => {
    expect(findUnknownCommands(DEFAULTS, OVERRIDES)).toEqual(["view.grid"]);
    expect(findUnknownCommands(DEFAULTS, { "view.snap": [], "edit.undo": [], "view.grid": [shortcut("g")] })).toEqual(["view.snap", "view.grid"]);
    expect(findUnknownCommands([], OVERRIDES)).toEqual(["edit.undo", "edit.redo", "view.grid"]);
  });

  it("should find a command the app does not have that is called what every object answers to", () => {
    const [, overrides] = parseOverrides("{\"version\":1,\"overrides\":{\"__proto__\":[],\"toString\":[]}}");

    expect(findUnknownCommands(DEFAULTS, overrides!)).toEqual(["__proto__", "toString"]);
  });

  it("should find them still after the user changes and saves their shortcuts", () => {
    const changed = unbindShortcut(DEFAULTS, bindShortcut(DEFAULTS, OVERRIDES, "edit.redo", shortcut("f4")), "edit.undo", shortcut("mod+z"));
    const [, read] = parseOverrides(serializeOverrides(resetCommand(changed, "edit.redo")));

    expect(findUnknownCommands(DEFAULTS, read!)).toEqual(["view.grid"]);
    expect(findOverride(read!, "view.grid")).toEqual(findOverride(OVERRIDES, "view.grid"));
  });
});

describe("serializeOverrides", () => {
  it("should write JSON that holds every shortcut as its text, under its command", () => {
    expect(JSON.parse(serializeOverrides(OVERRIDES))).toEqual({
      version: 1,
      overrides: {
        "edit.undo": ["mod+z", "alt+backspace"],
        "edit.redo": [],
        "view.grid": ["mod+alt+plus", "?", "shift+f12"],
      },
    });
  });

  it("should indent by two spaces, with the version first", () => {
    expect(serializeOverrides({})).toBe("{\n  \"version\": 1,\n  \"overrides\": {}\n}");
    expect(serializeOverrides({ "edit.undo": [shortcut("mod+z")] })).toBe([
      "{",
      "  \"version\": 1,",
      "  \"overrides\": {",
      "    \"edit.undo\": [",
      "      \"mod+z\"",
      "    ]",
      "  }",
      "}",
    ].join("\n"));
  });

  it("should write a command that is called what every object answers to", () => {
    const overrides = bindShortcut(DEFAULTS, {}, "__proto__", shortcut("p"));

    expect(serializeOverrides(overrides)).toContain("\"__proto__\": [");
  });

  it("should change nothing of what it is given", () => {
    const overrides: TOverrides = freeze({ "edit.undo": [shortcut("mod+z")], "edit.redo": [] });

    expect(JSON.parse(serializeOverrides(overrides))).toEqual({ version: 1, overrides: { "edit.undo": ["mod+z"], "edit.redo": [] } });
    expect(overrides).toEqual({ "edit.undo": [shortcut("mod+z")], "edit.redo": [] });
  });
});

describe("parseOverrides", () => {
  it("should read back the shortcuts that were written", () => {
    expect(parseOverrides(serializeOverrides(OVERRIDES))).toEqual([null, OVERRIDES]);
    expect(parseOverrides(serializeOverrides({}))).toEqual([null, {}]);
  });

  it("should read shortcuts that write back as the same text", () => {
    const text = serializeOverrides(OVERRIDES);
    const [, overrides] = parseOverrides(text);

    expect(overrides).not.toBeNull();
    expect(serializeOverrides(overrides!)).toBe(text);
  });

  it("should keep the commands in the order they were saved in", () => {
    const [, overrides] = parseOverrides(serializeOverrides(OVERRIDES));

    expect(Object.keys(overrides!)).toEqual(["edit.undo", "edit.redo", "view.grid"]);
  });

  it("should keep the empty list of a command the user left with no shortcut", () => {
    expect(parseOverrides(write({ "edit.undo": [] }))).toEqual([null, { "edit.undo": [] }]);
  });

  it("should keep the shortcuts of a command no app is known to have", () => {
    expect(parseOverrides(write({ "command.of.a.newer.build": ["f9"] }))).toEqual([null, { "command.of.a.newer.build": [shortcut("f9")] }]);
  });

  it("should read a shortcut written in another case, order or spacing", () => {
    expect(parseOverrides(write({ "edit.redo": ["Shift + Mod + Z", " F4 "] }))).toEqual([null, {
      "edit.redo": [shortcut("mod+shift+z"), shortcut("f4")],
    }]);
  });

  it("should read a shortcut a command has twice once", () => {
    expect(parseOverrides(write({ "edit.undo": ["mod+z", "mod+z"] }))).toEqual([null, {
      "edit.undo": [shortcut("mod+z")],
    }]);
  });

  it("should keep the first of the copies where it is, and the other shortcuts in the order they are written in", () => {
    expect(parseOverrides(write({ "edit.redo": ["f4", "mod+y", "f4", "mod+shift+z", "mod+y", "f4"] }))).toEqual([null, {
      "edit.redo": [shortcut("f4"), shortcut("mod+y"), shortcut("mod+shift+z")],
    }]);
  });

  it("should take two spellings of one shortcut for the same one", () => {
    expect(parseOverrides(write({ "edit.redo": ["mod+shift+z", "Shift + Mod + Z", " MOD+SHIFT+Z "] }))).toEqual([null, {
      "edit.redo": [shortcut("mod+shift+z")],
    }]);
  });

  it("should keep a shortcut that two commands have under both", () => {
    expect(parseOverrides(write({ "edit.undo": ["mod+z"], "edit.redo": ["mod+z", "mod+z"] }))).toEqual([null, {
      "edit.undo": [shortcut("mod+z")],
      "edit.redo": [shortcut("mod+z")],
    }]);
  });

  it("should write back what it read of a shortcut written twice with that shortcut once", () => {
    const [, overrides] = parseOverrides(write({ "edit.undo": ["mod+z", "f2", "mod+z"] }));

    expect(JSON.parse(serializeOverrides(overrides!))).toEqual({ version: 1, overrides: { "edit.undo": ["mod+z", "f2"] } });
  });

  it("should read a list of 200,000 shortcuts that are two, going through it once", () => {
    const [error, overrides] = parseOverrides(write({ "edit.undo": [...Array.from<string>({ length: 100000 }).fill("mod+z"), ...Array.from<string>({ length: 100000 }).fill("f2")] }));

    expect(error).toBeNull();
    expect(overrides).toEqual({ "edit.undo": [shortcut("mod+z"), shortcut("f2")] });
  });

  it("should still tell of what is not a shortcut among the copies", () => {
    const [error, overrides] = parseOverrides(write({ "edit.undo": ["mod+z", "mod+z", 5] }));

    expect(error?.problems).toEqual([{ path: "overrides[\"edit.undo\"][2]", message: "expected a string" }]);
    expect(overrides).toBeNull();
  });

  it("should leave out whatever the format does not hold", () => {
    const text = JSON.stringify({ version: 1, theme: "dark", overrides: { "edit.undo": ["mod+z"] }, sequences: [["g", "g"]] });

    expect(parseOverrides(text)).toEqual([null, { "edit.undo": [shortcut("mod+z")] }]);
  });

  it("should read a command that is called what every object answers to, as a command", () => {
    const [error, overrides] = parseOverrides("{\"version\":1,\"overrides\":{\"__proto__\":[\"p\"],\"constructor\":[\"c\"]}}");

    expect(error).toBeNull();
    expect(Object.keys(overrides!)).toEqual(["__proto__", "constructor"]);
    expect(findOverride(overrides!, "__proto__")).toEqual([shortcut("p")]);
    expect(findOverride(overrides!, "constructor")).toEqual([shortcut("c")]);
    expect(Object.getPrototypeOf(overrides)).toBe(Object.prototype);
    expect(findOverride({}, "p")).toBeNull();
  });

  it("should return an error for text that is not JSON", () => {
    for (const text of ["", "{", "not json", "{\"version\":1,}", "undefined"]) {
      expect(problems(text)).toEqual([{ path: "", message: "expected JSON" }]);
    }
  });

  it("should return an error for JSON that is not an object", () => {
    for (const text of ["null", "[]", "42", "\"overrides\"", "true"]) {
      expect(problems(text)).toEqual([{ path: "", message: "expected an object" }]);
    }
  });

  it("should return an error for another version of the format, and read no further", () => {
    for (const version of [0, 2, "1", null, [1]]) {
      expect(problems(JSON.stringify({ version, overrides: "not looked at" }))).toEqual([{ path: "version", message: "expected 1" }]);
    }

    expect(problems("{\"overrides\":{}}")).toEqual([{ path: "version", message: "expected 1" }]);
    expect(problems("{}")).toEqual([{ path: "version", message: "expected 1" }]);
  });

  it("should return an error when the commands are not in an object", () => {
    for (const overrides of [null, [], "edit.undo", 3, true]) {
      expect(problems(write(overrides))).toEqual([{ path: "overrides", message: "expected an object" }]);
    }

    expect(problems("{\"version\":1}")).toEqual([{ path: "overrides", message: "expected an object" }]);
  });

  it("should return an error for a command whose shortcuts are not in a list", () => {
    for (const shortcuts of ["mod+z", null, {}, 5, true]) {
      expect(problems(write({ "edit.undo": shortcuts }))).toEqual([{ path: "overrides[\"edit.undo\"]", message: "expected a list" }]);
    }
  });

  it("should return an error for a shortcut that is not a text", () => {
    for (const item of [5, null, true, ["mod+z"], { key: "z" }]) {
      expect(problems(write({ "edit.undo": ["mod+z", item] }))).toEqual([{ path: "overrides[\"edit.undo\"][1]", message: "expected a string" }]);
    }
  });

  it("should return an error for a text that is not a shortcut, which says why", () => {
    expect(problems(write({ "edit.undo": ["ctrl+z"] }))).toEqual([{
      path: "overrides[\"edit.undo\"][0]",
      message: "\"ctrl+z\" is not a shortcut: \"ctrl\" is neither a modifier nor a key",
    }]);
    expect(problems(write({ "edit.undo": ["mod+z", ""] }))).toEqual([{
      path: "overrides[\"edit.undo\"][1]",
      message: "\"\" is not a shortcut: it is empty",
    }]);
    expect(problems(write({ "help.shortcuts": ["shift+?"] }))).toEqual([{
      path: "overrides[\"help.shortcuts\"][0]",
      message: "\"shift+?\" is not a shortcut: Shift is part of what types a symbol, so \"shift\" does not go with \"?\"",
    }]);
  });

  it("should tell where the shortcuts of a command with a name of any kind are", () => {
    expect(problems(write({ "": 1 }))).toEqual([{ path: "overrides[\"\"]", message: "expected a list" }]);
    expect(problems(write({ "a \"b\"": [1] }))).toEqual([{ path: "overrides[\"a \\\"b\\\"\"][0]", message: "expected a string" }]);
  });

  it("should list everything wrong with a text, in the order it is in", () => {
    const text = write({
      "edit.undo": ["mod+z", 5, "cmd+z"],
      "edit.redo": "mod+y",
      "view.grid": ["g"],
      "view.rulers": [null],
    });

    expect(problems(text)).toEqual([
      { path: "overrides[\"edit.undo\"][1]", message: "expected a string" },
      { path: "overrides[\"edit.undo\"][2]", message: "\"cmd+z\" is not a shortcut: \"cmd\" is neither a modifier nor a key" },
      { path: "overrides[\"edit.redo\"]", message: "expected a list" },
      { path: "overrides[\"view.rulers\"][0]", message: "expected a string" },
    ]);
  });

  it("should return no shortcut at all when anything is wrong", () => {
    const [error, overrides] = parseOverrides(write({ "edit.undo": ["mod+z"], "edit.redo": ["nonsense"] }));

    expect(error).toBeInstanceOf(OverridesError);
    expect(error?.message).toBe("The shortcuts cannot be read. overrides[\"edit.redo\"][0]: \"nonsense\" is not a shortcut: \"nonsense\" is neither a modifier nor a key");
    expect(overrides).toBeNull();
  });
});
