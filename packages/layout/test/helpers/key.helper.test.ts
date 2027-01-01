import type { TKeyNames } from "../../src/types/key-names.type.ts";

import { createTextDraw, EIssueCode, EKeyAction, validateTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { insertKeyNames } from "../../src/helpers/key.helper.ts";
import { checkText } from "../../src/helpers/text.helper.ts";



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

/**
 * @description
 * A key token as the game takes it out of a text, written on its own: a tilde, a small k and a tilde, the one byte
 * after them, and then the name of an action and its closing tilde, where they follow
 */
const KEY_TOKEN = new RegExp(`~k~[\\s\\S]?(?:(${Object.values(EKeyAction).join("|")})~)?`, "g");

/**
 * @description
 * What texts are made of to set the key tokens of the layout against the ones the model checks:
 * whole tokens, cut ones, the names of actions on their own, and what stands between them in a real text
 */
const PIECES: ReadonlyArray<string> = [
  "~k~",
  "~K~",
  "~k",
  "k~",
  "~kx~",
  "~k~~",
  "~k~~PED_SPRINT~",
  "~k~~PED_SPRINT",
  "~k~PED_SPRINT~",
  "~k~~ped_sprint~",
  "~k~~PED_FIREWEAPON_ALT~",
  "~k~~PED_FIREWEAPON_~",
  "~K~~GO_LEFT~",
  "~k~~JUMP~",
  "~k~~VEHICLE_ENTER_EXIT~",
  "~r~k~w~",
  "~r~",
  "~n~",
  "~",
  "PED_SPRINT",
  "GO_LEFT~",
  "Press ",
  "a",
  " ",
];

/**
 * @description
 * Make texts out of the pieces, the same ones on every run
 *
 * @param count - How many texts to make
 * @returns The texts, of one to six pieces each
 */
function makeTexts(count: number): Array<string> {
  let state = 20261225;
  const next = (below: number): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor(state / 0x100000000 * below);
  };

  return Array.from({ length: count }, () => Array.from({ length: 1 + next(6) }, () => PIECES[next(PIECES.length)]).join(""));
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

  it("should tell whoever asks where each byte comes to lie, all of a key token where the name that takes its place starts", () => {
    const places: Array<number> = [];

    expect(String.fromCharCode(...insertKeyNames(bytesOf("a~k~~PED_SPRINT~bc"), NAMES, places))).toBe("aSPACEbc");
    expect(places).toEqual([0, ...Array.from({ length: 15 }).fill(1), 6, 7]);

    const unnamed: Array<number> = [];

    expect(String.fromCharCode(...insertKeyNames(bytesOf("~k~~JUMP~"), NAMES, unnamed))).toBe("JUMP~");
    expect(unnamed).toEqual([0, 0, 0, 0, 0, 1, 2, 3, 4]);
  });

  it("should take out the key tokens the model checks, and leave one unnamed where the model tells of an unknown action", () => {
    const kept = makeTexts(4000).filter(text => insert(text, {}) !== text && String.fromCharCode(...checkText(bytesOf(text)).bytes) === text);
    const unnamed = kept.filter(text => checkText(bytesOf(text)).hasKeyToken && [...text.matchAll(KEY_TOKEN)].some(([, action]) => action === undefined));

    expect(kept.length).toBeGreaterThan(500);
    expect(unnamed.length).toBeGreaterThan(100);
    expect(kept.length - unnamed.length).toBeGreaterThan(100);

    for (const text of kept) {
      const issues = validateTextDraw(createTextDraw({ id: "a", name: "a", text })).map(issue => issue.code);

      expect(insert(text, {})).toBe(text.replaceAll(KEY_TOKEN, ""));
      expect(issues.includes(EIssueCode.UNKNOWN_KEY_ACTION)).toBe(unnamed.includes(text));
    }
  });
});
