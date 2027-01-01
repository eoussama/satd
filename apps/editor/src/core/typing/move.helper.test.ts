import type { ICaretMove, IDeletion, IShownText, ITyped } from "../types/typing.type.ts";

import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { layOut } from "../../test/layout.ts";
import { typed } from "../../test/typing.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { toDocumentText } from "./break.helper.ts";
import { findCaretMove, findDeletion, findWord, findWordEnd, leaveCode } from "./move.helper.ts";
import { traceShown } from "./place.helper.ts";



/**
 * @description
 * What is held with a key
 */
const HELD = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false };

/**
 * @description
 * Type a text whose lines wrap once they are 60 wide. A space is 8, and A, B, C, D and E are 21, 26, 12, 17 and 22 wide.
 *
 * @param marked - What its field holds, with a bar where the caret is, or with one at each end of what is selected and an arrow in place of the one the caret is at
 * @returns What is typed, and where a caret stands in it
 */
function type(marked: string): readonly [text: ITyped, shown: IShownText] {
  const places = [...toDocumentText(marked).matchAll(/[|<>]/g)].map(({ index }, count) => index - count);
  const value = marked.replaceAll(/[|<>]/g, "");
  const text = typed(value, places[0], places.at(-1), { isBackward: marked.includes("<") });
  const textdraw = createTextDraw({ id: "a", name: "a", text: text.drawn ?? text.text, position: { x: 100, y: 50 }, letterSize: { x: 1, y: 1 }, textSize: { x: 160, y: 0 }, shadow: 0 });
  const shown = traceShown(textdraw, text, layOut([textdraw], { screen: { width: 640, height: 448 }, data: TEST_FONT_DATA }), EViewMode.GAME, () => 1);

  if (shown === null) {
    throw new Error("There is nowhere for a caret to stand");
  }

  return [text, shown];
}

/**
 * @description
 * Press a key in a text
 *
 * @param marked - The text, with the caret marked
 * @param key - The key, as a browser names it
 * @param held - What is held with it
 * @param isApple - Whether this is a Mac
 * @param goal - How far across the key before it set out from
 * @returns Where the caret goes, or null for what is the browser's to do
 */
function press(marked: string, key: string, held: Partial<typeof HELD> = {}, isApple: boolean = false, goal: number | null = null): ICaretMove | null {
  return findCaretMove({ ...HELD, ...held, key }, ...type(marked), goal, isApple);
}

/**
 * @description
 * Have something taken out of a text
 *
 * @param marked - The text, with the caret marked
 * @param inputType - What the browser is about to do
 * @returns What is taken out, or null for what is the browser's to do
 */
function take(marked: string, inputType: string): IDeletion | null {
  return findDeletion(inputType, ...type(marked));
}

