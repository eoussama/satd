import type { IPicked } from "../../src/types/picked.type.ts";

import { describe, expect, it } from "vitest";

import { MAX_GROUP_DEPTH } from "../../src/consts/group.const.ts";
import { EScope } from "../../src/enums/scope.enum.ts";
import { canGroup, groupMembers, listGroupsAround, listGroupTextDraws, renameGroup, ungroupMembers } from "../../src/helpers/group.helper.ts";
import { listMemberTextDraws, toMembers } from "../../src/helpers/tree.helper.ts";
import { createBelow, drawDocument, drawPicked, findBroken, toDocument, toLine } from "../fixtures/grouped.fixture.ts";



/**
 * @description
 * Hold some of a document together under the name "new" and write what comes of it
 *
 * @param written - The document
 * @param textdraws - The TextDraws, with a blank between them
 * @param groups - The groups, with a blank between them
 * @returns The document after that
 */
function group(written: string, textdraws: string, groups: string = ""): string {
  return toLine(groupMembers(toDocument(written), { textdraws: textdraws.split(" "), groups: groups.split(" ") }, { id: "new", name: "New" }));
}

describe("groupMembers", () => {
  it("should hold what stands together where it stands", () => {
    expect(group("a b c d", "b c")).toBe("a (new b c) d");
  });

  it("should hold one TextDraw as well", () => {
    expect(group("a b", "a")).toBe("(new a) b");
  });

  it("should bring what is apart together right where the topmost stood, and leave the others in their order", () => {
    expect(group("a b c d e", "a c")).toBe("b (new a c) d e");
    expect(group("a b c d e", "a e")).toBe("b c d (new a e)");
  });

  it("should give the group its name and tell what is in it to be in it", () => {
    const document = groupMembers(toDocument("a b"), { groups: [], textdraws: ["a", "b"] }, { id: "new", name: "New" });

    expect(document.groups).toEqual([{ id: "new", name: "New", group: null }]);
    expect(document.textdraws.map(textdraw => textdraw.group)).toEqual(["new", "new"]);
  });

  it("should hold groups in a group", () => {
    expect(group("(x a b) c (y d) e", "c", "x y")).toBe("(new (x a b) c (y d)) e");
  });

  it("should take a group whole, whether what is in it is picked too or not", () => {
    expect(group("(x a b) c", "b c", "x")).toBe("(new (x a b) c)");
  });

  it("should make the group in the group the topmost is in, and leave out one that has nothing left in it", () => {
    expect(group("(x a b c) d", "a b")).toBe("(x (new a b) c) d");
    expect(group("(x a) (y b c)", "a b")).toBe("(y (new a b) c)");
    expect(group("(x a b) c", "a c")).toBe("(x b) (new a c)");
  });

  it("should stand in each scope where the topmost of that scope stood", () => {
    expect(group("a b +c +d", "a c")).toBe("(new a +c) b +d");
    expect(group("+c a b +d e", "a d")).toBe("+c (new a +d) b e");
    expect(group("a b +c", "a c")).toBe("(new a +c) b");
  });

  it("should stand where the topmost of all stood when another group holds the two scopes the other way around", () => {
    // Over y in the one scope and under it in the other cannot be, as y is one thing in one place.
    expect(group("a (y b +c) +d", "a d")).toBe("(y b +c) (new a +d)");
  });

  it("should change nothing when nothing is picked, or what is picked is not there", () => {
    const document = toDocument("a b");

    expect(groupMembers(document, { groups: [], textdraws: [] }, { id: "new", name: "" })).toBe(document);
    expect(groupMembers(document, { groups: ["x"], textdraws: ["y"] }, { id: "new", name: "" })).toBe(document);
    expect(canGroup(document, { groups: [], textdraws: [] })).toBe(false);
  });

  it("should not hold groups together deeper than they go", () => {
    const deepest = toDocument(`${Array.from({ length: MAX_GROUP_DEPTH }, (_, index) => `(g${index}`).join(" ")} a ${")".repeat(MAX_GROUP_DEPTH)} b`);

    expect(deepest.groups).toHaveLength(MAX_GROUP_DEPTH);
    expect(canGroup(deepest, { groups: ["g0"], textdraws: ["b"] })).toBe(false);
    expect(groupMembers(deepest, { groups: ["g0"], textdraws: ["b"] }, { id: "new", name: "" })).toBe(deepest);
    expect(canGroup(deepest, { groups: [], textdraws: ["a"] })).toBe(false);
    expect(canGroup(deepest, { groups: ["g1"], textdraws: ["b"] })).toBe(true);
  });

  it("should keep the rules of groups, hold what was picked, and leave every other pair of a scope in its order, whatever the document", () => {
    for (let seed = 0; seed < 1500; seed++) {
      const below = createBelow(seed);
      const document = drawDocument(below);
      const picked: IPicked = drawPicked(below, document);
      const next = groupMembers(document, picked, { id: "new", name: "" });
      const held = new Set([...picked.textdraws, ...listGroupTextDraws(document, picked.groups)]);

      expect(findBroken(next), `${seed}: ${toLine(document)} to ${toLine(next)}`).toEqual([]);
      expect(new Set(listGroupTextDraws(next, ["new"]))).toEqual(next === document ? new Set() : held);

      for (const scope of [EScope.GLOBAL, EScope.PLAYER]) {
        const list = (of: typeof document, isHeld: boolean) => of.textdraws.filter(textdraw => textdraw.scope === scope && held.has(textdraw.id) === isHeld).map(textdraw => textdraw.id);

        expect(list(next, false), `${seed}`).toEqual(list(document, false));
        expect(list(next, true), `${seed}`).toEqual(list(document, true));
      }
    }
  });
});

describe("ungroupMembers", () => {
  it("should leave what is in a group where it is, in the group around it", () => {
    expect(toLine(ungroupMembers(toDocument("a (x b (y c) d) e"), ["x"]))).toBe("a b (y c) d e");
    expect(toLine(ungroupMembers(toDocument("a (x b (y c) d) e"), ["y"]))).toBe("a (x b c d) e");
    expect(toLine(ungroupMembers(toDocument("a (x b (y c) d) e"), ["x", "y"]))).toBe("a b c d e");
  });

  it("should change nothing for a group that is not there", () => {
    const document = toDocument("(x a)");

    expect(ungroupMembers(document, ["y"])).toBe(document);
    expect(ungroupMembers(document, [])).toBe(document);
  });

  it("should never move a TextDraw in the order, whatever the document", () => {
    for (let seed = 0; seed < 500; seed++) {
      const below = createBelow(seed);
      const document = drawDocument(below);
      const next = ungroupMembers(document, drawPicked(below, document).groups);

      expect(findBroken(next)).toEqual([]);
      expect(next.textdraws.map(textdraw => textdraw.id)).toEqual(document.textdraws.map(textdraw => textdraw.id));
    }
  });

  it("should give the document there was before what it takes apart was held together, when that stood together", () => {
    const document = toDocument("a (x b c) +d e");
    const grouped = groupMembers(document, { groups: ["x"], textdraws: ["d"] }, { id: "new", name: "" });

    expect(toLine(grouped)).toBe("a (new (x b c) +d) e");
    expect(ungroupMembers(grouped, ["new"])).toEqual(document);
  });
});

describe("renameGroup", () => {
  it("should name a group, and have what is in it go by its new id", () => {
    const document = renameGroup(toDocument("(x a (y b)) c"), "x", { id: "z", name: "Z" });

    expect(document.groups).toEqual([{ id: "z", name: "Z", group: null }, { id: "y", name: "y", group: "z" }]);
    expect(toLine(document)).toBe("(z a (y b)) c");
  });

  it("should leave the TextDraws alone when the id stays", () => {
    const document = toDocument("(x a)");
    const renamed = renameGroup(document, "x", { id: "x", name: "Panel" });

    expect(renamed.textdraws).toBe(document.textdraws);
    expect(renamed.groups[0]?.name).toBe("Panel");
  });

  it("should change nothing for a group that is not there or a name it has", () => {
    const document = toDocument("(x a)");

    expect(renameGroup(document, "y", { id: "z", name: "Z" })).toBe(document);
    expect(renameGroup(document, "x", { id: "x", name: "x" })).toBe(document);
  });
});

describe("what is around and what is in a group", () => {
  it("should list the groups around something, the outermost first", () => {
    const document = toDocument("(x a (y b)) c");

    expect(listGroupsAround(document, "y")).toEqual(["x", "y"]);
    expect(listGroupsAround(document, "x")).toEqual(["x"]);
    expect(listGroupsAround(document, null)).toEqual([]);
    expect(listGroupsAround(document, "z")).toEqual([]);
  });

  it("should list the TextDraws in a group at any depth", () => {
    const document = toDocument("(x a (y b (z +c))) d");

    expect(listGroupTextDraws(document, ["x"])).toEqual(["a", "b", "c"]);
    expect(listGroupTextDraws(document, ["y"])).toEqual(["b", "c"]);
    expect(listGroupTextDraws(document, ["y", "z"])).toEqual(["b", "c"]);
    expect(listGroupTextDraws(document, [])).toEqual([]);
    expect(listMemberTextDraws(toMembers(document)).map(textdraw => textdraw.id)).toEqual(["a", "b", "c", "d"]);
  });
});
