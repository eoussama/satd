import type { IShortcut } from "../../src/types/shortcut.type.ts";

import { describe, expect, it } from "vitest";

import { findOverride } from "../../src/helpers/overrides.helper.ts";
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
