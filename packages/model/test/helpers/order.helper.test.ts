import type { IDocument } from "../../src/types/document.type.ts";
import type { IMemberKey } from "../../src/types/member.type.ts";
import type { IPicked } from "../../src/types/picked.type.ts";

import { describe, expect, it } from "vitest";

import { MAX_GROUP_DEPTH } from "../../src/consts/group.const.ts";
import { EMemberKind } from "../../src/enums/member-kind.enum.ts";
import { EScope } from "../../src/enums/scope.enum.ts";
import { listGroupTextDraws } from "../../src/helpers/group.helper.ts";
import { lowerMembers, lowerToBottom, moveMembers, raiseMembers, raiseToTop } from "../../src/helpers/order.helper.ts";
import { createBelow, drawDocument, drawPicked, findBroken, toDocument, toLine } from "../fixtures/grouped.fixture.ts";



/**
 * @description
 * Name what is picked in a document: its groups by their names, and everything else as TextDraws
 *
 * @param document - The document
 * @param names - The names, with a blank between them
 * @returns What is picked
 */
function pick(document: IDocument, names: string): IPicked {
  const isGroup = (name: string) => document.groups.some(group => group.id === name);

  return { groups: names.split(" ").filter(isGroup), textdraws: names.split(" ").filter(name => !isGroup(name)) };
}

/**
 * @description
 * Do something to what is picked in a document, and write what comes of it
 *
 * @param change - What is done
 * @param written - The document
 * @param names - What is picked
 * @returns The document after that
 */
function run(change: (document: IDocument, picked: IPicked) => IDocument, written: string, names: string): string {
  const document = toDocument(written);

  return toLine(change(document, pick(document, names)));
}

describe("raising and lowering", () => {
  it("should put a group over and under everything as one", () => {
    expect(run(raiseToTop, "(x a b) c d", "x")).toBe("c d (x a b)");
    expect(run(lowerToBottom, "c d (x a b)", "x")).toBe("(x a b) c d");
    expect(run(raiseToTop, "a (x b) c (y d) e", "a y")).toBe("(x b) c e a (y d)");
  });

  it("should step a group past what is next to it, another group as one", () => {
    expect(run(raiseMembers, "(x a b) (y c d) e", "x")).toBe("(y c d) (x a b) e");
    expect(run(lowerMembers, "(x a b) (y c d) e", "e")).toBe("(x a b) e (y c d)");
  });

  it("should keep what is in a group in it", () => {
    expect(run(raiseToTop, "(x a b c) d", "a")).toBe("(x b c a) d");
    expect(run(lowerToBottom, "d (x a b c)", "c")).toBe("d (x c a b)");
    expect(run(raiseMembers, "(x a b) c", "b")).toBe("(x a b) c");
    expect(run(lowerMembers, "a (x b c)", "b")).toBe("a (x b c)");
  });

  it("should step several together, and those at the end not at all", () => {
    expect(run(raiseMembers, "a b c", "a b")).toBe("c a b");
    expect(run(raiseMembers, "a b c", "b c")).toBe("a b c");
    expect(run(lowerMembers, "a b c", "b c")).toBe("b c a");
  });

  it("should go past what is drawn with it, and leave what is drawn in the other scope alone", () => {
    expect(run(raiseMembers, "a +p b", "a")).toBe("b +p a");
    expect(run(raiseMembers, "a +p", "a")).toBe("a +p");
    // The group is over both, so it is not for it to go under p.
    expect(run(raiseMembers, "a +p (x b +q)", "a")).toBe("+p (x b +q) a");
    expect(run(raiseToTop, "a (x b +q) +p c", "x")).toBe("a +p c (x b +q)");
    // A group that has to go over p takes what stood over it along, though that alone would go no further than c.
    expect(run(raiseToTop, "(x a +q) b c +p", "x b")).toBe("c +p (x a +q) b");
    expect(run(raiseToTop, "(x b +q) c +p a", "x c")).toBe("+p a (x b +q) c");
  });

  it("should give the very document back when there is nothing to change", () => {
    const document = toDocument("a (x b)");

    for (const change of [raiseMembers, raiseToTop]) {
      expect(change(document, { groups: ["x"], textdraws: [] })).toBe(document);
      expect(change(document, { groups: [], textdraws: [] })).toBe(document);
    }
  });

  it("should keep the rules of groups and leave the others in their order in every scope, whatever the document", () => {
    for (let seed = 0; seed < 800; seed++) {
      const below = createBelow(seed);
      const document = drawDocument(below);
      const picked = drawPicked(below, document);
      const moved = new Set([...picked.textdraws, ...listGroupTextDraws(document, picked.groups)]);

      for (const change of [raiseMembers, raiseToTop, lowerMembers, lowerToBottom]) {
        const next = change(document, picked);

        expect(findBroken(next), `${seed}`).toEqual([]);

        for (const scope of [EScope.GLOBAL, EScope.PLAYER]) {
          const list = (of: IDocument) => of.textdraws.filter(textdraw => textdraw.scope === scope && !moved.has(textdraw.id)).map(textdraw => textdraw.id);

          expect(list(next), `${seed} ${change.name} ${toLine(document)} to ${toLine(next)}`).toEqual(list(document));
        }
      }
    }
  });
});

