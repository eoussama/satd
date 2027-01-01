import type { IDrawnText } from "../types/typing.type.ts";

import { encodeText } from "@satd/fonts";
import { checkText, ETokenKind } from "@satd/layout";
import { describe, expect, it } from "vitest";

import { toDrawn, toDrawnPlace } from "./drawn.helper.ts";



/**
 * @description
 * Tell what is drawn of a text with the caret where a bar stands in it
 *
 * @param marked - What the field holds, with the bar
 * @returns What is drawn, and what stands in the text
 */
function draw(marked: string): IDrawnText {
  const caret = marked.replaceAll("\n", "~n~").indexOf("|");

  return toDrawn(marked.replace("|", ""), caret);
}

/**
 * @description
 * Write the codes of a text down, each with what it is besides a token
 *
 * @param drawn - What is known of the text
 * @param drawn.codes - What stands in it
 * @param drawn.text - The text
 * @returns The codes
 */
function list({ codes, text }: IDrawnText): Array<string> {
  return codes.map(({ end, isBreak, isStray, start }) => `${start}: ${text.slice(start, end)}${isBreak ? " new line" : ""}${isStray ? " alone" : ""}`);
}

describe("what is drawn of a text while it is typed", () => {
  it("should be all of it where the client has nothing against it", () => {
    expect(draw("~r~Item ~w~shop\n$500|")).toMatchObject({ text: "~r~Item ~w~shop~n~$500", drawn: null, cuts: [], open: null });
    expect(draw("|")).toMatchObject({ text: "", drawn: null, cuts: [], codes: [] });
    expect(draw("*no|").drawn).toBeNull();
  });

  it("should be without the code that is being typed, as far as it goes", () => {
    expect(draw("Item ~| shop")).toMatchObject({ drawn: "Item  shop", open: [5, 6], cuts: [[5, 6]] });
    expect(draw("Item ~y| shop")).toMatchObject({ drawn: "Item  shop", open: [5, 7] });
    expect(draw("Item ~y~| shop")).toMatchObject({ drawn: null, open: null });
  });

  it("should know the code that is typed before another by the caret, and not by how the tildes go together", () => {
    expect(draw("Item ~|~w~shop")).toMatchObject({ drawn: "Item ~w~shop", open: [5, 6] });
    expect(draw("~r~~y|~w~shop")).toMatchObject({ drawn: "~r~~w~shop", open: [3, 5] });
    expect(list(draw("Item ~|~w~shop"))).toEqual(["6: ~w~"]);
  });

  it("should not take the end of a code for the start of another", () => {
    expect(draw("Item ~w~|shop ~off")).toMatchObject({ drawn: "Item ~w~shop off", open: null });
  });

  it("should go on with the name of a key once its token is there", () => {
    expect(draw("Press ~k~~PED_|")).toMatchObject({ drawn: "Press ~k~", open: [9, 14] });
    expect(list(draw("Press ~k~~PED_JUMPING~|"))).toEqual(["6: ~k~~PED_JUMPING~"]);
  });

  it("should be without a tilde that has no other, and have the letters after it", () => {
    const drawn = draw("50% ~off today|");

    expect(drawn).toMatchObject({ drawn: "50% off today", open: null, cuts: [[4, 5]] });
    expect(list(drawn)).toEqual(["4: ~ alone"]);
  });

  it("should be without one whose other is further off than a code is long", () => {
    expect(draw(`~${"a".repeat(24)} ~r~B|`).drawn).toBe(`${"a".repeat(24)} ~r~B`);
    expect(draw(`~${"a".repeat(23)}~B|`).drawn).toBeNull();
  });

  it("should be without both what is begun and what is alone", () => {
    const drawn = draw(`50% ~off and then a good many more words ~y| shop`);

    expect(drawn.drawn).toBe("50% off and then a good many more words  shop");
    expect(drawn.open).toEqual([41, 43]);
    expect(list(drawn)).toEqual(["4: ~ alone"]);
  });

  it("should have no code go on over a new line", () => {
    const drawn = draw("Item ~\nshop ~x|\nmore");

    expect(drawn.text).toBe("Item ~~n~shop ~x~n~more");
    expect(drawn.drawn).toBe("Item ~n~shop ~n~more");
    expect(list(drawn)).toEqual(["5: ~ alone", "6: ~n~ new line", "16: ~n~ new line"]);
  });

  it("should have a new line that is typed as a token among the codes, as it is one thing to go over and no new line of the field", () => {
    expect(list(draw("A~n~B|"))).toEqual(["1: ~n~"]);
    expect(draw("A~n~B|").codes[0]).toMatchObject({ kind: ETokenKind.NEW_LINE });
  });

  it("should tell of the characters the game has not", () => {
    expect(list(draw("A\u{1F642}B漢|"))).toEqual(["1: \u{1F642}", "4: 漢"]);
    expect(draw("A漢|").drawn).toBeNull();
  });

  it("should be without the keys where the client takes no text as long with one", () => {
    const long = "a".repeat(250);

    expect(draw(`~k~~PED_DUCK~${long}|`).drawn).toBe(long);
    expect(draw(`~K~${long}~r~|`).drawn).toBe(`${long}~r~`);
    expect(draw(`~k~${"a".repeat(252)}   |`).drawn).toBeNull();
    expect(draw(`~r~${long}${long}|`).drawn).toBeNull();
    // A tilde alone before a k is no key, and is left out once.
    expect(draw(`~k ${long}${long}|`)).toMatchObject({ drawn: `k ${long}${long}`, cuts: [[0, 1]] });
  });

  it("should end where the game takes no more, and never within a code", () => {
    expect(draw(`${"a".repeat(799)}|`).drawn).toBeNull();
    expect(draw(`${"a".repeat(799)}    |`).drawn).toBeNull();
    expect(draw(`${"a".repeat(801)}|`)).toMatchObject({ drawn: "a".repeat(799), cuts: [[799, 801]] });
    expect(list(draw(`${"a".repeat(800)}|`))).toEqual([]);
    expect(draw(`${"a".repeat(797)}~r~b|`).drawn).toBe("a".repeat(797));
    expect(draw(`${"a".repeat(797)}\nb|`).drawn).toBe("a".repeat(797));
    expect(draw(`${"a".repeat(796)}~r~b|`).drawn).toBe(`${"a".repeat(796)}~r~`);
    expect(draw(`~${"a".repeat(800)}~|`)).toMatchObject({ drawn: "a".repeat(799), cuts: [[0, 1], [800, 802]] });
  });

  it("should always be something the client puts no message in place of", () => {
    const parts = ["a", "word", " ", "~", "~", "~r~", "~k~~PED_DUCK~", "\n", "漢", "a".repeat(90), "~x"];
    let state = 5;
    const next = (below: number): number => {
      state = (state * 48271) % 2147483647;

      return state % below;
    };

    for (let round = 0; round < 1500; round++) {
      const value = Array.from({ length: next(16) }, () => parts[next(parts.length)]).join("");
      const text = value.replaceAll("\n", "~n~");
      const { drawn } = toDrawn(value, next(text.length + 1));
      const { bytes } = encodeText((drawn ?? text).trimEnd());

      expect(checkText(bytes).bytes, JSON.stringify(value)).toBe(bytes);
    }
  });
});

describe("a place in what is drawn", () => {
  it("should be as much further to the start as is left out before it", () => {
    expect([0, 5, 6, 7, 8].map(place => toDrawnPlace(place, [[5, 7]]))).toEqual([0, 5, 5, 5, 6]);
    expect([4, 9, 20].map(place => toDrawnPlace(place, [[1, 2], [8, 10]]))).toEqual([3, 7, 17]);
    expect(toDrawnPlace(3, [])).toBe(3);
  });
});
