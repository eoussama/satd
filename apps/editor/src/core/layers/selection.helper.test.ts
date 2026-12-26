import type { IListSelection } from "../types/layer.type.ts";

import { describe, expect, it } from "vitest";

import { findStep, pickInList, settleSelection, stepInList } from "./selection.helper.ts";



const ORDER = ["a", "b", "c", "d", "e"];
const NOTHING: IListSelection = { selection: [], anchor: null, active: null };
const PLAIN = { range: false, toggle: false };
const TOGGLE = { range: false, toggle: true };
const RANGE = { range: true, toggle: false };
const BOTH = { range: true, toggle: true };

/**
 * @description
 * Make a selection whose last row is the one picked last and counted from
 *
 * @param ids - The ids of the selected rows
 * @returns The selection
 */
function selected(...ids: Array<string>): IListSelection {
  return { selection: ids, anchor: ids.at(-1) ?? null, active: ids.at(-1) ?? null };
}

describe("selecting in a list", () => {
  describe("with a click", () => {
    it("should select the row alone, in place of what was selected", () => {
      expect(pickInList(ORDER, selected("a", "b"), "d", PLAIN)).toEqual({ selection: ["d"], anchor: "d", active: "d" });
    });

    it("should add a row with Control or Command, and take it out when it is selected", () => {
      const added = pickInList(ORDER, selected("a"), "c", TOGGLE);
      const removed = pickInList(ORDER, added, "a", TOGGLE);

      expect(added.selection).toEqual(["a", "c"]);
      expect(removed.selection).toEqual(["c"]);
      expect(removed.anchor).toBe("a");
    });

    it("should select every row from the one clicked last to the row with Shift, in the order of the list", () => {
      expect(pickInList(ORDER, selected("b"), "d", RANGE).selection).toEqual(["b", "c", "d"]);
      expect(pickInList(ORDER, selected("d"), "b", RANGE).selection).toEqual(["b", "c", "d"]);
    });

    it("should go on counting from the same row as Shift is clicked again, and replace the range", () => {
      const first = pickInList(ORDER, selected("c"), "e", RANGE);
      const second = pickInList(ORDER, first, "a", RANGE);

      expect(first.anchor).toBe("c");
      expect(second.selection).toEqual(["a", "b", "c"]);
      expect(second.anchor).toBe("c");
      expect(second.active).toBe("a");
    });

    it("should add the range to what was selected with Shift and Control or Command", () => {
      const toggled = pickInList(ORDER, selected("a"), "c", TOGGLE);

      expect(pickInList(ORDER, toggled, "e", BOTH).selection).toEqual(["a", "c", "d", "e"]);
    });

    it("should take Shift as a plain click when nothing is selected to count from", () => {
      expect(pickInList(ORDER, NOTHING, "c", RANGE)).toEqual({ selection: ["c"], anchor: "c", active: "c" });
    });

    it("should change nothing for a row the list does not have", () => {
      const current = selected("a");

      expect(pickInList(ORDER, current, "z", PLAIN)).toBe(current);
    });
  });

  describe("with the arrow keys", () => {
    it("should move to the row after or before the one picked last, and select it alone", () => {
      expect(stepInList(ORDER, selected("b"), 1, false)).toEqual({ selection: ["c"], anchor: "c", active: "c" });
      expect(stepInList(ORDER, selected("b"), -1, false)).toEqual({ selection: ["a"], anchor: "a", active: "a" });
    });

    it("should stop at the ends of the list", () => {
      expect(stepInList(ORDER, selected("e"), 1, false).selection).toEqual(["e"]);
      expect(stepInList(ORDER, selected("a"), -1, false).selection).toEqual(["a"]);
    });

    it("should go to either end of the list", () => {
      expect(stepInList(ORDER, selected("c"), -Infinity, false).selection).toEqual(["a"]);
      expect(stepInList(ORDER, selected("c"), Infinity, false).selection).toEqual(["e"]);
    });

    it("should start at the top going down and at the bottom going up when nothing is selected", () => {
      expect(stepInList(ORDER, NOTHING, 1, false).selection).toEqual(["a"]);
      expect(stepInList(ORDER, NOTHING, -1, false).selection).toEqual(["e"]);
    });

    it("should stretch the selection with Shift, and shrink it again on the way back", () => {
      const down = stepInList(ORDER, selected("b"), 1, true);
      const further = stepInList(ORDER, down, 1, true);
      const back = stepInList(ORDER, further, -1, true);

      expect(down.selection).toEqual(["b", "c"]);
      expect(further.selection).toEqual(["b", "c", "d"]);
      expect(back.selection).toEqual(["b", "c"]);
      expect(back.anchor).toBe("b");
    });

    it("should change nothing in an empty list", () => {
      expect(stepInList([], NOTHING, 1, false)).toBe(NOTHING);
    });
  });

  describe("after the selection changed elsewhere", () => {
    it("should count from the row selected last when the row picked last is no longer selected", () => {
      const settled = settleSelection(ORDER, { selection: ["d", "b"], anchor: "a", active: "a" });

      expect(settled).toEqual({ selection: ["d", "b"], anchor: "b", active: "b" });
    });

    it("should keep counting from rows that are still selected", () => {
      const current = { selection: ["b", "c", "d"], anchor: "b", active: "d" };

      expect(settleSelection(ORDER, current)).toEqual(current);
    });

    it("should count from a row the keyboard went to without picking it, for as long as the same is selected", () => {
      const roaming: IListSelection = { ...selected("b"), active: "d" };

      expect(settleSelection(ORDER, { ...roaming, roamed: roaming.selection }).active).toBe("d");
      expect(findStep(ORDER, { ...roaming, roamed: roaming.selection }, 1)).toBe("e");
      expect(settleSelection(ORDER, { ...roaming, roamed: ["b"] }).active).toBe("b");
      expect(settleSelection(["a", "b"], { ...roaming, roamed: roaming.selection }).active).toBe("b");
    });

    it("should count from nothing when nothing is selected", () => {
      expect(settleSelection(ORDER, { selection: [], anchor: "a", active: "a" })).toEqual(NOTHING);
    });

    it("should move on from the row selected last", () => {
      expect(stepInList(ORDER, { selection: ["d"], anchor: "a", active: "a" }, 1, false).selection).toEqual(["e"]);
    });
  });
});