describe("moveMembers", () => {
  const textdraw = (id: string): IMemberKey => ({ kind: EMemberKind.TEXTDRAW, id });
  const group = (id: string): IMemberKey => ({ kind: EMemberKind.GROUP, id });

  /**
   * @description
   * Put something somewhere in a document, and write what comes of it
   *
   * @param written - The document
   * @param names - What is put there
   * @param into - The group it is put in, or null for none
   * @param above - What it is put above, or null for the bottom
   * @param scope - The scope of the place, which is the global one unless given
   * @returns The document after that
   */
  const move = (written: string, names: string, into: string | null, above: IMemberKey | null, scope: typeof EScope[keyof typeof EScope] = EScope.GLOBAL): string => {
    return run((document, picked) => moveMembers(document, picked, { scope, group: into, above }), written, names);
  };

  it("should put something into a group, out of it and elsewhere in it", () => {
    expect(move("a (x b c) d", "a", "x", textdraw("b"))).toBe("(x b a c) d");
    expect(move("a (x b c) d", "d", "x", null)).toBe("a (x d b c)");
    expect(move("a (x b c) d", "b", null, textdraw("d"))).toBe("a (x c) d b");
    expect(move("a (x b c) d", "b", "x", textdraw("c"))).toBe("a (x c b) d");
    expect(move("a (x b c) d", "a", null, group("x"))).toBe("(x b c) a d");
  });

  it("should put it under all of the scope when what it is to go over is not of that scope", () => {
    expect(move("a b +c", "b", null, textdraw("c"))).toBe("b a +c");
  });

  it("should leave out a group whose last TextDraw is put elsewhere", () => {
    expect(move("a (x b)", "b", null, null)).toBe("b a");
  });

  it("should put a group into another, and never into itself", () => {
    expect(move("(x a) (y b)", "x", "y", textdraw("b"))).toBe("(y b (x a))");
    expect(move("(x a (y b))", "x", "y", null)).toBe("(x a (y b))");
    expect(move("(x a)", "x", "x", null)).toBe("(x a)");
  });

  it("should not put a group deeper than groups go", () => {
    const deep = `${Array.from({ length: MAX_GROUP_DEPTH }, (_, index) => `(g${index}`).join(" ")} a ${")".repeat(MAX_GROUP_DEPTH)} (x b) c`;

    expect(move(deep, "x", `g${MAX_GROUP_DEPTH - 1}`, null)).toBe(toLine(toDocument(deep)));
    expect(move(deep, "c", `g${MAX_GROUP_DEPTH - 1}`, null)).toContain("c a");
  });

  it("should give what is put into the other scope that scope, but for a group that stands there already", () => {
    expect(move("a b +c", "a", null, textdraw("c"), EScope.PLAYER)).toBe("b +c +a");
    expect(move("(x a b) +c", "x", null, null, EScope.PLAYER)).toBe("(x +a +b) +c");
    expect(move("(x a +b) +c", "x", null, textdraw("c"), EScope.PLAYER)).toBe("+c (x a +b)");
  });

  it("should change nothing when the place is that of what is put there, or is in no group there is", () => {
    const document = toDocument("a (x b) c");

    expect(moveMembers(document, { groups: ["x"], textdraws: [] }, { scope: EScope.GLOBAL, group: null, above: textdraw("a") })).toBe(document);
    expect(moveMembers(document, { groups: ["x"], textdraws: [] }, { scope: EScope.GLOBAL, group: "gone", above: null })).toBe(document);
    expect(moveMembers(document, { groups: [], textdraws: ["gone"] }, { scope: EScope.GLOBAL, group: null, above: null })).toBe(document);
  });
});
