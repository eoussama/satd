import type { ISheetChange } from "../../src/types/edit.type.ts";

import { describe, expect, it } from "vitest";

import { applySheetChanges, composeSheetChanges } from "../../src/helpers/change.helper.ts";



/**
 * @description
 * A text of ten digits, each of which says where it stands
 */
const DIGITS = "0123456789";

describe("applySheetChanges", () => {
  it("should leave a text alone when there is nothing to change", () => {
    expect(applySheetChanges(DIGITS, [])).toBe(DIGITS);
  });

  it("should put a text in the place of a stretch", () => {
    expect(applySheetChanges(DIGITS, [{ start: 2, end: 5, text: "abc" }])).toBe("01abc56789");
    expect(applySheetChanges(DIGITS, [{ start: 2, end: 5, text: "x" }])).toBe("01x56789");
  });

  it("should take a stretch out when nothing is put in its place", () => {
    expect(applySheetChanges(DIGITS, [{ start: 2, end: 5, text: "" }])).toBe("0156789");
  });

  it("should put a text in where the stretch is empty", () => {
    expect(applySheetChanges(DIGITS, [{ start: 3, end: 3, text: "abc" }])).toBe("012abc3456789");
    expect(applySheetChanges(DIGITS, [{ start: 0, end: 0, text: "<" }, { start: 10, end: 10, text: ">" }])).toBe("<0123456789>");
  });

  it("should make every change against the text as it was before any of them", () => {
    expect(applySheetChanges(DIGITS, [{ start: 1, end: 2, text: "one" }, { start: 5, end: 7, text: "" }, { start: 9, end: 9, text: "!" }])).toBe("0one23478!9");
  });

  it("should not mind the order the changes are given in", () => {
    expect(applySheetChanges(DIGITS, [{ start: 9, end: 9, text: "!" }, { start: 1, end: 2, text: "one" }])).toBe("0one2345678!9");
  });

  it("should put in two texts that go to the same place in the order they are given", () => {
    expect(applySheetChanges(DIGITS, [{ start: 3, end: 3, text: "a" }, { start: 3, end: 3, text: "b" }])).toBe("012ab3456789");
  });

  it("should make a change that puts in and one that takes out at the same place", () => {
    expect(applySheetChanges(DIGITS, [{ start: 3, end: 6, text: "" }, { start: 3, end: 3, text: "x" }])).toBe("012x6789");
    expect(applySheetChanges(DIGITS, [{ start: 3, end: 6, text: "" }, { start: 6, end: 6, text: "x" }])).toBe("012x6789");
  });

  it("should make one change of two that lie over one another, which takes out what either takes out", () => {
    expect(applySheetChanges(DIGITS, [{ start: 2, end: 6, text: "" }, { start: 5, end: 8, text: "" }])).toBe("0189");
    expect(applySheetChanges(DIGITS, [{ start: 2, end: 6, text: "a" }, { start: 3, end: 4, text: "b" }])).toBe("01ab6789");
  });

  it("should replace the whole text", () => {
    expect(applySheetChanges(DIGITS, [{ start: 0, end: 10, text: "new" }])).toBe("new");
    expect(applySheetChanges("", [{ start: 0, end: 0, text: "new" }])).toBe("new");
  });
});

