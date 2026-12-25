import { describe, expect, it } from "vitest";

import { assignGroups, cutByWeight, matchItems, pickIncreasing } from "../../src/helpers/match.helper.ts";
import { createRandom } from "../builders/scene.builder.ts";



/**
 * @description
 * Find how long the longest list is that two lists have in common, in order, by trying every pair of places
 *
 * @param before - A list
 * @param after - Another
 * @returns How many items they share
 */
function countCommon(before: ReadonlyArray<string>, after: ReadonlyArray<string>): number {
  const lengths = [...before, ""].map(() => Array.from<number>({ length: after.length + 1 }).fill(0));

  before.forEach((one, row) => after.forEach((other, column) => {
    lengths[row + 1]![column + 1] = one === other ? lengths[row]![column]! + 1 : Math.max(lengths[row]![column + 1]!, lengths[row + 1]![column]!);
  }));

  return lengths.at(-1)?.at(-1) ?? 0;
}

describe("pickIncreasing", () => {
  it("should pick as many numbers as go up, and tell their places", () => {
    expect(pickIncreasing(Int32Array.from([3, 0, 1, 7, 2, 5]))).toEqual([1, 2, 4, 5]);
    expect(pickIncreasing(Int32Array.from([5, 0, 1, 2, 3]))).toEqual([1, 2, 3, 4]);
    expect(pickIncreasing(Int32Array.from([1, 2, 3, 4, 0]))).toEqual([0, 1, 2, 3]);
  });

  it("should pass over the numbers below zero, and pick no number twice", () => {
    expect(pickIncreasing(Int32Array.from([-1, 4, -1, 4, 6, -1]))).toHaveLength(2);
    expect(pickIncreasing(Int32Array.from([-1, -1]))).toEqual([]);
    expect(pickIncreasing(new Int32Array(0))).toEqual([]);
  });
});

describe("matchItems", () => {
  it("should match every item of a list that did not change", () => {
    expect([...matchItems(["a", "b", "c"], ["a", "b", "c"])]).toEqual([0, 1, 2]);
  });

  it("should match everything but what was replaced, added or taken out", () => {
    expect([...matchItems(["a", "b", "c", "d"], ["a", "x", "c", "d"])]).toEqual([0, -1, 2, 3]);
    expect([...matchItems(["a", "b", "c"], ["a", "x", "y", "b", "c"])]).toEqual([0, -1, -1, 1, 2]);
    expect([...matchItems(["a", "b", "c", "d"], ["a", "d"])]).toEqual([0, 3]);
    expect([...matchItems([], ["a"])]).toEqual([-1]);
    expect([...matchItems(["a"], [])]).toEqual([]);
  });

  it("should leave the one item unmatched that was put elsewhere", () => {
    expect([...matchItems(["a", "b", "c", "d", "e"], ["b", "c", "d", "a", "e"])]).toEqual([1, 2, 3, -1, 4]);
    expect([...matchItems(["a", "b", "c", "d", "e"], ["e", "a", "b", "c", "d"])]).toEqual([-1, 0, 1, 2, 3]);
  });

  it("should match as many as there can be, each with the very same item, in places that go up", () => {
    const random = createRandom(9);

    for (let round = 0; round < 1500; round++) {
      const before = Array.from({ length: Math.floor(random() * 14) }, (_, index) => `${index}`);
      const after = before.filter(() => random() < 0.8).flatMap(item => random() < 0.2 ? [`new ${item}`, item] : [item]);

      for (let swap = 0; swap < 2 && after.length > 0; swap++) {
        const [item] = after.splice(Math.floor(random() * after.length), 1);

        after.splice(Math.floor(random() * (after.length + 1)), 0, item!);
      }

      const places = [...matchItems(before, after)];
      const matched = places.filter(place => place !== -1);

      expect(places.every((place, index) => place === -1 || before[place] === after[index])).toBe(true);
      expect(matched).toEqual([...new Set(matched)].sort((one, other) => one - other));
      expect(matched).toHaveLength(countCommon(before, after));
    }
  });
});

describe("assignGroups", () => {
  it("should leave every item in the group it was in", () => {
    expect([...assignGroups(Int32Array.from([0, 1, 2, 3, 4]), [2, 3])]).toEqual([0, 0, 1, 1, 1]);
  });

  it("should put an item in the group of the one it takes the place of", () => {
    expect([...assignGroups(Int32Array.from([0, 1, -1, 3, 4]), [2, 3])]).toEqual([0, 0, 1, 1, 1]);
    expect([...assignGroups(Int32Array.from([-1, -1, -1, -1]), [2, 2])]).toEqual([0, 0, 1, 1]);
  });

  it("should put an item that takes the place of none in the group of the one before it", () => {
    expect([...assignGroups(Int32Array.from([0, 1, -1, -1, 2, 3]), [2, 2])]).toEqual([0, 0, 0, 0, 1, 1]);
    expect([...assignGroups(Int32Array.from([-1, 0, 1]), [1, 1])]).toEqual([0, 0, 1]);
  });

  it("should skip a group nothing is left of", () => {
    expect([...assignGroups(Int32Array.from([0, 5]), [1, 4, 1])]).toEqual([0, 2]);
  });

  it("should put everything in the first group when there was none", () => {
    expect([...assignGroups(Int32Array.from([-1, -1]), [])]).toEqual([0, 0]);
  });
});

describe("cutByWeight", () => {
  it("should close a part by the item that takes it to its weight", () => {
    expect(cutByWeight([4, 4, 4, 4, 4], 8)).toEqual([2, 4, 5]);
    expect(cutByWeight([10, 1, 7, 10], 8)).toEqual([1, 3, 4]);
  });

  it("should make a part of what is left over, unless it weighs little", () => {
    expect(cutByWeight([8, 8, 5], 8)).toEqual([1, 2, 3]);
    expect(cutByWeight([8, 8, 1, 1], 8)).toEqual([1, 4]);
  });

  it("should be one part for a list that weighs less than one, and none for an empty one", () => {
    expect(cutByWeight([1, 0], 8)).toEqual([2]);
    expect(cutByWeight([0], 8)).toEqual([1]);
    expect(cutByWeight([], 8)).toEqual([]);
  });
});
