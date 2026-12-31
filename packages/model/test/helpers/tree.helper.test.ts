import type { ICopy } from "../../src/types/copy.type.ts";
import type { IDocument } from "../../src/types/document.type.ts";

import { describe, expect, it } from "vitest";

import { MAX_GROUP_DEPTH } from "../../src/consts/group.const.ts";
import { EMemberKind } from "../../src/enums/member-kind.enum.ts";
import { EScope } from "../../src/enums/scope.enum.ts";
import { createDocument } from "../../src/helpers/document.helper.ts";
import { ungroupMembers } from "../../src/helpers/group.helper.ts";
import { createTextDraw } from "../../src/helpers/textdraw.helper.ts";
import { findPickedMembers, getGroupDepth, getMemberDepth, readHolders, settleGroups, toMembers, withMembers } from "../../src/helpers/tree.helper.ts";
import { createBelow, drawDocument, findBroken, toDocument, toLine } from "../fixtures/grouped.fixture.ts";
import { toButton, toButtonDocument } from "../fixtures/piece.fixture.ts";



describe("toMembers", () => {
  it("should tell what stands in what, and in which scopes", () => {
    const [first, group, last] = toMembers(toDocument("a (x b (y +c)) +d"));

    expect(first).toMatchObject({ kind: EMemberKind.TEXTDRAW, scopes: [EScope.GLOBAL] });
    expect(group).toMatchObject({ kind: EMemberKind.GROUP, scopes: [EScope.GLOBAL, EScope.PLAYER], members: [{ kind: EMemberKind.TEXTDRAW }, { kind: EMemberKind.GROUP, scopes: [EScope.PLAYER] }] });
    expect(last).toMatchObject({ scopes: [EScope.PLAYER] });
  });

  it("should give the very document back when it is made of what stands in it", () => {
    for (let seed = 0; seed < 300; seed++) {
      const document = drawDocument(createBelow(seed));

      expect(findBroken(document)).toEqual([]);
      expect(withMembers(document, toMembers(document))).toBe(document);
    }
  });
});

describe("settleGroups", () => {
  /**
   * @description
   * Make a document that nothing was brought to the rules in yet
   *
   * @param textdraws - The TextDraws, each after the group it says it is in
   * @param groups - The groups, each after the group it says it is in
   * @returns The document
   */
  const toRaw = (textdraws: ReadonlyArray<readonly [string | null, string]>, groups: ReadonlyArray<readonly [string | null, string]>): IDocument => ({
    version: 1,
    palettes: [],
    name: "",
    textdraws: textdraws.map(([group, id]) => createTextDraw({ id, name: id, group })),
    groups: groups.map(([group, id]) => ({ id, name: id, group })),
  });

  it("should leave a document that keeps the rules as it is", () => {
    const document = toDocument("a (x b)");
    const plain = toDocument("a b");

    expect(settleGroups(document)).toBe(document);
    expect(settleGroups(plain)).toBe(plain);
  });

  it("should leave out a group that has nothing in it, and one that has only such groups in it", () => {
    expect(settleGroups(toRaw([[null, "a"]], [[null, "x"], ["x", "y"]])).groups).toEqual([]);
    expect(toLine(settleGroups(toRaw([["x", "a"]], [[null, "x"], ["x", "y"], [null, "z"]])))).toBe("(x a)");
  });

  it("should take out of its group what is in a group there is none of", () => {
    expect(settleGroups(toRaw([["x", "a"]], [])).textdraws[0]?.group).toBeNull();
    expect(toLine(settleGroups(toRaw([["y", "a"], ["x", "b"]], [["gone", "x"]])))).toBe("a (x b)");
  });

  it("should take a group out of itself", () => {
    expect(toLine(settleGroups(toRaw([["x", "a"]], [["x", "x"]])))).toBe("(x a)");
    expect(findBroken(settleGroups(toRaw([["x", "a"], ["y", "b"], ["z", "c"]], [["y", "x"], ["z", "y"], ["x", "z"]])))).toEqual([]);
  });

  it("should bring what is apart together where the topmost of it stands", () => {
    expect(toLine(settleGroups(toRaw([["x", "a"], [null, "b"], ["x", "c"], [null, "d"]], [[null, "x"]])))).toBe("b (x a c) d");
  });

  it("should put the groups in the order they stand in, one before those in it", () => {
    expect(settleGroups(toRaw([["z", "a"], ["y", "b"]], [["x", "y"], [null, "z"], [null, "x"]])).groups.map(group => group.id)).toEqual(["z", "x", "y"]);
  });

  it("should have what is in a group that is too deep be in the deepest there can be", () => {
    const count = MAX_GROUP_DEPTH + 3;
    const groups = Array.from({ length: count }, (_, index) => [index === 0 ? null : `g${index - 1}`, `g${index}`] as const);
    const settled = settleGroups(toRaw([[`g${count - 1}`, "a"], [`g${MAX_GROUP_DEPTH}`, "b"], ["g0", "c"]], groups));

    expect(findBroken(settled)).toEqual([]);
    expect(settled.groups).toHaveLength(MAX_GROUP_DEPTH);
    expect(settled.textdraws.map(textdraw => textdraw.group)).toEqual([`g${MAX_GROUP_DEPTH - 1}`, `g${MAX_GROUP_DEPTH - 1}`, "g0"]);
  });

  it("should bring any document to the rules without losing a TextDraw", () => {
    for (let seed = 0; seed < 1000; seed++) {
      const below = createBelow(seed);
      const names = ["g0", "g1", "g2", "g3", "gone", null];
      const pick = () => names[below(names.length)] ?? null;
      const raw = toRaw(Array.from({ length: below(12) }, (_, index) => [pick(), `t${index}`] as const), Array.from({ length: 4 }, (_, index) => [pick(), `g${index}`] as const));
      const settled = settleGroups(raw);

      expect(findBroken(settled), JSON.stringify(raw.groups)).toEqual([]);
      expect(settled.textdraws.map(textdraw => textdraw.id).sort()).toEqual(raw.textdraws.map(textdraw => textdraw.id).sort());
      expect(settleGroups(settled)).toBe(settled);
    }
  });

  it("should settle a document as it is created", () => {
    expect(createDocument({ name: "", textdraws: [createTextDraw({ id: "a", name: "a", group: "x" })] }).textdraws[0]?.group).toBeNull();
  });
});

