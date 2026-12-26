import type { IKeyPress } from "@satd/keymap";

import { EPlatform } from "@satd/keymap";
import { describe, expect, it } from "vitest";

import { ERecording } from "../enums/recording.enum.ts";
import { readRecording } from "./record.helper.ts";



/**
 * @description
 * Make a key press with no modifier held, but for what is given
 *
 * @param change - What the press says
 * @returns The press
 */
function press(change: Partial<IKeyPress>): IKeyPress {
  return { key: "", code: "", ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...change };
}

describe("recording a shortcut", () => {
  it("should take the shortcut a press makes", () => {
    expect(readRecording(press({ key: "u", code: "KeyU", ctrlKey: true }), EPlatform.OTHER)).toEqual({
      step: ERecording.TAKE,
      shortcut: { mod: true, alt: false, shift: false, key: "u" },
    });
  });

  it("should take a key pressed alone, and one pressed with every modifier", () => {
    expect(readRecording(press({ key: "F2", code: "F2" }), EPlatform.OTHER).shortcut).toEqual({ mod: false, alt: false, shift: false, key: "f2" });
    expect(readRecording(press({ key: "K", code: "KeyK", ctrlKey: true, altKey: true, shiftKey: true }), EPlatform.OTHER).shortcut).toEqual({ mod: true, alt: true, shift: true, key: "k" });
  });

  it("should read the main modifier of the platform", () => {
    expect(readRecording(press({ key: "u", code: "KeyU", metaKey: true }), EPlatform.APPLE).shortcut).toEqual({ mod: true, alt: false, shift: false, key: "u" });
    expect(readRecording(press({ key: "u", code: "KeyU", metaKey: true }), EPlatform.OTHER).step).toBe(ERecording.WAIT);
  });

  it("should go on waiting where AltGr types a letter, and take the sign it types", () => {
    const polish = { key: "\u0142", code: "KeyL", ctrlKey: true, altKey: true, metaKey: false, shiftKey: false };

    expect(readRecording(polish, EPlatform.OTHER)).toEqual({ step: ERecording.WAIT, shortcut: null });
    expect(readRecording({ ...polish, key: "]", code: "Digit9" }, EPlatform.OTHER)).toEqual({ step: ERecording.TAKE, shortcut: { mod: false, alt: false, shift: false, key: "]" } });
  });

  it("should go on waiting while only a modifier is pressed", () => {
    expect(readRecording(press({ key: "Control", code: "ControlLeft", ctrlKey: true }), EPlatform.OTHER)).toEqual({ step: ERecording.WAIT, shortcut: null });
    expect(readRecording(press({ key: "Shift", code: "ShiftLeft", shiftKey: true }), EPlatform.OTHER).step).toBe(ERecording.WAIT);
  });

  it("should give the recording up on Escape alone, and take Escape with a modifier", () => {
    expect(readRecording(press({ key: "Escape", code: "Escape" }), EPlatform.OTHER)).toEqual({ step: ERecording.CANCEL, shortcut: null });
    expect(readRecording(press({ key: "Escape", code: "Escape", shiftKey: true }), EPlatform.OTHER).step).toBe(ERecording.TAKE);
    expect(readRecording(press({ key: "Escape", code: "Escape", ctrlKey: true }), EPlatform.OTHER).step).toBe(ERecording.TAKE);
  });

  it("should leave Tab to the browser, with Shift or without, and take it with another modifier", () => {
    expect(readRecording(press({ key: "Tab", code: "Tab" }), EPlatform.OTHER)).toEqual({ step: ERecording.LEAVE, shortcut: null });
    expect(readRecording(press({ key: "Tab", code: "Tab", shiftKey: true }), EPlatform.OTHER).step).toBe(ERecording.LEAVE);
    expect(readRecording(press({ key: "Tab", code: "Tab", altKey: true }), EPlatform.OTHER).step).toBe(ERecording.TAKE);
  });
});
