import { describe, expect, it } from "vitest";

import { withMembers } from "./set.ts";



describe("a set with members put in or taken out", () => {
  it("should have the members that are added", () => {
    expect([...withMembers(new Set(["a"]), ["b", "c"], true)]).toEqual(["a", "b", "c"]);
  });

  it("should not have the members that are taken out", () => {
    expect([...withMembers(new Set(["a", "b", "c"]), ["a", "c"], false)]).toEqual(["b"]);
  });

  it("should leave the set it is given as it was", () => {
    const set = new Set(["a"]);

    withMembers(set, ["b"], true);
    withMembers(set, ["a"], false);

    expect([...set]).toEqual(["a"]);
  });

  it("should be the same set when nothing changes", () => {
    const set = new Set(["a", "b"]);

    expect(withMembers(set, ["a"], true)).toBe(set);
    expect(withMembers(set, ["c"], false)).toBe(set);
    expect(withMembers(set, [], true)).toBe(set);
  });
});
