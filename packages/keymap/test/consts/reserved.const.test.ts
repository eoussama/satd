import { describe, expect, it } from "vitest";

import { RESERVED_SHORTCUTS } from "../../src/consts/reserved.const.ts";
import { EPlatform } from "../../src/enums/platform.enum.ts";
import { isSameShortcut, parseShortcut, serializeShortcut } from "../../src/helpers/shortcut.helper.ts";



/**
 * @description
 * Tell the texts of the shortcuts kept on a kind of platform alone, or on both when none is given
 *
 * @param platform - The kind of platform, or null for the shortcuts kept on both
 * @returns The texts, in the order of the list
 */
function reserved(platform: (typeof RESERVED_SHORTCUTS)[number]["platform"]): ReadonlyArray<string> {
  return RESERVED_SHORTCUTS.filter(item => item.platform === platform).map(item => serializeShortcut(item.shortcut));
}

describe("the reserved shortcuts", () => {
  it("should hold what browsers keep on every platform", () => {
    expect(reserved(null)).toEqual(["mod+n", "mod+shift+n", "mod+t", "mod+shift+t", "mod+w", "mod+shift+w", "mod+shift+p"]);
  });

  it("should hold what the system keeps on Apple's platforms", () => {
    expect(reserved(EPlatform.APPLE)).toEqual(["mod+q", "mod+space", "mod+tab", "mod+shift+tab"]);
  });

  it("should hold what browsers and the system keep on the other platforms", () => {
    expect(reserved(EPlatform.OTHER)).toEqual(["mod+tab", "mod+shift+tab", "mod+pagedown", "mod+pageup", "alt+tab", "alt+shift+tab", "alt+f4"]);
  });

  it("should hold shortcuts only, each one as its text reads back", () => {
    for (const { shortcut } of RESERVED_SHORTCUTS) {
      expect(parseShortcut(serializeShortcut(shortcut))).toEqual([null, shortcut]);
    }
  });

  it("should hold no shortcut twice for the same platform", () => {
    for (const [index, item] of RESERVED_SHORTCUTS.entries()) {
      const twin = RESERVED_SHORTCUTS.findIndex((other) => {
        return isSameShortcut(other.shortcut, item.shortcut) && (other.platform === null || item.platform === null || other.platform === item.platform);
      });

      expect(twin).toBe(index);
    }
  });

  it("should say of each what is done with it, in a sentence", () => {
    for (const { reason } of RESERVED_SHORTCUTS) {
      expect(reason).toMatch(/^(?:Browsers|Firefox|The system) [a-z].+\.$/);
    }
  });
});
