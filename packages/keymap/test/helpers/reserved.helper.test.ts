import type { IShortcut } from "../../src/types/shortcut.type.ts";

import { describe, expect, it } from "vitest";

import { RESERVED_SHORTCUTS } from "../../src/consts/reserved.const.ts";
import { EPlatform } from "../../src/enums/platform.enum.ts";
import { findReserved } from "../../src/helpers/reserved.helper.ts";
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

describe("findReserved", () => {
  it("should find a shortcut browsers keep on every platform, on both", () => {
    for (const platform of [EPlatform.APPLE, EPlatform.OTHER]) {
      expect(findReserved(shortcut("mod+w"), platform)).toEqual({ shortcut: shortcut("mod+w"), platform: null, reason: "Browsers close the tab." });
      expect(findReserved(shortcut("mod+shift+t"), platform)?.reason).toBe("Browsers open the tab closed last.");
    }
  });

  it("should find a shortcut kept on one kind of platform there, and not on the other", () => {
    expect(findReserved(shortcut("mod+q"), EPlatform.APPLE)?.reason).toBe("The system quits the browser.");
    expect(findReserved(shortcut("mod+q"), EPlatform.OTHER)).toBeNull();
    expect(findReserved(shortcut("alt+f4"), EPlatform.OTHER)?.reason).toBe("The system closes the window.");
    expect(findReserved(shortcut("alt+f4"), EPlatform.APPLE)).toBeNull();
  });

  it("should tell what is done on each platform with a shortcut both keep for different things", () => {
    expect(findReserved(shortcut("mod+tab"), EPlatform.APPLE)).toEqual({
      shortcut: shortcut("mod+tab"),
      platform: EPlatform.APPLE,
      reason: "The system switches to the next app.",
    });
    expect(findReserved(shortcut("mod+tab"), EPlatform.OTHER)).toEqual({
      shortcut: shortcut("mod+tab"),
      platform: EPlatform.OTHER,
      reason: "Browsers switch to the next tab.",
    });
  });

  it("should find every shortcut of the list on the platform it is kept on", () => {
    for (const reserved of RESERVED_SHORTCUTS) {
      for (const platform of [EPlatform.APPLE, EPlatform.OTHER].filter(kind => reserved.platform === null || reserved.platform === kind)) {
        expect(findReserved(reserved.shortcut, platform)).toBe(reserved);
      }
    }
  });

  it("should find nothing for a shortcut a page can count on", () => {
    for (const text of ["mod+z", "mod+s", "mod+d", "f5", "v", "?", "delete", "mod+plus", "shift+1", "space"]) {
      expect(findReserved(shortcut(text), EPlatform.APPLE)).toBeNull();
      expect(findReserved(shortcut(text), EPlatform.OTHER)).toBeNull();
    }
  });

  it("should tell a shortcut from one that holds another modifier with the same key", () => {
    expect(findReserved(shortcut("w"), EPlatform.OTHER)).toBeNull();
    expect(findReserved(shortcut("mod+alt+w"), EPlatform.OTHER)).toBeNull();
    expect(findReserved(shortcut("alt+shift+f4"), EPlatform.OTHER)).toBeNull();
    expect(findReserved(shortcut("tab"), EPlatform.OTHER)).toBeNull();
  });
});
