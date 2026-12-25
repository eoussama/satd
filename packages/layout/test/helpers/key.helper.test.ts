import type { TKeyNames } from "../../src/types/key-names.type.ts";

import { describe, expect, it } from "vitest";

import { EKeyAction } from "../../src/enums/key-action.enum.ts";
import { insertKeyNames } from "../../src/helpers/key.helper.ts";



/**
 * @description
 * The names of a few keys, as a player could have bound them
 */
const NAMES: TKeyNames = {
  PED_SPRINT: "SPACE",
  PED_FIREWEAPON: "LMB",
  PED_FIREWEAPON_ALT: "TAB",
  VEHICLE_ENTER_EXIT: "F",
};

/**
 * @description
 * The bytes of a text of the ASCII range
 *
 * @param text - The text
 * @returns Its bytes
 */
function bytesOf(text: string): Array<number> {
  return Array.from(text, character => character.charCodeAt(0));
}

/**
 * @description
 * Put the names of keys in a text and read the result back as a text
 *
 * @param text - The text, of the ASCII range
 * @param names - The name of the key to show for each action
 * @returns The text with the names in place
 */
function insert(text: string, names: TKeyNames = NAMES): string {
  return String.fromCharCode(...insertKeyNames(bytesOf(text), names));
}

describe("insertKeyNames", () => {
  it("should leave a text that has no key token as it is", () => {
    expect(insert("~r~Hello ~n~World")).toBe("~r~Hello ~n~World");
    expect(insert("")).toBe("");
  });

  it("should put the name of a key in place of a key token and the name of its action", () => {
    expect(insert("~k~~PED_SPRINT~")).toBe("SPACE");
    expect(insert("Press ~k~~VEHICLE_ENTER_EXIT~ to enter")).toBe("Press F to enter");
  });

  it("should replace every key token of a text", () => {
    expect(insert("~k~~PED_SPRINT~ and ~k~~PED_FIREWEAPON~~k~~VEHICLE_ENTER_EXIT~")).toBe("SPACE and LMBF");
  });

  it("should tell an action from another whose name starts with it", () => {
    expect(insert("~k~~PED_FIREWEAPON~")).toBe("LMB");
    expect(insert("~k~~PED_FIREWEAPON_ALT~")).toBe("TAB");
  });

  it("should know every one of the game's actions", () => {
    for (const action of Object.values(EKeyAction)) {
      expect(insert(`<~k~~${action}~>`, { [action]: "KEY" })).toBe("<KEY>");
    }
  });

  it("should show nothing for an action that is given no name", () => {
    expect(insert("Press ~k~~PED_DUCK~ now")).toBe("Press  now");
    expect(insert("~k~~PED_SPRINT~", {})).toBe("");
  });

  it("should write a name in the bytes of the game's own character set", () => {
    expect(insertKeyNames(bytesOf("~k~~PED_SPRINT~"), { PED_SPRINT: "ESPA\u00C7O" })).toEqual([69, 83, 80, 65, 133, 79]);
  });

  it("should take the token and one byte out when the name is not an action's, and leave the rest", () => {
    expect(insert("~k~~JUMP~")).toBe("JUMP~");
    expect(insert("Press ~k~~ped_sprint~ now")).toBe("Press ped_sprint~ now");
    expect(insert("~k~~PED_SPRINTS~")).toBe("PED_SPRINTS~");
  });

  it("should not look at the byte it steps over after the token", () => {
    expect(insert("~k~xPED_SPRINT~")).toBe("SPACE");
    expect(insert("~k~Hello")).toBe("ello");
  });

  it("should take the token out when the name of the action is not closed by a tilde", () => {
    expect(insert("~k~~PED_SPRINT")).toBe("PED_SPRINT");
    expect(insert("~k~~PED_SPRINT ~")).toBe("PED_SPRINT ~");
  });

  it("should take out a token that stands where the text ends", () => {
    expect(insert("Hello~k~")).toBe("Hello");
    expect(insert("Hello~k~~")).toBe("Hello");
  });

  it("should not replace a token written with a capital K", () => {
    expect(insert("~K~~PED_SPRINT~")).toBe("~K~~PED_SPRINT~");
  });

  it("should take a k between two tokens for a key token, and the token after it with it", () => {
    expect(insert("~r~k~w~Hello")).toBe("~r~Hello");
    expect(insert("~r~k~wPED_SPRINT~Hello")).toBe("~rSPACEHello");
  });

  it("should not look for a key token in a name it has put in place", () => {
    expect(insert("~k~~PED_SPRINT~", { PED_SPRINT: "~k~~PED_DUCK~" })).toBe("~k~~PED_DUCK~");
  });
});
