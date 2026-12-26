import type { IKeyPress } from "@satd/keymap";

import { EPlatform, readShortcut, serializeShortcut } from "@satd/keymap";
import { describe, expect, it } from "vitest";

import { toKeyPress } from "./press.helper.ts";



/**
 * @description
 * Read the shortcut a press makes
 *
 * @param press - The key press, with nothing held unless given
 * @param hasAltGr - Whether the browser says that AltGr is held
 * @param platform - The platform, one that is not Apple's unless given
 * @returns The shortcut, or null when it makes none
 */
function read(press: Partial<IKeyPress>, hasAltGr: boolean = false, platform: (typeof EPlatform)[keyof typeof EPlatform] = EPlatform.OTHER): string | null {
  const told = { key: "", code: "", ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, ...press, getModifierState: (key: string) => key === "AltGraph" && hasAltGr };
  const shortcut = readShortcut(toKeyPress(told, platform), platform);

  return shortcut === null ? null : serializeShortcut(shortcut);
}

const HELD = { ctrlKey: true, altKey: true };

describe("a key pressed with AltGr", () => {
  it("should be no shortcut with Control and Alt where it types a letter of Polish, whichever way the browser tells of AltGr", () => {
    for (const [key, code] of [["\u0144", "KeyN"], ["\u0142", "KeyL"], ["\u0105", "KeyA"], ["\u00F3", "KeyO"], ["\u0179", "KeyX"]]) {
      expect(read({ key, code, ...HELD }), key).toBeNull();
      expect(read({ key, code, ...HELD }, true), key).toBeNull();
      expect(read({ key, code }, true), key).toBeNull();
    }
  });

  it("should be the sign it types, with nothing held", () => {
    for (const [key, code] of [["{", "Digit7"], ["[", "Digit8"], ["]", "Digit9"], ["}", "Digit0"], ["\\", "Minus"], ["@", "KeyQ"], ["|", "IntlBackslash"], ["~", "BracketRight"], ["#", "Digit3"]] as const) {
      expect(read({ key, code, ...HELD }, key === "#"), key).toBe(key);
      expect(read({ key, code }, true), key).toBe(key);
    }

    expect(read({ key: "\u20AC", code: "KeyE", ...HELD })).toBeNull();
    expect(read({ key: "Dead", code: "Digit2", ...HELD }, true)).toBeNull();
    expect(read({ key: "Dead", code: "Digit2" }, true)).toBeNull();
  });

  it("should have Control held where the browser tells it from AltGr", () => {
    expect(read({ key: "]", code: "Minus", ctrlKey: true }, true)).toBe("mod+]");
  });
});

describe("a key pressed with Control and Alt", () => {
  it("should be a shortcut where AltGr types nothing with it", () => {
    expect(read({ key: "n", code: "KeyN", ...HELD })).toBe("mod+alt+n");
    expect(read({ key: "n", code: "KeyN", ...HELD }, true)).toBe("mod+alt+n");
    expect(read({ key: "&", code: "Digit1", ...HELD })).toBe("mod+alt+1");
    expect(read({ key: "[", code: "BracketLeft", ...HELD })).toBe("mod+alt+[");
    expect(read({ key: "ArrowUp", code: "ArrowUp", ...HELD })).toBe("mod+alt+arrowup");
  });

  it("should still be the key of a US keyboard on a layout with other letters", () => {
    expect(read({ key: "\u0442", code: "KeyN", ...HELD })).toBe("mod+alt+n");
  });
});

describe("any other key press", () => {
  it("should be what it is, on a Mac with Option held too", () => {
    expect(read({ key: "]", code: "BracketRight" })).toBe("]");
    expect(read({ key: "\u00E9", code: "Digit2" })).toBe("2");
    expect(read({ key: "\u02DC", code: "KeyN", altKey: true, metaKey: true }, false, EPlatform.APPLE)).toBe("mod+alt+n");
    expect(read({ key: "\u00A0", code: "Space", altKey: true }, false, EPlatform.APPLE)).toBe("alt+space");
  });
});
