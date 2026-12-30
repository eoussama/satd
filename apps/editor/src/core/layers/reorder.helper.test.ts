import type { TNullable } from "@eoussama/core";
import type { IDocument, IMemberKey, IMemberPlace, TScope } from "@satd/model";

import type { TNest } from "../../test/groups.ts";
import type { IDropPlace } from "../types/layer.type.ts";

import { createDocument, createTextDraw, EScope, MAX_GROUP_DEPTH, moveMembers } from "@satd/model";
import { describe, expect, it } from "vitest";

import { nest, toNest } from "../../test/groups.ts";
import { LAYER_SCROLL_MOST, LAYER_SCROLL_SPEED } from "../consts/layers.const.ts";
import { toGroupUnit, toPicked, toTextDrawUnit } from "../group/unit.helper.ts";
import { findDropPlace, getDragScrollSpeed, setScope } from "./reorder.helper.ts";
import { toGroupRowKey, toLayerRows } from "./rows.helper.ts";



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
function over(scope: TScope, above: TNullable<string>): IMemberPlace {
  return { scope, group: null, above: above === null ? null : toTextDrawUnit(above) };
}

describe("reordering TextDraws", () => {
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
    const document = documentOf("abXY");
    const rows = toLayerRows(document);

    /**
     * @description
     * Find where a drag of the rows of some TextDraws drops
     *
     * @param dragged - The letters that are dragged, in small
     * @param row - How far down the list the pointer is, in rows
     * @returns The place, or null when there is none
     */
    const find = (dragged: string, row: number): TNullable<IDropPlace> => findDropPlace(document, rows, [...dragged].map(toTextDrawUnit), { row, level: 0 });

    it("should be over the row under the gap, in the scope of the row over it", () => {
      expect(find("x", 5)).toEqual({ target: over(EScope.GLOBAL, "a"), gap: 5, depth: 0, into: null });
      expect(find("x", 1)).toEqual({ target: over(EScope.PLAYER, "y"), gap: 1, depth: 0, into: null });
    });

    it("should be under all of a scope at the gap after its last row", () => {
      expect(find("b", 6)).toMatchObject({ target: over(EScope.GLOBAL, null), gap: 6 });
      expect(find("y", 3)).toMatchObject({ target: over(EScope.PLAYER, null), gap: 3 });
    });

    it("should be the top of a scope at the gap right under its head", () => {
      expect(find("a", 4)).toMatchObject({ target: over(EScope.GLOBAL, "b"), gap: 4 });
    });

    it("should take the gap over the first head as the top of its scope", () => {
      expect(find("x", 0)).toMatchObject({ target: over(EScope.PLAYER, "y"), gap: 1 });
    });

    it("should pass over the rows that are dragged to the first that stays", () => {
      expect(find("b", 4)).toMatchObject({ target: over(EScope.GLOBAL, "a"), gap: 4 });
      expect(find("ba", 4)).toMatchObject({ target: over(EScope.GLOBAL, null), gap: 4 });
    });

    it("should take a gap past the end as the last one, and the nearest one for a place between two", () => {
      expect(find("b", 40)?.gap).toBe(6);
      expect(find("b", 4.6)?.gap).toBe(5);
      expect(find("b", 4.4)?.gap).toBe(4);
    });

    it("should be the top of a scope that has no TextDraw, under its head", () => {
      const lonely = documentOf("a");

      expect(findDropPlace(lonely, toLayerRows(lonely), [toTextDrawUnit("a")], { row: 1, level: 0 })).toMatchObject({ target: over(EScope.PLAYER, null), gap: 1 });
    });

    it("should be nowhere in a list with no row", () => {
      expect(findDropPlace(documentOf(""), [], [toTextDrawUnit("a")], { row: 0, level: 0 })).toBeNull();
    });
  });

  describe("where a drag would drop among groups", () => {
    /**
     * @description
     * Drop some of a document where the pointer is over the list of layers, and tell how it is grouped then
     *
     * @param document - The document
     * @param opened - The groups that are open in the list
     * @param units - What is dragged
     * @param row - How far down the list the pointer is, in rows
     * @param level - How far across the list it is, in steps of what a row is indented by
     * @returns What stands in the document, or null when it cannot be dropped there
     */
    function drop(document: IDocument, opened: ReadonlyArray<string>, units: ReadonlyArray<IMemberKey>, row: number, level: number = 0): TNullable<ReadonlyArray<TNest>> {
      const place = findDropPlace(document, toLayerRows(document, { opened: new Set(opened) }), units, { row, level });

      return place === null ? null : toNest(moveMembers(document, toPicked(units), place.target));
    }

    // The rows are: the head of the player's, which is empty, the head of the global ones, d, Card, c, b, a.
    const document = nest("a", { Card: ["b", "c"] }, "d");
    const d = [toTextDrawUnit("d")];

    it("should be into a closed group over the middle of its row, on top of what is in it", () => {
      // Closed, its row is the fourth, and a comes right after it.
      expect(findDropPlace(document, toLayerRows(document), d, { row: 3.5, level: 0 })).toEqual({ target: { scope: EScope.GLOBAL, group: "Card", above: toTextDrawUnit("c") }, gap: 4, depth: 1, into: toGroupRowKey(EScope.GLOBAL, "Card") });
      expect(drop(document, [], d, 3.5)).toEqual(["a", { Card: ["b", "c", "d"] }]);
      expect(drop(document, [], [toTextDrawUnit("a")], 3.3)).toEqual([{ Card: ["b", "c", "a"] }, "d"]);
    });

    it("should be over and under a closed group near the edges of its row", () => {
      expect(drop(document, [], [toTextDrawUnit("a")], 3.1)).toEqual([{ Card: ["b", "c"] }, "a", "d"]);
      expect(drop(document, [], d, 3.9)).toEqual(["a", "d", { Card: ["b", "c"] }]);
    });

    it("should be between the rows of an open group, right under its own as the top of it", () => {
      expect(drop(document, ["Card"], d, 4)).toEqual(["a", { Card: ["b", "c", "d"] }]);
      expect(drop(document, ["Card"], d, 5)).toEqual(["a", { Card: ["b", "d", "c"] }]);
    });

    it("should be the bottom of a group or right under it at the gap under its last row, by how far across the pointer is", () => {
      expect(drop(document, ["Card"], d, 6, 1.2)).toEqual(["a", { Card: ["d", "b", "c"] }]);
      expect(drop(document, ["Card"], d, 6, 0.4)).toEqual(["a", "d", { Card: ["b", "c"] }]);
      expect(drop(document, ["Card"], d, 6, 9)).toEqual(["a", { Card: ["d", "b", "c"] }]);
      expect(drop(document, ["Card"], d, 6, -3)).toEqual(["a", "d", { Card: ["b", "c"] }]);
    });

    it("should tell each of the groups that end at one gap", () => {
      // The rows are: two heads, Outer, Inner, a.
      const deep = nest("b", { Outer: [{ Inner: ["a"] }] });
      const at = (level: number): unknown => drop(deep, ["Outer", "Inner"], [toTextDrawUnit("b")], 5, level);

      expect(at(0)).toEqual(["b", { Outer: [{ Inner: ["a"] }] }]);
      expect(at(1)).toEqual([{ Outer: ["b", { Inner: ["a"] }] }]);
      expect(at(2)).toEqual([{ Outer: [{ Inner: ["b", "a"] }] }]);
    });

    it("should take what is dragged out of its group, and the group with it once nothing is left in it", () => {
      expect(drop(document, ["Card"], [toTextDrawUnit("c")], 2)).toEqual(["a", { Card: ["b"] }, "d", "c"]);
      expect(drop(document, ["Card"], [toTextDrawUnit("b"), toTextDrawUnit("c")], 2)).toEqual(["a", "d", "b", "c"]);
    });

    it("should move a group whole, into another as well, and never into itself", () => {
      const two = nest({ Card: ["a", "b"] }, { Other: ["c"] });

      // The rows are: two heads, Other, Card.
      expect(drop(two, [], [toGroupUnit("Card")], 2.5)).toEqual([{ Other: ["c", { Card: ["a", "b"] }] }]);
      expect(drop(two, [], [toGroupUnit("Card")], 2)).toEqual([{ Other: ["c"] }, { Card: ["a", "b"] }]);
      // Open, the gaps in it are those of what is around it.
      expect(drop(two, ["Card"], [toGroupUnit("Card")], 5)).toEqual([{ Card: ["a", "b"] }, { Other: ["c"] }]);
    });

    it("should go nowhere that groups would stand deeper in one another than they can", () => {
      const deep = (depth: number): TNest => depth === 0 ? "a" : { [`g${depth}`]: [deep(depth - 1)] };
      const full = nest(deep(MAX_GROUP_DEPTH), { Card: ["b"] });
      const almost = nest(deep(MAX_GROUP_DEPTH - 1), { Card: ["b"] });
      const opened = full.groups.map(({ id }) => id).filter(id => id !== "Card");

      // The rows are: two heads, Card, and then the deep ones with the TextDraw in the innermost.
      expect(drop(full, opened, [toGroupUnit("Card")], 40, 40)).toBeNull();
      expect(drop(full, opened, [toGroupUnit("Card")], 40, MAX_GROUP_DEPTH - 1)).not.toBeNull();
      expect(drop(full, opened, [toTextDrawUnit("b")], 40, 40)).not.toBeNull();
      expect(drop(almost, [], [toGroupUnit(`g${MAX_GROUP_DEPTH - 1}`)], 2.5)).not.toBeNull();
      expect(drop(full, [], [toGroupUnit(`g${MAX_GROUP_DEPTH}`)], 2.5)).toBeNull();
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
      const rows = toLayerRows(document, { found: { textdraws: new Set(shown), groups: new Set() } });
      const place = findDropPlace(document, rows, [...dragged].map(toTextDrawUnit), { row: gap, level: 0 }, true);

      return place === null ? null : lettersOf(moveMembers(document, { groups: [], textdraws: [...dragged] }, place.target));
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

  // The list is 400 pixels tall, from 100 to 500 down the window, and scrolls within 24 pixels of either end.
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
