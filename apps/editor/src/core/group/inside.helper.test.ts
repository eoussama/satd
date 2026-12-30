import { describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { findAround, listInside } from "./inside.helper.ts";
import { toGroupUnit, toTextDrawUnit } from "./unit.helper.ts";



describe("what is in a group", () => {
  const document = nest("a", { Card: ["b", { Buttons: ["c", "d"] }] }, "e");

  it("should be what is right in it, a group in it as one, in the drawing order", () => {
    expect(listInside(document, ["Card"])).toEqual([toTextDrawUnit("b"), toGroupUnit("Buttons")]);
    expect(listInside(document, ["Buttons"])).toEqual([toTextDrawUnit("c"), toTextDrawUnit("d")]);
    expect(listInside(document, ["gone"])).toEqual([]);
  });

  it("should be what is in no group where none is asked for", () => {
    expect(listInside(document, null)).toEqual([toTextDrawUnit("a"), toGroupUnit("Card"), toTextDrawUnit("e")]);
  });

  it("should know the group something is right in", () => {
    expect(findAround(document, toTextDrawUnit("c"))).toBe("Buttons");
    expect(findAround(document, toGroupUnit("Buttons"))).toBe("Card");
    expect(findAround(document, toGroupUnit("Card"))).toBeNull();
    expect(findAround(document, toTextDrawUnit("a"))).toBeNull();
    expect(findAround(document, toTextDrawUnit("gone"))).toBeNull();
  });
});