describe("a key in a text that is typed", () => {
  it("should go by the lines of the game with Up and Down, as far across as it set out from", () => {
    // AB, CD and E are lines: the first wraps.
    expect(press("AB| CD\nE", "ArrowDown")).toEqual({ to: 5, goal: 147 });
    expect(press("AB CD|\nE", "ArrowDown", {}, false, 147)).toEqual({ to: 9, goal: 147 });
    expect(press("AB CD\nE|", "ArrowUp", {}, false, 147)).toEqual({ to: 5, goal: 147 });
    expect(press("AB C|D", "ArrowUp")).toEqual({ to: 1, goal: 112 });
    expect(press("AB C|D", "p", { ctrlKey: true }, true)).toEqual({ to: 1, goal: 112 });
    expect(press("A|B CD", "n", { ctrlKey: true }, true)).toMatchObject({ goal: 121 });
  });

  it("should go to the ends of the text past the first line and the last on a Mac, and stay elsewhere", () => {
    expect(press("A|B CD", "ArrowUp")).toEqual({ to: 1, goal: null });
    expect(press("AB C|D", "ArrowDown")).toEqual({ to: 4, goal: null });
    expect(press("A|B CD", "ArrowUp", {}, true)).toEqual({ to: 0, goal: null });
    expect(press("AB C|D", "ArrowDown", {}, true)).toEqual({ to: 5, goal: null });
  });

  it("should go past a line with no place of its own, as the one the game ends at a button that does not fit", () => {
    // The color is put back in front of a line that has nothing else on it, and the game loses what comes after that: it has the third line here.
    expect(type("~r~~u~ABD|")[1].lines.map(({ end, start }) => [start, end])).toEqual([[0, 3], [3, 3], [3, 9]]);
    expect(press("~r~~u~A|BD", "ArrowUp")?.to).toBe(0);
    expect(press("|~r~~u~ABD", "ArrowDown")?.to).toBe(3);
  });

  it("should put the caret in no code the game cuts a line in", () => {
    // What is left of the token starts the second line.
    expect(type("AB~up~CD|")[1].lines.map(({ end, start }) => [start, end])).toEqual([[0, 3], [3, 8]]);
    expect(press("AB~up~CD|", "Home")?.to).toBe(6);
    expect(press("|AB~up~CD", "End")?.to).toBe(2);
    expect(press("|AB~up~CD", "ArrowDown")?.to).toBe(6);
    expect(press("~up~AB|", "ArrowUp")?.to).toBe(6);
    expect(take("AB~up~CD|", "deleteSoftLineBackward")).toEqual({ range: [6, 8], isCode: false });
  });

  it("should leave what is selected by its own end, and go on from the caret with Shift", () => {
    expect(press("|AB CD>\nE", "ArrowDown")).toEqual({ to: 9, goal: 129 });
    expect(press("A|B CD>", "ArrowUp")).toEqual({ to: 1, goal: null });
    expect(press("|AB CD>", "ArrowUp", { shiftKey: true })?.to).toBe(1);
    expect(press("<AB CD|", "ArrowDown", { shiftKey: true })?.to).toBe(3);
  });

  it("should go to the ends of the line of the game with the keys each system has for that", () => {
    expect(press("AB CD|", "Home")).toEqual({ to: 3, goal: null });
    expect(press("|AB CD", "End")).toEqual({ to: 2, goal: null });
    expect(press("AB C|D\nE", "End")).toEqual({ to: 5, goal: null });
    expect(press("AB CD|", "Home", {}, true)).toBeNull();
    expect(press("AB CD|", "ArrowLeft", { metaKey: true }, true)?.to).toBe(3);
    expect(press("AB |CD", "ArrowRight", { metaKey: true }, true)?.to).toBe(5);
    expect(press("AB CD|", "a", { ctrlKey: true }, true)?.to).toBe(3);
    expect(press("AB |CD", "e", { ctrlKey: true }, true)?.to).toBe(5);
    expect(press("AB CD|", "a", { ctrlKey: true })).toBeNull();
  });

  it("should go to the ends of the text with Page Up and Page Down", () => {
    expect(press("AB C|D\nE", "PageUp")?.to).toBe(0);
    expect(press("AB C|D\nE", "PageDown")?.to).toBe(9);
  });

  it("should go over a code in one step, and leave letters and new lines to the browser", () => {
    expect(press("A~r~|B", "ArrowLeft")?.to).toBe(1);
    expect(press("A|~r~B", "ArrowRight")?.to).toBe(4);
    expect(press("A|~k~~PED_DUCK~B", "ArrowRight")?.to).toBe(14);
    expect(press("A|\u{1F642}B", "ArrowRight", { shiftKey: true })?.to).toBe(3);
    expect(press("A~r~|B", "ArrowRight")).toBeNull();
    expect(press("A|\nB", "ArrowRight")).toBeNull();
    expect(press("|A>~r~B", "ArrowRight")).toBeNull();
    expect(press("|A>~r~B", "ArrowRight", { shiftKey: true })?.to).toBe(4);
  });

  it("should be the browser's where it goes by words or by all of the text, and for everything that types", () => {
    for (const held of [{ ctrlKey: true }, { altKey: true }]) {
      expect(press("AB~r~|CD", "ArrowLeft", held)).toBeNull();
    }

    expect(press("AB|", "Home", { ctrlKey: true })).toBeNull();
    expect(press("AB|", "ArrowUp", { metaKey: true }, true)).toBeNull();
    expect(press("AB|", "x")).toBeNull();
    expect(press("AB|", "Backspace")).toBeNull();
  });
});

describe("a caret within a code", () => {
  it("should be taken out of it the way it was going", () => {
    const { codes } = typed("A~r~B");

    expect([0, 1, 2, 3, 4, 5].map(place => leaveCode(codes, place, true))).toEqual([0, 1, 1, 1, 4, 5]);
    expect([0, 1, 2, 3, 4, 5].map(place => leaveCode(codes, place, false))).toEqual([0, 1, 4, 4, 4, 5]);
  });
});