describe("copies of a prefab", () => {
  const COPY: ICopy = { prefab: "button", name: "Button", version: 1, place: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, without: [], isArranged: false };

  /**
   * @description
   * Make a document in which every group whose name starts with "copy" is a copy, and whatever is in one a part under its own name
   *
   * @param written - What stands in what
   * @returns The document
   */
  function toCopies(written: string): IDocument {
    const document = toDocument(written);

    return settleGroups({
      ...document,
      textdraws: document.textdraws.map(textdraw => ({ ...textdraw, part: textdraw.id, own: ["text"] })),
      groups: document.groups.map(group => ({ ...group, part: group.id, ...group.id.startsWith("copy") && { copy: COPY } })),
    });
  }

  /**
   * @description
   * List what of a document is a part of something
   *
   * @param document - The document
   * @returns The ids of the TextDraws and the groups that are
   */
  const listParts = (document: IDocument): Array<string> => [...document.textdraws, ...document.groups].filter(member => member.part !== undefined).map(({ id }) => id);

  it("should have parts in them, and none outside of every copy", () => {
    const document = toCopies("a (copy b (panel c) d) (plain e)");

    expect(listParts(document)).toEqual(["b", "c", "d", "panel"]);
    expect(document.textdraws.map(({ own }) => own?.length ?? 0)).toEqual([0, 1, 1, 1, 0]);
    expect(settleGroups(document)).toBe(document);
  });

  it("should be the nearest around each group that is in one", () => {
    expect([...readHolders(toCopies("a (copy b (panel c (copy2 d))) (plain e)").groups)]).toEqual([["copy", "copy"], ["panel", "copy"], ["copy2", "copy2"]]);
  });

  it("should leave what is taken out of one a part of nothing, wherever it goes", () => {
    const document = toCopies("a (copy b (panel c) d) (copy2 e)");
    const [first, copy, other] = toMembers(document);
    const [b, panel, d] = copy?.kind === EMemberKind.GROUP ? copy.members : [];

    expect(listParts(withMembers(document, [first!, { ...copy, members: [b, d] } as never, panel!, other!]))).toEqual(["b", "d", "e"]);
    expect(listParts(withMembers(document, [first!, { ...copy, members: [b, d] } as never, { ...other, members: [panel, ...(other as never as { members: [] }).members] } as never]))).toEqual(["b", "d", "e"]);
  });

  it("should have each part once, the one that stands first", () => {
    const document = toCopies("(copy b c)");
    const twice = settleGroups({ ...document, textdraws: [...document.textdraws, { ...document.textdraws[0]!, id: "b2" }] });

    expect(listParts(twice)).toEqual(["b", "c"]);
  });

  it("should tell the parts of one that stands in another apart from those of the other", () => {
    const document = settleGroups({
      version: 1,
      palettes: [],
      name: "",
      textdraws: [createTextDraw({ id: "a", name: "a", group: "copy", part: "label" }), createTextDraw({ id: "b", name: "b", group: "copy2", part: "label" })],
      groups: [{ id: "copy", name: "", group: null, copy: COPY }, { id: "copy2", name: "", group: "copy", copy: COPY }],
    });

    expect(listParts(document)).toEqual(["a", "b"]);
    expect(listParts(ungroupMembers(document, ["copy2"]))).toEqual(["a"]);
  });

  it("should be plain groups once none of their parts is left", () => {
    const document = toCopies("(copy b)");
    const [copy] = toMembers(document);
    const loose = createTextDraw({ id: "x", name: "x" });

    expect(withMembers(document, [{ ...copy, members: toMembers({ groups: [], textdraws: [loose] }) } as never]).groups).toEqual([{ id: "copy", name: "copy", group: null }]);
  });

  it("should be settled once, however they and their parts stand in one another", () => {
    for (let seed = 0; seed < 500; seed++) {
      const below = createBelow(seed);
      const document = drawDocument(below);
      const part = () => below(3) === 0 ? {} : { part: `p${below(4)}` };
      const settled = settleGroups({
        ...document,
        textdraws: document.textdraws.map(textdraw => ({ ...textdraw, ...part() })),
        groups: document.groups.map(group => ({ ...group, ...part(), ...below(2) === 0 && { copy: COPY } })),
      });

      expect(settleGroups(settled), `${seed}`).toBe(settled);
      expect(settled.groups.filter(({ copy }) => copy !== undefined).every(({ id }) => settled.textdraws.some(textdraw => textdraw.part !== undefined && readHolders(settled.groups).get(textdraw.group ?? "") === id))).toBe(true);
    }
  });

  it("should keep their parts where they come from another document", () => {
    const added = toMembers(toCopies("(copy b c)"));

    expect(listParts(withMembers(toDocument("a"), added))).toEqual(["b", "c"]);
  });
});

