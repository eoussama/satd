import type { TColor } from "@satd/model";

import { toColor } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EButton } from "../../src/enums/button.enum.ts";
import { ETokenKind } from "../../src/enums/token-kind.enum.ts";
import { applyToken, parseToken } from "../../src/helpers/token.helper.ts";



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
 * Give a color every token of a text in turn. The text holds nothing but tokens.
 *
 * @param color - The color to start from
 * @param text - The tokens, one after the other
 * @returns The color after the last token
 */
function applyAll(color: TColor, text: string): TColor {
  const bytes = bytesOf(text);
  let result = color;
  let place = 0;

  while (place < bytes.length) {
    const token = parseToken(bytes, place);

    result = applyToken(result, token);
    place = token.end;
  }

  return result;
}

/**
 * @description
 * Build an opaque color from its red, its green and its blue
 *
 * @param red - How much red the color has
 * @param green - How much green the color has
 * @param blue - How much blue the color has
 * @returns The color
 */
function rgb(red: number, green: number, blue: number): TColor {
  return toColor({ red, green, blue, alpha: 255 });
}

describe("parseToken", () => {
  it("should read the seven colors of the reference", () => {
    expect(parseToken(bytesOf("~r~"), 0)).toEqual({ kind: ETokenKind.COLOR, letter: 114, end: 3, color: rgb(180, 25, 29), button: null });
    expect(parseToken(bytesOf("~g~"), 0).color).toBe(rgb(54, 104, 44));
    expect(parseToken(bytesOf("~b~"), 0).color).toBe(rgb(50, 60, 127));
    expect(parseToken(bytesOf("~y~"), 0).color).toBe(rgb(226, 192, 99));
    expect(parseToken(bytesOf("~p~"), 0).color).toBe(rgb(168, 110, 252));
    expect(parseToken(bytesOf("~w~"), 0).color).toBe(rgb(225, 225, 225));
    expect(parseToken(bytesOf("~s~"), 0).color).toBe(rgb(225, 225, 225));
    expect(parseToken(bytesOf("~l~"), 0).color).toBe(rgb(0, 0, 0));
  });

  it("should read a capital as its small letter, and keep the letter as it was written", () => {
    for (const letter of "RGBYPWS") {
      const token = parseToken(bytesOf(`~${letter}~`), 0);

      expect(token).toEqual({ ...parseToken(bytesOf(`~${letter.toLowerCase()}~`), 0), letter: letter.charCodeAt(0) });
      expect(token.kind).toBe(ETokenKind.COLOR);
    }

    expect(parseToken(bytesOf("~H~"), 0).kind).toBe(ETokenKind.LIGHTER);
    expect(parseToken(bytesOf("~N~"), 0).kind).toBe(ETokenKind.NEW_LINE);
  });

  it("should read black from the small letter only", () => {
    expect(parseToken(bytesOf("~L~"), 0)).toEqual({ kind: ETokenKind.SKIPPED, letter: 76, end: 3, color: null, button: null });
  });

  it("should read the lighter token and the new line token", () => {
    expect(parseToken(bytesOf("~h~"), 0)).toEqual({ kind: ETokenKind.LIGHTER, letter: 104, end: 3, color: null, button: null });
    expect(parseToken(bytesOf("~n~"), 0)).toEqual({ kind: ETokenKind.NEW_LINE, letter: 110, end: 3, color: null, button: null });
  });

  it("should read the fourteen buttons, in small letters and in capitals", () => {
    const buttons = [
      ["u", EButton.UP],
      ["d", EButton.DOWN],
      ["<", EButton.LEFT],
      [">", EButton.RIGHT],
      ["x", EButton.CROSS],
      ["o", EButton.CIRCLE],
      ["q", EButton.SQUARE],
      ["t", EButton.TRIANGLE],
      ["m", EButton.L2],
      ["a", EButton.L3],
      ["j", EButton.R1],
      ["v", EButton.R2],
      ["c", EButton.R3],
    ] as const;

    for (const [letter, button] of buttons) {
      expect(parseToken(bytesOf(`~${letter}~`), 0)).toEqual({ kind: ETokenKind.BUTTON, letter: letter.charCodeAt(0), end: 3, color: null, button });
      expect(parseToken(bytesOf(`~${letter.toUpperCase()}~`), 0).button).toBe(button);
    }
  });

  it("should read a key token that was not replaced as the L1 button", () => {
    expect(parseToken(bytesOf("~k~"), 0).button).toBe(EButton.L1);
    expect(parseToken(bytesOf("~K~"), 0).button).toBe(EButton.L1);
  });

  it("should skip a token whose first byte stands for nothing", () => {
    for (const text of ["~z~", "~1~", "~ ~", "~{~", "~\u00E9~"]) {
      const token = parseToken(bytesOf(text), 0);

      expect(token.kind).toBe(ETokenKind.SKIPPED);
      expect(token.end).toBe(3);
      expect(token.color).toBeNull();
      expect(token.button).toBeNull();
    }
  });

  it("should take two tildes side by side for a token that does nothing", () => {
    expect(parseToken(bytesOf("~~r~"), 0)).toEqual({ kind: ETokenKind.SKIPPED, letter: 126, end: 2, color: null, button: null });
  });

  it("should look at the first byte only, and skip the rest up to the closing tilde", () => {
    expect(parseToken(bytesOf("~red~"), 0)).toEqual({ ...parseToken(bytesOf("~r~"), 0), end: 5 });
    expect(parseToken(bytesOf("~new line~"), 0)).toEqual({ ...parseToken(bytesOf("~n~"), 0), end: 10 });
    expect(parseToken(bytesOf("~hn~"), 0).kind).toBe(ETokenKind.LIGHTER);
  });

  it("should read a token wherever it opens in the text", () => {
    expect(parseToken(bytesOf("Hello~g~World~r~"), 5)).toEqual({ ...parseToken(bytesOf("~g~"), 0), end: 8 });
    expect(parseToken(bytesOf("Hello~g~World~r~"), 13)).toEqual({ ...parseToken(bytesOf("~r~"), 0), end: 16 });
  });

  it("should run a token that nothing closes to the end of the text", () => {
    expect(parseToken(bytesOf("~rHello"), 0)).toEqual({ ...parseToken(bytesOf("~r~"), 0), end: 7 });
    expect(parseToken(bytesOf("Hello~"), 5)).toEqual({ kind: ETokenKind.SKIPPED, letter: 0, end: 6, color: null, button: null });
  });
});