describe("a word", () => {
  it("should be what two clicks on a letter of it select", () => {
    const text = typed("~r~Weapon_shop  (M4)\nç\u{1F642}a");
    const read = (letter: number): string => text.text.slice(...findWord(text, letter));

    expect([3, 8, 9, 10, 14, 15, 16, 17, 23, 24, 26].map(read)).toEqual(["Weapon", "Weapon", "_", "shop", "  ", "  ", "(", "M4", "ç", "\u{1F642}", "a"]);
    expect(read(1)).toBe("~r~");
  });

  it("should be all of a number and of a word with an apostrophe, as browsers have it, and nothing of what stands beside one", () => {
    const text = typed("$1,200.50, 'can't' 3.x 1,~g~2");
    const read = (letter: number): string => text.text.slice(...findWord(text, letter));

    expect([0, 1, 2, 5, 6, 8, 9, 11, 12, 15, 17].map(read)).toEqual(["$", "1,200.50", "1,200.50", "1,200.50", "1,200.50", "1,200.50", ",", "'", "can't", "can't", "'"]);
    expect([19, 20, 21, 23, 24, 28].map(read)).toEqual(["3", ".", "x", "1", ",", "2"]);
    expect([findWordEnd(text, 1, 1), findWordEnd(text, 9, -1), findWordEnd(text, 17, -1)]).toEqual([9, 1, 12]);
  });

  it("should end where a key that goes by words takes the caret", () => {
    const text = typed("~r~Weapon_shop  (M4)\nA");
    const go = (from: number, way: -1 | 1): number => findWordEnd(text, from, way);

    expect([go(14, -1), go(10, -1), go(3, -1), go(0, -1)]).toEqual([10, 3, 0, 0]);
    expect([go(0, 1), go(3, 1), go(9, 1), go(14, 1), go(17, 1)]).toEqual([3, 9, 14, 17, 19]);
    expect([go(20, 1), go(23, -1), go(24, 1)]).toEqual([23, 20, 24]);
  });
});

describe("a key that deletes", () => {
  it("should take a code whole, and say that it is one", () => {
    expect(take("A~r~|B", "deleteContentBackward")).toEqual({ range: [1, 4], isCode: true });
    expect(take("A|~r~B", "deleteContentForward")).toEqual({ range: [1, 4], isCode: true });
    expect(take("A~r~|B", "deleteWordBackward")).toEqual({ range: [1, 4], isCode: true });
    expect(take("50% ~|off a day", "deleteContentBackward")).toBeNull();
    expect(take("50% ~off a| day", "deleteSoftLineBackward")?.isCode).toBe(false);
    expect(take("A\u{1F642}|", "deleteContentBackward")).toEqual({ range: [1, 3], isCode: true });
  });

  it("should leave letters and new lines to the browser", () => {
    expect(take("AB|", "deleteContentBackward")).toBeNull();
    expect(take("A\n|B", "deleteContentBackward")).toBeNull();
    expect(take("A|\nB", "deleteContentForward")).toBeNull();
  });

  it("should take a word up to a code, and a new line by itself", () => {
    expect(take("~r~AB CD|", "deleteWordBackward")).toEqual({ range: [6, 8], isCode: false });
    expect(take("~r~AB|", "deleteWordBackward")).toEqual({ range: [3, 5], isCode: false });
    expect(take("|AB CD", "deleteWordForward")).toEqual({ range: [0, 2], isCode: false });
    expect(take("A\n|B", "deleteWordBackward")).toEqual({ range: [1, 4], isCode: false });
  });

  it("should take the line of the game, and the new line before it at the start of one", () => {
    expect(take("AB CD|", "deleteSoftLineBackward")).toEqual({ range: [3, 5], isCode: false });
    expect(take("|AB CD", "deleteSoftLineForward")).toEqual({ range: [0, 2], isCode: false });
    expect(take("A\n|B", "deleteSoftLineBackward")).toEqual({ range: [1, 4], isCode: false });
    expect(take("A|\nB", "deleteHardLineForward")).toEqual({ range: [1, 4], isCode: false });
    expect(take("AB |CD", "deleteSoftLineBackward")).toEqual({ range: [3, 3], isCode: false });
  });
});
