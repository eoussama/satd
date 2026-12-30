import type { IMemberKey } from "@satd/model";

import { describe, expect, it } from "vitest";

import { editNest, nest } from "../../test/groups.ts";
import { createReach, findInside, partByReach, toThings, withAdded } from "./reach.helper.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "./unit.helper.ts";



const DOCUMENT = nest("a", { Card: ["b", { Buttons: ["c", { Icon: ["d"] }] }, "e"] }, "f");

/**
 * @description
 * Tell what a click takes of each TextDraw of the document
 *
 * @param units - What is selected
 * @param isDeep - Whether Control or Command is held
 * @returns What it takes of a, b, c, d, e and f
 */
function reached(units: ReadonlyArray<IMemberKey>, isDeep: boolean = false): Array<string> {
  return ["a", "b", "c", "d", "e", "f"].map(createReach(DOCUMENT, units, isDeep)).map(({ id }) => id);
}

describe("what a click on the canvas takes", () => {
  it("should be the outermost group around the TextDraw, and one in no group itself", () => {
    expect(reached([])).toEqual(["a", "Card", "Card", "Card", "Card", "f"]);
    expect(reached([toTextDrawUnit("a")])).toEqual(["a", "Card", "Card", "Card", "Card", "f"]);
    expect(reached([toGroupUnit("Card")])).toEqual(["a", "Card", "Card", "Card", "Card", "f"]);
  });

  it("should be what is right in the group that was gone into, once something in it is selected", () => {
    expect(reached([toTextDrawUnit("b")])).toEqual(["a", "b", "Buttons", "Buttons", "e", "f"]);
    expect(reached([toGroupUnit("Buttons")])).toEqual(["a", "b", "Buttons", "Buttons", "e", "f"]);
    expect(reached([toTextDrawUnit("c")])).toEqual(["a", "b", "c", "Icon", "e", "f"]);
    expect(reached([toTextDrawUnit("d")])).toEqual(["a", "b", "c", "d", "e", "f"]);
  });

  it("should be the TextDraw itself with Control or Command, at any depth", () => {
    expect(reached([], true)).toEqual(["a", "b", "c", "d", "e", "f"]);
  });

  it("should be each thing once, the one on top first", () => {
    editNest("a", { Card: ["b", "c"] });
    selectUnits([]);

    expect(toThings(["c", "b", "a"], false)).toEqual(["group Card", "textdraw a"]);
    expect(toThings(["c", "b"], true)).toEqual(["textdraw c", "textdraw b"]);
  });

  it("should part what a marquee can touch into the things it takes", () => {
    expect(partByReach(["a", "b", "d", "f"], createReach(DOCUMENT, [], false))).toEqual([
      [toTextDrawUnit("a"), ["a"]],
      [toGroupUnit("Card"), ["b", "d"]],
      [toTextDrawUnit("f"), ["f"]],
    ]);
  });
});

describe("going into a group", () => {
  it("should take what is right in it on the way to the TextDraw on top there", () => {
    expect(findInside(DOCUMENT, "Card", ["d"])).toEqual(toGroupUnit("Buttons"));
    expect(findInside(DOCUMENT, "Buttons", ["d"])).toEqual(toGroupUnit("Icon"));
    expect(findInside(DOCUMENT, "Icon", ["d"])).toEqual(toTextDrawUnit("d"));
    expect(findInside(DOCUMENT, "Card", ["f", "b"])).toEqual(toTextDrawUnit("b"));
    expect(findInside(DOCUMENT, "Buttons", ["f", "b"])).toBeNull();
  });
});

describe("adding to what is selected", () => {
  it("should let go of the group that holds what is added, and of what is in a group that is", () => {
    expect(withAdded(DOCUMENT, [toGroupUnit("Card"), toTextDrawUnit("a"), toTextDrawUnit("d")], toTextDrawUnit("d"))).toEqual([toTextDrawUnit("a"), toTextDrawUnit("d")]);
    expect(withAdded(DOCUMENT, [toTextDrawUnit("b"), toTextDrawUnit("a"), toGroupUnit("Card")], toGroupUnit("Card"))).toEqual([toTextDrawUnit("a"), toGroupUnit("Card")]);
  });
});