describe("composeSheetChanges", () => {
  /**
   * @description
   * Check that two lists of changes made one after the other, and the one list made of them, give the same text
   *
   * @param first - The changes to make to the digits
   * @param second - The changes to make to what the first give
   * @returns The one list of changes, to make to the digits
   */
  function compose(first: ReadonlyArray<ISheetChange>, second: ReadonlyArray<ISheetChange>): Array<ISheetChange> {
    const composed = composeSheetChanges(DIGITS, first, second);

    expect(applySheetChanges(DIGITS, composed)).toBe(applySheetChanges(applySheetChanges(DIGITS, first), second));

    return composed;
  }

  it("should give no change for no change", () => {
    expect(compose([], [])).toEqual([]);
  });

  it("should give the first changes when there are no second ones, and the second when there are no first", () => {
    expect(compose([{ start: 2, end: 5, text: "abc" }], [])).toEqual([{ start: 2, end: 5, text: "abc" }]);
    expect(compose([], [{ start: 2, end: 5, text: "abc" }])).toEqual([{ start: 2, end: 5, text: "abc" }]);
  });

  it("should tell a later change against the first text, though the first changes moved everything", () => {
    expect(compose([{ start: 1, end: 2, text: "one" }], [{ start: 8, end: 9, text: "six" }])).toEqual([{ start: 1, end: 2, text: "one" }, { start: 6, end: 7, text: "six" }]);
    expect(compose([{ start: 5, end: 8, text: "" }], [{ start: 1, end: 2, text: "x" }])).toEqual([{ start: 1, end: 2, text: "x" }, { start: 5, end: 8, text: "" }]);
  });

  it("should make one change of a later change to what an earlier one put in", () => {
    expect(compose([{ start: 2, end: 4, text: "abcd" }], [{ start: 3, end: 5, text: "X" }])).toEqual([{ start: 2, end: 4, text: "aXd" }]);
    expect(compose([{ start: 2, end: 2, text: "abcd" }], [{ start: 2, end: 6, text: "" }])).toEqual([]);
  });

  it("should make one change of a later change that reaches over what an earlier one put in", () => {
    expect(compose([{ start: 4, end: 5, text: "abc" }], [{ start: 2, end: 9, text: "X" }])).toEqual([{ start: 2, end: 7, text: "X" }]);
    expect(compose([{ start: 4, end: 5, text: "abc" }], [{ start: 5, end: 9, text: "X" }])).toEqual([{ start: 4, end: 7, text: "aX" }]);
  });

  it("should put a later text before an earlier one that goes to the same place, when it is put in before it", () => {
    expect(compose([{ start: 3, end: 3, text: "a" }], [{ start: 3, end: 3, text: "b" }])).toEqual([{ start: 3, end: 3, text: "ba" }]);
    expect(compose([{ start: 3, end: 3, text: "a" }], [{ start: 4, end: 4, text: "b" }])).toEqual([{ start: 3, end: 3, text: "ab" }]);
  });

  it("should give changes in the order of the first text, of which no two touch", () => {
    const composed = compose([{ start: 0, end: 1, text: "a" }, { start: 8, end: 9, text: "b" }], [{ start: 1, end: 2, text: "c" }, { start: 4, end: 4, text: "d" }]);

    expect(composed).toEqual([{ start: 0, end: 2, text: "ac" }, { start: 4, end: 4, text: "d" }, { start: 8, end: 9, text: "b" }]);
  });

  it("should make one change of two that lie over one another, in either list", () => {
    expect(compose([{ start: 2, end: 6, text: "" }, { start: 5, end: 8, text: "" }], [])).toEqual([{ start: 2, end: 8, text: "" }]);
    expect(compose([], [{ start: 2, end: 6, text: "" }, { start: 5, end: 8, text: "x" }])).toEqual([{ start: 2, end: 8, text: "x" }]);
  });

  it("should give one change for the whole text when it is replaced", () => {
    expect(compose([{ start: 2, end: 3, text: "x" }], [{ start: 0, end: 10, text: "new" }])).toEqual([{ start: 0, end: 10, text: "new" }]);
  });

  it("should make one list of two lists of 50,000 changes each, going through each of them once", () => {
    const text = DIGITS.repeat(50000);
    const first = Array.from({ length: 50000 }, (_, index) => ({ start: index * 10 + 1, end: index * 10 + 2, text: "ab" }));
    const second = Array.from({ length: 50000 }, (_, index) => ({ start: index * 11 + 7, end: index * 11 + 8, text: "" }));
    const composed = composeSheetChanges(text, first, second);

    expect(composed).toHaveLength(100000);
    expect(composed.slice(0, 3)).toEqual([{ start: 1, end: 2, text: "ab" }, { start: 6, end: 7, text: "" }, { start: 11, end: 12, text: "ab" }]);
    expect(applySheetChanges(text, composed)).toBe(applySheetChanges(applySheetChanges(text, first), second));
  });

  it("should give the same text as making the changes one after the other, whatever they are", () => {
    let seed = 7;
    const next = (limit: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;

      return seed % limit;
    };
    const changesFor = (length: number) => {
      const changes: Array<ISheetChange> = [];
      let at = 0;

      while (at < length && changes.length < 4) {
        const start = at + next(length - at + 1);
        const end = start + next(Math.min(3, length - start) + 1);

        changes.push({ start, end, text: "abc".slice(0, next(4)) });
        at = end + 1;
      }

      return changes;
    };

    for (let round = 0; round < 500; round++) {
      const first = changesFor(DIGITS.length);

      compose(first, changesFor(applySheetChanges(DIGITS, first).length));
    }
  });
});
