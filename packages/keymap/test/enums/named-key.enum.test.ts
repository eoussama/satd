import { describe, expect, it } from "vitest";

import { ENamedKey } from "../../src/enums/named-key.enum.ts";



describe("the named keys", () => {
  it("should give every key a name of its own", () => {
    const names = Object.values(ENamedKey);

    expect(new Set(names).size).toBe(names.length);
  });

  it("should call every key what its own name says, in lower case and in one word", () => {
    for (const [name, key] of Object.entries(ENamedKey)) {
      expect(key).toBe(name.toLowerCase().replaceAll("_", ""));
    }
  });

  it("should name the keys that type nothing, the space bar and the plus key", () => {
    expect(Object.values(ENamedKey)).toEqual([
      "space",
      "enter",
      "escape",
      "backspace",
      "delete",
      "tab",
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "home",
      "end",
      "pageup",
      "pagedown",
      "plus",
    ]);
  });
});
