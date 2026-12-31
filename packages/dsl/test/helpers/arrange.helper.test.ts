import type { TNullable } from "@eoussama/core";
import type { IDocument, TMember } from "@satd/model";

import type { ISheetArranged, TSheetPlanned } from "../../src/types/arrange.type.ts";
import type { IRandom } from "../fixtures/random.fixture.ts";

import { createTextDraw, EMemberKind, EScope, groupMembers, moveMembers, settleGroups, toMembers, ungroupMembers } from "@satd/model";
import { describe, expect, it } from "vitest";

import { arrangeSheet } from "../../src/helpers/arrange.helper.ts";
import { applySheetChanges } from "../../src/helpers/change.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";
import { tokenizeSheet } from "../../src/helpers/token.helper.ts";
import { createRandom, randomPicked, randomSheet } from "../fixtures/random.fixture.ts";



/**
 * @description
 * Arrange a sheet for a document, all at once
 *
 * @param source - The text of the sheet
 * @param document - The document, whose TextDraws and groups go by the ids the sheet gives them
 * @param touched - The ids of the TextDraws that were moved
 * @returns The new text and what was replaced, or null when it cannot be done in place
 */
function arrange(source: string, document: IDocument, touched: ReadonlyArray<string> = []): TNullable<ISheetArranged> {
  const { outline } = parseSheet(source);

  /**
   * @description
   * Plan what stands somewhere as what is written for it
   *
   * @param members - What stands there
   * @returns The plan
   */
  const plan = (members: ReadonlyArray<TMember>): Array<TSheetPlanned> => members.map((member) => {
    const known = <T>(blocks: ReadonlyArray<T & { readonly id: TNullable<string> }>, id: string): TNullable<number> => blocks.some(block => block.id === id) ? blocks.findIndex(block => block.id === id) : null;

    return member.kind === EMemberKind.TEXTDRAW
      ? { kind: member.kind, from: known(outline.rules, member.textdraw.id), name: member.textdraw.name }
      : { kind: member.kind, from: known(outline.groups, member.group.id), id: member.group.id, name: member.group.name, members: plan(member.members) };
  });

  const steps = arrangeSheet(source, plan(toMembers(document)), { touched: new Set(touched.map(id => outline.rules.findIndex(rule => rule.id === id))) });
  let step = steps.next();

  while (step.done !== true) {
    step = steps.next();
  }

  return step.value;
}

/**
 * @description
 * Write what stands in what, by the names of the TextDraws and of the groups
 *
 * @param document - The document
 * @returns The names, with parentheses around what is in a group
 */
function toLine(document: IDocument): string {
  const write = (members: ReadonlyArray<TMember>): string => members.map(member => member.kind === EMemberKind.TEXTDRAW ? member.textdraw.name : `(${member.group.name}: ${write(member.members)})`).join(" ");

  return write(toMembers(document));
}

/**
 * @description
 * Change what stands in what in a document, a few times over
 *
 * @param random - The source of numbers
 * @param document - The document
 * @returns The document after that
 */
function rearrange(random: IRandom, document: IDocument): IDocument {
  let next = document;

  for (let count = 1 + random.below(4); count > 0; count--) {
    const picked = randomPicked(random, next);
    const id = `new${count}`;
    const { groups, textdraws } = next;

    next = random.pick([
      () => groupMembers(next, picked, { id, name: random.pick([id, "panel", ""]) }),
      () => ungroupMembers(next, picked.groups),
      () => settleGroups({ ...next, textdraws: textdraws.filter(textdraw => !picked.textdraws.includes(textdraw.id)) }),
      () => settleGroups({ ...next, textdraws: [...textdraws, createTextDraw({ id, name: "added" })] }),
      () => moveMembers(next, picked, { scope: textdraws[0]?.scope ?? EScope.GLOBAL, group: random.chance(0.5) ? null : groups[random.below(groups.length)]?.id ?? null, above: null }),
      () => moveMembers(next, { groups: picked.groups.slice(0, 1), textdraws: picked.textdraws.slice(0, 1) }, { scope: textdraws[0]?.scope ?? EScope.GLOBAL, group: null, above: { kind: EMemberKind.TEXTDRAW, id: random.pick(["", ...textdraws.map(textdraw => textdraw.id)]) } }),
    ])();
  }

  return next;
}

