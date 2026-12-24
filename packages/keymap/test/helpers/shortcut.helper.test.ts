import type { IShortcut } from "../../src/types/shortcut.type.ts";

import { describe, expect, it } from "vitest";

import { isSameShortcut } from "../../src/helpers/shortcut.helper.ts";



/**
 * @description
 * The z key, with nothing held
 */
const PLAIN: IShortcut = { mod: false, alt: false, shift: false, key: "z" };

describe("isSameShortcut", () => {
  it("should return true for a shortcut and itself", () => {
    expect(isSameShortcut(PLAIN, PLAIN)).toBe(true);
  });

  it("should return true for two shortcuts with the same key and the same modifiers", () => {
    expect(isSameShortcut({ mod: true, alt: true, shift: true, key: "arrowup" }, { mod: true, alt: true, shift: true, key: "arrowup" })).toBe(true);
    expect(isSameShortcut({ ...PLAIN }, { ...PLAIN })).toBe(true);
  });

  it("should return false for two shortcuts with different keys", () => {
    expect(isSameShortcut(PLAIN, { ...PLAIN, key: "y" })).toBe(false);
  });

  it("should return false when one of them holds a modifier the other does not", () => {
    expect(isSameShortcut(PLAIN, { ...PLAIN, mod: true })).toBe(false);
    expect(isSameShortcut(PLAIN, { ...PLAIN, alt: true })).toBe(false);
    expect(isSameShortcut(PLAIN, { ...PLAIN, shift: true })).toBe(false);
  });

  it("should return false when they hold as many modifiers, but not the same ones", () => {
    expect(isSameShortcut({ ...PLAIN, mod: true }, { ...PLAIN, alt: true })).toBe(false);
    expect(isSameShortcut({ ...PLAIN, alt: true }, { ...PLAIN, shift: true })).toBe(false);
  });
});
