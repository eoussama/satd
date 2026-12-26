import type { TNullable } from "@eoussama/core";
import type { IDocument, TScope } from "@satd/model";

import type { IStackTarget } from "../types/layer.type.ts";

import { createDocument, createTextDraw, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { LAYER_SCROLL_MOST, LAYER_SCROLL_SPEED } from "../consts/layers.const.ts";
import { bringForward, bringToFront, findDropPlace, findShownDropPlace, getDragScrollSpeed, moveTextDraws, sendBackward, sendToBack, setScope } from "./reorder.helper.ts";
import { toLayerRows } from "./rows.helper.ts";



/**
 * @description
 * Make a document of TextDraws named by a letter each: a small letter is global, and a capital a player's own
 *
 * @param letters - The letters, in the order a script creates the TextDraws
 * @returns The document
 */
function documentOf(letters: string): IDocument {
  return createDocument({
    name: "Untitled",
    textdraws: [...letters].map(letter => createTextDraw({ id: letter.toLowerCase(), name: letter, scope: letter === letter.toLowerCase() ? EScope.GLOBAL : EScope.PLAYER })),
  });
}

/**
 * @description
 * Write a document back as letters: a small letter for a global TextDraw, and a capital for a player's own
 *
 * @param document - The document
 * @returns The letters, in the order of the document
 */
function lettersOf(document: IDocument): string {
  return document.textdraws.map(textdraw => textdraw.scope === EScope.GLOBAL ? textdraw.id : textdraw.id.toUpperCase()).join("");
}

/**
 * @description
 * Make the target of a move
 *
 * @param scope - The scope moved in
 * @param above - The id of the TextDraw moved over, or null for under all
 * @returns The target
 */
function over(scope: TScope, above: TNullable<string>): IStackTarget {
  return { scope, above };
}

describe("reordering TextDraws", () => {
  describe("moving", () => {
    it("should put a TextDraw right over another of its scope", () => {
      expect(lettersOf(moveTextDraws(documentOf("abcd"), ["a"], over(EScope.GLOBAL, "c")))).toBe("bcad");
      expect(lettersOf(moveTextDraws(documentOf("abcd"), ["d"], over(EScope.GLOBAL, "a")))).toBe("adbc");
    });

    it("should put a TextDraw under all of its scope", () => {
      expect(lettersOf(moveTextDraws(documentOf("abcd"), ["c"], over(EScope.GLOBAL, null)))).toBe("cabd");
    });

    it("should move several at once, in the order they have among themselves", () => {
      expect(lettersOf(moveTextDraws(documentOf("abcde"), ["d", "a"], over(EScope.GLOBAL, "e")))).toBe("bcead");
      expect(lettersOf(moveTextDraws(documentOf("abcde"), ["e", "c"], over(EScope.GLOBAL, null)))).toBe("ceabd");
    });

    it("should leave the TextDraws of the other scope where they are among the others", () => {
      expect(lettersOf(moveTextDraws(documentOf("aXbYc"), ["a"], over(EScope.GLOBAL, "c")))).toBe("XbYca");
      expect(lettersOf(moveTextDraws(documentOf("aXbYc"), ["c"], over(EScope.GLOBAL, null)))).toBe("caXbY");
    });

    it("should give a TextDraw the scope it is moved into", () => {
      expect(lettersOf(moveTextDraws(documentOf("abXY"), ["a"], over(EScope.PLAYER, "x")))).toBe("bXAY");
      expect(lettersOf(moveTextDraws(documentOf("abXY"), ["y"], over(EScope.GLOBAL, null)))).toBe("yabX");
    });

    it("should put a TextDraw in a scope that has none", () => {
      const moved = moveTextDraws(documentOf("abc"), ["b"], over(EScope.PLAYER, null));

      expect(lettersOf(moved)).toBe("acB");
    });

    it("should change nothing of the TextDraws that do not move, nor of one that moves within its scope", () => {
      const document = documentOf("abc");
      const moved = moveTextDraws(document, ["a"], over(EScope.GLOBAL, "c"));

      expect(moved.textdraws).toEqual([document.textdraws[1], document.textdraws[2], document.textdraws[0]]);
      expect(moved.textdraws[2]).toBe(document.textdraws[0]);
    });

    it("should be the same document when nothing moves", () => {
      const document = documentOf("abc");

      expect(moveTextDraws(document, ["b"], over(EScope.GLOBAL, "a"))).toBe(document);
      expect(moveTextDraws(document, ["a"], over(EScope.GLOBAL, null))).toBe(document);
      expect(moveTextDraws(document, [], over(EScope.GLOBAL, "a"))).toBe(document);
      expect(moveTextDraws(document, ["z"], over(EScope.GLOBAL, "a"))).toBe(document);
    });

    it("should go under all of the scope when the TextDraw to go over is not of that scope", () => {
      expect(lettersOf(moveTextDraws(documentOf("abX"), ["b"], over(EScope.GLOBAL, "x")))).toBe("baX");
    });
  });

  describe("bringing to the front and sending to the back", () => {
    it("should put TextDraws over all the others of their scope", () => {
      expect(lettersOf(bringToFront(documentOf("abcd"), ["a", "c"]))).toBe("bdac");
    });

    it("should put TextDraws under all the others of their scope", () => {
      expect(lettersOf(sendToBack(documentOf("abcd"), ["b", "d"]))).toBe("bdac");
    });

    it("should keep each TextDraw in its scope when both scopes are picked from", () => {
      expect(lettersOf(bringToFront(documentOf("aXbY"), ["a", "x"]))).toBe("baYX");
      expect(lettersOf(sendToBack(documentOf("aXbY"), ["b", "y"]))).toBe("baYX");
    });

    it("should be the same document when they are there already", () => {
      const document = documentOf("abcd");

      expect(bringToFront(document, ["d"])).toBe(document);
      expect(bringToFront(document, ["c", "d"])).toBe(document);
      expect(sendToBack(document, ["a", "b"])).toBe(document);
      expect(bringToFront(document, ["a", "b", "c", "d"])).toBe(document);
    });
  });

  describe("changing the scope", () => {
    it("should give the TextDraws the scope and leave the order of the document", () => {
      expect(lettersOf(setScope(documentOf("abc"), ["b"], EScope.PLAYER))).toBe("aBc");
      expect(lettersOf(setScope(documentOf("aBC"), ["b", "c"], EScope.GLOBAL))).toBe("abc");
    });

    it("should be the same document when they have the scope already", () => {
      const document = documentOf("aB");

      expect(setScope(document, ["a"], EScope.GLOBAL)).toBe(document);
      expect(setScope(document, ["z"], EScope.PLAYER)).toBe(document);
    });
  });

  describe("where a drag would drop", () => {
    // The rows of "abXY" are: the head of the player's, Y, X, the head of the global ones, b, a.
    const rows = toLayerRows(documentOf("abXY").textdraws);

    it("should be over the row under the gap, in the scope of the row over it", () => {
      expect(findDropPlace(rows, ["x"], 5)).toEqual({ target: over(EScope.GLOBAL, "a"), gap: 5 });
      expect(findDropPlace(rows, ["x"], 1)).toEqual({ target: over(EScope.PLAYER, "y"), gap: 1 });
    });

    it("should be under all of a scope at the gap after its last row", () => {
      expect(findDropPlace(rows, ["b"], 6)).toEqual({ target: over(EScope.GLOBAL, null), gap: 6 });
      expect(findDropPlace(rows, ["y"], 3)).toEqual({ target: over(EScope.PLAYER, null), gap: 3 });
    });

    it("should be the top of a scope at the gap right under its head", () => {
      expect(findDropPlace(rows, ["a"], 4)).toEqual({ target: over(EScope.GLOBAL, "b"), gap: 4 });
    });

    it("should take the gap over the first head as the top of its scope", () => {
      expect(findDropPlace(rows, ["x"], 0)).toEqual({ target: over(EScope.PLAYER, "y"), gap: 1 });
    });

    it("should pass over the rows that are dragged to the first that stays", () => {
      expect(findDropPlace(rows, ["b"], 4)).toEqual({ target: over(EScope.GLOBAL, "a"), gap: 4 });
      expect(findDropPlace(rows, ["b", "a"], 4)).toEqual({ target: over(EScope.GLOBAL, null), gap: 4 });
    });

    it("should take a gap past the end as the last one, and the nearest one for a place between two", () => {
      expect(findDropPlace(rows, ["b"], 40)?.gap).toBe(6);
      expect(findDropPlace(rows, ["b"], 4.6)?.gap).toBe(5);
      expect(findDropPlace(rows, ["b"], 4.4)?.gap).toBe(4);
    });

    it("should be the top of a scope that has no TextDraw, under its head", () => {
      const lonely = toLayerRows(documentOf("a").textdraws);

      expect(findDropPlace(lonely, ["a"], 1)).toEqual({ target: over(EScope.PLAYER, null), gap: 1 });
    });

    it("should be nowhere in a list with no row", () => {
      expect(findDropPlace([], ["a"], 0)).toBeNull();
    });

    it("should reorder as the list shows it when the drop is made", () => {
      const document = documentOf("abcd");
      const shown = toLayerRows(document.textdraws);
      const place = findDropPlace(shown, ["a"], 2);

      // The list shows d, c, b, a under two heads. Dropping a at the gap under the head of the global ones puts it on top.
      expect(lettersOf(moveTextDraws(document, ["a"], place!.target))).toBe("bcda");
    });
  });

  // The list is 400 pixels tall, from 100 to 500 down the window, and scrolls within 24 pixels of either end.
  describe("bringing forward and sending backward", () => {
    it("should move a TextDraw past the next one of its scope", () => {
      expect(lettersOf(bringForward(documentOf("abcd"), ["b"]))).toBe("acbd");
      expect(lettersOf(sendBackward(documentOf("abcd"), ["c"]))).toBe("acbd");
    });

    it("should move several by one place each, in the order they have", () => {
      expect(lettersOf(bringForward(documentOf("abcde"), ["a", "b"]))).toBe("cabde");
      expect(lettersOf(bringForward(documentOf("abcde"), ["a", "d"]))).toBe("baced");
      expect(lettersOf(sendBackward(documentOf("abcde"), ["b", "e"]))).toBe("baced");
    });

    it("should keep those that are at the end already, and what is lined up behind them, in their order", () => {
      const document = documentOf("abcd");

      expect(bringForward(document, ["c", "d"])).toBe(document);
      expect(sendBackward(document, ["a"])).toBe(document);
      expect(lettersOf(bringForward(document, ["b", "d"]))).toBe("acbd");
    });

    it("should pass over what is of the other scope, which has an order of its own", () => {
      expect(lettersOf(bringForward(documentOf("aXbY"), ["a"]))).toBe("bXaY");
      expect(lettersOf(sendBackward(documentOf("aXbY"), ["y", "b"]))).toBe("bYaX");
    });

    it("should change nothing for no TextDraw", () => {
      const document = documentOf("abc");

      expect(bringForward(document, [])).toBe(document);
    });
  });

  describe("a drop while only some of the list shows", () => {
    /**
     * @description
     * Drop some of what shows at a gap of the list, and write the document it makes. The list shows it from the last letter, a player's own first.
     *
     * @param letters - The document
     * @param shown - The letters that show, in small
     * @param dragged - The letters that are dragged, in small
     * @param gap - The gap they are dropped at: the number of rows above it, the heads of the scopes among them
     * @returns The letters of the document after the drop, or null when it would move nothing
     */
    function drop(letters: string, shown: string, dragged: string, gap: number): TNullable<string> {
      const document = documentOf(letters);
      const place = findShownDropPlace(document.textdraws, toLayerRows(document.textdraws, new Set(shown)), [...dragged], gap);

      return place === null ? null : lettersOf(moveTextDraws(document, [...dragged], place.target));
    }

    it("should land between the two rows it is dropped between, right over the lower of them, whatever lies there that does not show", () => {
      // The list shows e, c and a, with d and b between them.
      expect(drop("abcde", "ace", "e", 3)).toBe("aebcd");
      expect(drop("abcde", "ace", "a", 2)).toBe("bcade");
      expect(drop("abcde", "ace", "a", 1)).toBe("bcdea");
    });

    it("should land right under the last row that shows when it is dropped under it, and not under all of the scope", () => {
      // The list shows e and c, with b and a under them.
      expect(drop("abcde", "ce", "e", 3)).toBe("abecd");
      expect(drop("abcde", "ae", "e", 3)).toBe("eabcd");
    });

    it("should move nothing where the rows that show would stay as they are, since only what does not show would be passed", () => {
      expect(drop("abcde", "ace", "c", 2)).toBeNull();
      expect(drop("abcde", "ace", "c", 3)).toBeNull();
      expect(drop("abcde", "c", "c", 1)).toBeNull();
      expect(drop("abcde", "c", "c", 2)).toBeNull();
      expect(drop("abcde", "ace", "ace", 4)).toBeNull();
    });

    it("should give what is dropped in the other scope that scope, between the rows that show of it", () => {
      // The list shows the head of the player's, X, the head of the global ones, c and a.
      expect(drop("abcWX", "acx", "a", 2)).toBe("bcWAX");
      expect(drop("abcWX", "acx", "x", 4)).toBe("axbcW");
      expect(drop("abcX", "cx", "cx", 4)).toBe("abcx");
    });
  });

  describe("how fast the list scrolls under a drag", () => {
    it("should not scroll while the pointer is in the middle of the list", () => {
      expect(getDragScrollSpeed(300, 100, 500, 0)).toBe(0);
      expect(getDragScrollSpeed(124, 100, 500, 0)).toBe(0);
      expect(getDragScrollSpeed(476, 100, 500, 0)).toBe(0);
    });

    it("should scroll toward the bottom near the bottom, and toward the top near the top", () => {
      expect(getDragScrollSpeed(488, 100, 500, 0)).toBeGreaterThan(0);
      expect(getDragScrollSpeed(112, 100, 500, 0)).toBeLessThan(0);
      expect(getDragScrollSpeed(112, 100, 500, 0)).toBe(-getDragScrollSpeed(488, 100, 500, 0));
    });

    it("should scroll faster the nearer the pointer is to the edge, and faster still past it", () => {
      expect(getDragScrollSpeed(488, 100, 500, 0)).toBe(LAYER_SCROLL_SPEED / 2);
      expect(getDragScrollSpeed(500, 100, 500, 0)).toBe(LAYER_SCROLL_SPEED);
      expect(getDragScrollSpeed(524, 100, 500, 0)).toBe(LAYER_SCROLL_SPEED * 2);
      expect(getDragScrollSpeed(76, 100, 500, 0)).toBe(-LAYER_SCROLL_SPEED * 2);
    });

    it("should scroll faster the longer the pointer stays near the edge", () => {
      const first = getDragScrollSpeed(500, 100, 500, 0);
      const later = getDragScrollSpeed(500, 100, 500, 1000);

      expect(later).toBe(first * 3);
      expect(getDragScrollSpeed(500, 100, 500, 2000)).toBeGreaterThan(later);
    });

    it("should never scroll faster than the most, either way", () => {
      expect(getDragScrollSpeed(500, 100, 500, 60_000)).toBe(LAYER_SCROLL_MOST);
      expect(getDragScrollSpeed(100, 100, 500, 60_000)).toBe(-LAYER_SCROLL_MOST);
    });

    it("should not scroll a list too short to have a middle between its two edges", () => {
      expect(getDragScrollSpeed(110, 100, 148, 0)).toBe(0);
      expect(getDragScrollSpeed(100, 100, 100, 0)).toBe(0);
    });
  });
});