describe("arrangeSheet", () => {
  it("should leave a text alone that has everything where it is to stand", () => {
    const source = "// a\na { }\n@group g {\n  b { }\n}\n";

    expect(arrange(source, parseSheet(source).document)).toEqual({ source, changes: [], identified: [] });
  });

  it("should put a group into one that stands in it, the other way around", () => {
    const source = "@group a {\n  x { }\n\n  @group b {\n    y { }\n  }\n}\n";
    const { document } = parseSheet(source);
    const turned = moveMembers(moveMembers(document, { groups: ["b"], textdraws: [] }, { scope: 0, group: null, above: null }), { groups: ["a"], textdraws: [] }, { scope: 0, group: "b", above: null });

    expect(toLine(turned)).toBe("(b: (a: x) y)");
    expect(arrange(source, turned)?.source).toBe("@group b {\n  @group a {\n    x { }\n  }\n\n  y { }\n}\n");
  });

  it("should move what the user moved, and leave the rest where it stands", () => {
    const source = "a { }\n\nb { }\n\nc { }\n";
    const { document } = parseSheet(source);
    const moved = { ...document, textdraws: document.textdraws.toReversed() };

    expect(arrange(source, moved, ["b", "c"])?.changes.every(change => change.start > 5 || change.end === change.start)).toBe(true);
    expect(arrange(source, moved, ["b", "c"])?.source).toBe("c { }\n\nb { }\n\na { }\n");
  });

  it("should put new rules into a new group, with nothing between their braces", () => {
    const source = "a { }\n";
    const { document } = parseSheet(source);
    const added = settleGroups({ ...document, groups: [{ id: "g", name: "g", group: null }], textdraws: [...document.textdraws, ...["b", "c"].map(id => createTextDraw({ id, name: id, group: "g" }))] });

    expect(arrange(source, added)?.source).toBe("a { }\n\n@group g {\n  b {\n  }\n\n  c {\n  }\n}\n");
    expect(arrange("", added)?.source).toBe("a {\n}\n\n@group g {\n  b {\n  }\n\n  c {\n  }\n}\n");
  });

  it("should break a line that several new groups share once between two of them, with no blank left at its end", () => {
    const source = "a { } b { } c { }\n";
    const { document } = parseSheet(source);
    const [a, b, c] = document.textdraws.map(({ id }) => id);
    const outer = groupMembers(groupMembers(document, { groups: [], textdraws: [b!] }, { id: "in", name: "in" }), { groups: ["in"], textdraws: [] }, { id: "out", name: "out" });
    const target = groupMembers(groupMembers(outer, { groups: [], textdraws: [a!] }, { id: "one", name: "one" }), { groups: [], textdraws: [c!] }, { id: "last", name: "last" });

    expect(arrange(source, target)?.source).toBe("@group one {\n  a { }\n}\n@group out {\n  @group in {\n    b { }\n  }\n}\n@group last {\n  c { }\n}\n");
  });

  it("should have what stands in no block and cannot be read go above a new group, whose end a brace too many would be", () => {
    const source = "a { }\n}\n\n// about b\nb {\n  shadow: 1;\n}\n  outline: 1;\n} } // the end of b\n\n$gap: 12;\nc { } }\n";
    const { document } = parseSheet(source);
    const all = groupMembers(document, { groups: [], textdraws: ["a", "b", "c"] }, { id: "g", name: "g" });
    const some = groupMembers(document, { groups: [], textdraws: ["b"] }, { id: "g", name: "g" });

    expect(arrange(source, all)?.source).toBe("}\n  outline: 1;\n} } // the end of b\n$gap: 12;\n\n@group g {\n  a { }\n\n  // about b\n  b {\n    shadow: 1;\n  }\n\n  c { }\n}\n}\n");
    // What stands around the group is left where it is.
    expect(arrange(source, some)?.source).toBe("a { }\n}\n\n@group g {\n  // about b\n  b {\n    shadow: 1;\n  }\n}\n  outline: 1;\n} } // the end of b\n\n$gap: 12;\nc { } }\n");
  });

  it("should give nothing for a text whose braces do not tell what stands where", () => {
    const source = "@group g {\n  a {\n  b { }\n}\nc { }\n";
    const { document } = parseSheet(source);
    const arranged = arrange(source, groupMembers(document, { groups: [], textdraws: document.textdraws.map(textdraw => textdraw.id) }, { id: "new", name: "new" }));

    expect(arranged === null || parseSheet(arranged.source).document.textdraws.length === 3).toBe(true);
  });

  it("should bring any text to any arrangement of what it says at once, with every rule and every comment that stays", () => {
    const random = createRandom(909);
    let count = 0;

    for (let round = 0; round < 800; round++) {
      const source = randomSheet(random, false, random.chance(0.4));
      const { document } = parseSheet(source);
      const target = rearrange(random, document);
      const arranged = arrange(source, target);
      const context = `round ${round}: ${toLine(document)} to ${toLine(target)} in\n${source}\ngives\n${arranged?.source}`;

      expect(arranged, context).not.toBeNull();
      expect(toLine(parseSheet(arranged?.source ?? "").document), context).toBe(toLine(target));
      expect(parseSheet(arranged?.source ?? "").document.groups.map(group => group.id), context).toEqual(target.groups.map(group => group.id));
      expect(parseSheet(arranged?.source ?? "").document.palettes, context).toEqual(document.palettes);
      expect(applySheetChanges(source, arranged?.changes ?? []), context).toBe(arranged?.source);

      // Where nothing is gone, no comment is either.
      if (document.textdraws.every(({ id }) => target.textdraws.some(textdraw => textdraw.id === id))) {
        const list = (text: string) => tokenizeSheet(text).tokens.filter(token => token.kind === "comment").map(token => text.slice(token.start, token.end).trimEnd()).sort();

        count++;
        expect(list(arranged?.source ?? ""), context).toEqual(list(source));
      }
    }

    expect(count).toBeGreaterThan(300);
  });
});