describe("applyToken", () => {
  it("should replace the red, the green and the blue of a color and keep its alpha", () => {
    expect(applyAll(0x11223344, "~r~")).toBe(0xB4191D44);
    expect(applyAll(0xFFFFFF00, "~l~")).toBe(0x00000000);
    expect(applyAll(0x000000FF, "~w~")).toBe(0xE1E1E1FF);
    expect(applyAll(0x12345680, "~G~")).toBe(0x36682C80);
  });

  it("should take the last of several color tokens", () => {
    expect(applyAll(0x000000FF, "~r~~g~~b~")).toBe(0x323C7FFF);
  });

  it("should make the text's own color lighter, without its fraction and no further than 255", () => {
    expect(applyAll(0x0A0B0C80, "~h~")).toBe(toColor({ red: 15, green: 16, blue: 18, alpha: 128 }));
    expect(applyAll(0xE1E1E1FF, "~h~")).toBe(0xFFFFFFFF);
    expect(applyAll(0x010203FF, "~H~")).toBe(0x010304FF);
  });

  it("should stack the lighter token as the table of the reference has it", () => {
    expect(applyAll(0, "~r~~h~")).toBe(toColor({ red: 255, green: 37, blue: 43, alpha: 0 }));
    expect(applyAll(0x000000FF, "~r~~h~")).toBe(rgb(255, 37, 43));
    expect(applyAll(0x000000FF, "~r~~h~~h~")).toBe(rgb(255, 55, 64));
    expect(applyAll(0x000000FF, "~r~~h~~h~~h~")).toBe(rgb(255, 82, 96));
    expect(applyAll(0x000000FF, "~g~~h~")).toBe(rgb(81, 156, 66));
    expect(applyAll(0x000000FF, "~g~~h~~h~")).toBe(rgb(121, 234, 99));
    expect(applyAll(0x000000FF, "~g~~h~~h~~h~")).toBe(rgb(181, 255, 148));
    expect(applyAll(0x000000FF, "~b~~h~")).toBe(rgb(75, 90, 190));
    expect(applyAll(0x000000FF, "~b~~h~~h~")).toBe(rgb(112, 135, 255));
    expect(applyAll(0x000000FF, "~b~~h~~h~~h~")).toBe(rgb(168, 202, 255));
    expect(applyAll(0x000000FF, "~y~~h~")).toBe(rgb(255, 255, 148));
    expect(applyAll(0x000000FF, "~y~~h~~h~")).toBe(rgb(255, 255, 222));
    expect(applyAll(0x000000FF, "~y~~h~~h~~h~")).toBe(rgb(255, 255, 255));
    expect(applyAll(0x000000FF, "~p~~h~")).toBe(rgb(252, 165, 255));
    expect(applyAll(0x000000FF, "~p~~h~~h~")).toBe(rgb(255, 247, 255));
    expect(applyAll(0x000000FF, "~p~~h~~h~~h~")).toBe(rgb(255, 255, 255));
    expect(applyAll(0x000000FF, "~w~~h~")).toBe(rgb(255, 255, 255));
    expect(applyAll(0x000000FF, "~l~~h~~h~~h~")).toBe(rgb(0, 0, 0));
  });

  it("should leave the color alone for a new line, a button and a token that does nothing", () => {
    expect(applyAll(0x11223344, "~n~~u~~k~~z~~~~L~")).toBe(0x11223344);
  });
});
