import type { IDocument } from "@satd/model";

import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { toDocument } from "./document.helper.ts";
import { adoptGroups, deriveGroupIds, isSameGroups, pairGroups, toGroups } from "./groups.helper.ts";
import { readSheet } from "./reading.helper.ts";



const SOURCE = `@group panel {
  back { }

  @group {
    row { }
  }
}

@group panel { row { } }

@group note { }
`;

/**
 * @description
 * Make the document a text says
 *
 * @param source - The text
 * @returns The document
 */
function say(source: string): IDocument {
  return toDocument(readSheet(source), "Untitled")[0];
}

describe("the groups of a text", () => {
  it("should be those of the document, but for one that no rule stands in", () => {
    expect(toGroups(readSheet(SOURCE))).toEqual([{ id: "panel", name: "panel", group: null }, { id: "", name: "", group: "panel" }, { id: "panel#2", name: "panel", group: null }]);
    expect(say(SOURCE).textdraws.map(({ group, id }) => [id, group])).toEqual([["back", "panel"], ["row", ""], ["row#2", "panel#2"]]);
  });

  it("should each have the id it writes, or the one its name gives, and none of them where one is written twice", () => {
    const derive = (source: string) => deriveGroupIds(readSheet(source).groups, readSheet(source).rules);

    expect(derive(SOURCE)).toEqual(["panel", "", "panel#2", null]);
    expect(derive("@group a { id: \"b\"; x { } } @group b { y { } }")).toEqual(["b", "b#2"]);

    const twice = readSheet("@group a { x { } } @group b { y { } }");

    expect(deriveGroupIds(twice.groups.map(group => ({ ...group, claim: "c" })), twice.rules)).toBeNull();
  });

  it("should be the same as others with the same names in the same ones, in the same order", () => {
    const { groups } = say(SOURCE);

    expect(isSameGroups(groups, structuredClone(groups))).toBe(true);
    expect(isSameGroups(groups, groups.slice(1))).toBe(false);
    expect(isSameGroups(groups, groups.toReversed())).toBe(false);
    expect(isSameGroups(groups, groups.with(0, { ...groups[0]!, name: "other" }))).toBe(false);
  });
});

describe("which group each group was", () => {
  const pair = (before: string, after: string): Array<readonly [string, string]> => [...pairGroups(say(before), say(after), say(after).textdraws.map(({ id }) => say(before).textdraws.findIndex(textdraw => textdraw.id === id)))];

  it("should be told by its id", () => {
    expect(pair("@group a { x { } }", "@group a { y { } } x { }")).toEqual([["a", "a"]]);
  });

  it("should be the one that held the very same where its name gives it another id", () => {
    expect(pair("@group a { x { } @group b { y { } } }", "@group c { x { } @group b { y { } } }")).toEqual([["b", "b"], ["c", "a"]]);
    expect(pair("@group a { @group b { y { } } }", "@group c { @group d { y { } } }")).toEqual([["c", "a"], ["d", "b"]]);
  });

  it("should be none for a group that is new, whatever it holds of another", () => {
    expect(pair("@group a { x { } y { } }", "@group b { x { } } y { }")).toEqual([]);
    expect(pair("x { }", "@group a { x { } }")).toEqual([]);
  });
});

describe("a document from before there were groups", () => {
  const flat = createDocument({ name: "Bank", textdraws: ["back", "row", "row#2"].map(id => createTextDraw({ id, name: id.replace("#2", ""), shadow: 1 })) });

  it("should get the groups its text is written in, and nothing else", () => {
    const grouped = adoptGroups(flat, readSheet(SOURCE));

    expect(grouped?.groups).toEqual(toGroups(readSheet(SOURCE)));
    expect(grouped?.textdraws).toEqual(flat.textdraws.map((textdraw, index) => ({ ...textdraw, group: ["panel", "", "panel#2"][index] })));
  });

  it("should stay as it is with a text that has none, or that has other TextDraws, and once it has groups of its own", () => {
    expect(adoptGroups(flat, readSheet("back { } row { } row { }"))).toBeNull();
    expect(adoptGroups(flat, readSheet("@group { back { } }"))).toBeNull();
    expect(adoptGroups(flat, readSheet(SOURCE.replace("back", "front")))).toBeNull();
    expect(adoptGroups(say(SOURCE), readSheet(SOURCE))).toBeNull();
  });
});