describe("what is picked, and how deep it goes", () => {
  it("should take a group that is picked as one, and a TextDraw that is in none that is", () => {
    const members = toMembers(toDocument("a (x b (y c)) d"));

    expect(findPickedMembers(members, { groups: ["x", "y"], textdraws: ["b", "d"] }).map(member => member.kind)).toEqual([EMemberKind.GROUP, EMemberKind.TEXTDRAW]);
    expect(findPickedMembers(members, { groups: ["y"], textdraws: ["b"] }).map(member => member.kind)).toEqual([EMemberKind.TEXTDRAW, EMemberKind.GROUP]);
  });

  it("should tell how deep groups go, and how deep one stands", () => {
    const document = toDocument("a (x b (y c)) d");

    expect(getMemberDepth(toMembers(document))).toBe(2);
    expect(getGroupDepth(document, null)).toBe(0);
    expect(getGroupDepth(document, "y")).toBe(2);
    expect(getGroupDepth(document, "z")).toBeNull();
  });
});

describe("the parts of what is ready-made", () => {
  it("should be of the nearest group around them that is a copy of a prefab or ready-made", () => {
    const copy: ICopy = { prefab: "p", name: "P", version: 1, place: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, without: [], isArranged: false };
    const groups = [
      { id: "card", name: "", group: null, copy },
      { id: "in", name: "", group: "card" },
      { id: "buy", name: "", group: "in", piece: toButton() },
      { id: "row", name: "", group: "buy" },
      { id: "alone", name: "", group: null },
    ];

    expect([...readHolders(groups)]).toEqual([["card", "card"], ["in", "card"], ["buy", "buy"], ["row", "buy"]]);
  });

  it("should be parts of nothing once they are out of it, and leave a plain group behind the last of them", () => {
    const document = toButtonDocument();
    const [first, ...others] = document.textdraws;
    const without = settleGroups({ ...document, textdraws: [{ ...first!, group: null }, ...others] });
    const none = settleGroups({ ...document, textdraws: [...[first!, others[0]!].map(textdraw => ({ ...textdraw, group: null })), others[1]!] });

    expect(without.textdraws[0]).not.toHaveProperty("part");
    expect(without.groups[0]).toHaveProperty("piece");
    expect(none.groups).toEqual([{ id: "buy", name: "Buy", group: null }]);
    expect(ungroupMembers(document, ["buy"]).textdraws.every(textdraw => !("part" in textdraw) && !("own" in textdraw))).toBe(true);
  });

  it("should each be there once", () => {
    const document = toButtonDocument();
    const [first] = document.textdraws;

    expect(settleGroups({ ...document, textdraws: [...document.textdraws, { ...first!, id: "again" }] }).textdraws.map(({ part }) => part)).toEqual(["button_fill", "button_label", undefined, undefined]);
  });
});
