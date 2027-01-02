import { encodeText } from "@satd/fonts";
import { EKeyAction } from "@satd/model";
import { describe, expect, it } from "vitest";

import {
  DEFAULT_KEY_NAMES,
  LINE_GAP,
  LONG_KEY_TEXT,
  MAX_MEASURED_LENGTH,
  NO_KEY_NAMES,
  RIGHT_JUSTIFY_WRAP,
  TOKEN_LENGTH,
  UNMATCHED_TILDE_TEXT,
} from "../../src/consts/text.const.ts";



describe("the messages of the client", () => {
  it("should be the two messages the client puts in place of a text, letter for letter", () => {
    expect(UNMATCHED_TILDE_TEXT).toBe("Error: unmatched tilde");
    expect(LONG_KEY_TEXT).toBe("Error: can't use k-codes in long string");
  });
});

describe("the numbers of the line breaking", () => {
  it("should take a token for three bytes, and measure a copy of 399", () => {
    expect(TOKEN_LENGTH).toBe(3);
    expect(MAX_MEASURED_LENGTH).toBe(399);
  });

  it("should leave a gap of 2 under a line, and wrap text aligned to the right at the edge of the screen", () => {
    expect(LINE_GAP).toBe(2);
    expect(RIGHT_JUSTIFY_WRAP).toBe(0);
  });
});

describe("the names of the keys", () => {
  it("should name the key of every action that has one from the start, and of no other", () => {
    expect(Object.values(EKeyAction).filter(action => DEFAULT_KEY_NAMES[action] === undefined)).toEqual(["TOGGLE_DPAD", "SHOW_MOUSE_POINTER_TOGGLE", "NETWORK_TALK", "SWITCH_DEBUG_CAM_ON", "TAKE_SCREEN_SHOT"]);
    expect(Object.keys(DEFAULT_KEY_NAMES).filter(action => !(action in EKeyAction))).toEqual([]);
  });

  it("should show a button of the mouse before a key, and the first of two keys", () => {
    expect(DEFAULT_KEY_NAMES).toMatchObject({ PED_FIREWEAPON: "LMB", VEHICLE_ENTER_EXIT: "RETURN", SNEAK_ABOUT: "LALT", GO_LEFT: "LEFT", CONVERSATION_YES: "Y", CONVERSATION_NO: "N", GROUP_CONTROL_BWD: "H" });
  });

  it("should be made of characters the game has a byte for", () => {
    expect(Object.values(DEFAULT_KEY_NAMES).filter(name => encodeText(name).bytes.length !== name.length || name.includes("~"))).toEqual([]);
  });

  it("should be none for a game without keys", () => {
    expect(NO_KEY_NAMES).toEqual({});
  });
});
