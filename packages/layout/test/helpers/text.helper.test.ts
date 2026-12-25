import { describe, expect, it } from "vitest";

import { checkText, isTextPrinted, toPrintedText } from "../../src/helpers/text.helper.ts";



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
 * The bytes of the message the client shows for tildes that do not pair up
 */
const UNMATCHED = bytesOf("Error: unmatched tilde");

/**
 * @description
 * The bytes of the message the client shows for a key token in a long text
 */
const LONG_KEY = bytesOf("Error: can't use k-codes in long string");

describe("checkText", () => {
  it("should keep a text that breaks none of the client's rules, as it is", () => {
    const bytes = bytesOf("~r~Hello ~n~World_{FF0000}");

    expect(checkText(bytes)).toEqual({ bytes, hasKeyToken: false });
    expect(checkText([])).toEqual({ bytes: [], hasKeyToken: false });
  });

  it("should keep a byte that stands for no character of its own", () => {
    expect(checkText([1, 31, 128, 200, 255])).toEqual({ bytes: [1, 31, 128, 200, 255], hasKeyToken: false });
  });

  it("should keep a text of 799 bytes and take nothing of one of 800", () => {
    expect(checkText(bytesOf("a".repeat(799))).bytes).toHaveLength(799);
    expect(checkText(bytesOf("a".repeat(800)))).toEqual({ bytes: [], hasKeyToken: false });
    expect(checkText(bytesOf("~k~".repeat(400)))).toEqual({ bytes: [], hasKeyToken: false });
  });

  it("should put a message in place of a text that leaves a tilde open", () => {
    expect(checkText(bytesOf("Hello~"))).toEqual({ bytes: UNMATCHED, hasKeyToken: false });
    expect(checkText(bytesOf("~"))).toEqual({ bytes: UNMATCHED, hasKeyToken: false });
    expect(checkText(bytesOf("~r~Hello~w"))).toEqual({ bytes: UNMATCHED, hasKeyToken: false });
    expect(checkText(bytesOf("~~~"))).toEqual({ bytes: UNMATCHED, hasKeyToken: false });
  });

  it("should pair the tildes from the start of the text, whatever stands between them", () => {
    for (const text of ["~zz~", "~~", "~~~~", "~ ~", "a~b~c", "~r~k~w~"]) {
      expect(checkText(bytesOf(text))).toEqual({ bytes: bytesOf(text), hasKeyToken: false });
    }
  });

  it("should allow 23 bytes between two tildes and no more", () => {
    const longest = bytesOf(`~${"a".repeat(23)}~`);

    expect(checkText(longest)).toEqual({ bytes: longest, hasKeyToken: false });
    expect(checkText(bytesOf(`~${"a".repeat(24)}~`))).toEqual({ bytes: UNMATCHED, hasKeyToken: false });
    expect(checkText(bytesOf(`~r~Hello~${"a".repeat(24)}~World`))).toEqual({ bytes: UNMATCHED, hasKeyToken: false });
  });

  it("should not count the bytes that stand outside the tildes", () => {
    const bytes = bytesOf(`~r~${"a".repeat(100)}~w~`);

    expect(checkText(bytes)).toEqual({ bytes, hasKeyToken: false });
  });

  it("should find a token that starts with k, small or capital", () => {
    expect(checkText(bytesOf("~k~~PED_SPRINT~")).hasKeyToken).toBe(true);
    expect(checkText(bytesOf("Press ~K~ now")).hasKeyToken).toBe(true);
    expect(checkText(bytesOf("~key~")).hasKeyToken).toBe(true);
  });

  it("should not take a k that stands between two tokens for a key token", () => {
    expect(checkText(bytesOf("~r~k~w~")).hasKeyToken).toBe(false);
    expect(checkText(bytesOf("k~r~K")).hasKeyToken).toBe(false);
  });

  it("should put a message in place of a text that has a key token and is longer than 255 bytes", () => {
    const fitting = bytesOf(`~k~${"a".repeat(252)}`);

    expect(checkText(fitting)).toEqual({ bytes: fitting, hasKeyToken: true });
    expect(checkText(bytesOf(`~k~${"a".repeat(253)}`))).toEqual({ bytes: LONG_KEY, hasKeyToken: false });
    expect(checkText(bytesOf(`${"a".repeat(300)}~K~`))).toEqual({ bytes: LONG_KEY, hasKeyToken: false });
  });

  it("should keep a long text that has no key token", () => {
    const bytes = bytesOf(`~r~${"a".repeat(600)}`);

    expect(checkText(bytes)).toEqual({ bytes, hasKeyToken: false });
  });

  it("should check the tildes before the key tokens", () => {
    expect(checkText(bytesOf(`~k~${"a".repeat(300)}~`))).toEqual({ bytes: UNMATCHED, hasKeyToken: false });
    expect(checkText(bytesOf("Hello~k"))).toEqual({ bytes: UNMATCHED, hasKeyToken: false });
  });
});

describe("toPrintedText", () => {
  it("should hand the font code a text that breaks none of the client's rules, as it is", () => {
    expect(toPrintedText(bytesOf("Hello ~r~World"))).toEqual(bytesOf("Hello ~r~World"));
  });

  it("should hand it the message the client puts in place of a text it refuses", () => {
    expect(toPrintedText(bytesOf("A~"))).toEqual(UNMATCHED);
    expect(toPrintedText(bytesOf(`~k~~PED_SPRINT~${"_".repeat(250)}`), { PED_SPRINT: "SPACE" })).toEqual(LONG_KEY);
  });

  it("should hand it nothing of a text of 800 bytes or more", () => {
    expect(toPrintedText(bytesOf("a".repeat(800)))).toEqual([]);
  });

  it("should put the names of keys in place of the key tokens", () => {
    expect(toPrintedText(bytesOf("Press ~k~~PED_SPRINT~ to run"), { PED_SPRINT: "SPACE" })).toEqual(bytesOf("Press SPACE to run"));
  });

  it("should show nothing for a key that is given no name", () => {
    expect(toPrintedText(bytesOf("A~k~~PED_SPRINT~B"))).toEqual(bytesOf("AB"));
    expect(toPrintedText(bytesOf("~k~~PED_SPRINT~"))).toEqual([]);
  });

  it("should leave a token with a capital K alone, which the game has no key name for", () => {
    expect(toPrintedText(bytesOf("~K~~PED_SPRINT~"), { PED_SPRINT: "SPACE" })).toEqual(bytesOf("~K~~PED_SPRINT~"));
  });
});

describe("isTextPrinted", () => {
  it("should print a text", () => {
    expect(isTextPrinted(bytesOf("A"))).toBe(true);
    expect(isTextPrinted(bytesOf("_"))).toBe(true);
    expect(isTextPrinted(bytesOf(" "))).toBe(true);
    expect(isTextPrinted(bytesOf("~n~"))).toBe(true);
  });

  it("should print nothing of an empty text", () => {
    expect(isTextPrinted([])).toBe(false);
  });

  it("should print nothing of a text that starts with an asterisk", () => {
    expect(isTextPrinted(bytesOf("*"))).toBe(false);
    expect(isTextPrinted(bytesOf("*Hello"))).toBe(false);
  });

  it("should print a text that has an asterisk anywhere else", () => {
    expect(isTextPrinted(bytesOf("A*"))).toBe(true);
    expect(isTextPrinted(bytesOf(" *"))).toBe(true);
  });
});
