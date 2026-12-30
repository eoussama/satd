import { createCopyContent } from "@satd/prefab";
import { describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { isPrefabText, listWithHeld, parsePrefabs, serializePrefabs } from "./file.helper.ts";



const BUTTON = makePrefab();
const { groups, textdraws } = createCopyContent(BUTTON);
const CARD = { ...makePrefab("p2", "Card"), document: { ...insertTextDraws(nest("x"), textdraws, groups)[0], name: "Card" } };

describe("prefabs as a file and as text", () => {
  it("should hold a prefab and those that it holds, just as they are", () => {
    knowPrefabs(BUTTON, CARD);

    const text = serializePrefabs(listWithHeld("p2"));

    expect(isPrefabText(text)).toBe(true);
    expect(parsePrefabs(text)).toEqual([null, [CARD, BUTTON]]);
    expect(listWithHeld("p1")).toEqual([BUTTON]);
  });

  it("should be read after a chat changed its quotes and spaces", () => {
    expect(parsePrefabs(serializePrefabs([BUTTON]).replaceAll(/"(\w+)"/g, "\u201C$1\u201D").replaceAll("  ", "\u00A0 "))[1]).toEqual([BUTTON]);
  });

  it("should be told from a project and from anything else", () => {
    expect(isPrefabText("{\"version\":1,\"document\":{}}")).toBe(false);
    expect(isPrefabText("TextDraw")).toBe(false);
  });

  it("should say what keeps a text from being read", () => {
    const [entry] = (JSON.parse(serializePrefabs([BUTTON])) as { prefabs: ReadonlyArray<object> }).prefabs;
    const read = (value: unknown): string | undefined => parsePrefabs(JSON.stringify(value))[0]?.message;

    expect(read({ version: 1 })).toBe("There are no SATD prefabs in it.");
    expect(read({ version: 1, prefabs: [] })).toBe("There is no prefab in it.");
    expect(read({ version: 2, prefabs: [entry] })).toContain("newer version");
    expect(read({ version: 1, prefabs: [{ ...entry, id: "../x" }] })).toContain("neither which it is");
    expect(read({ version: 1, prefabs: [{ ...entry, editor: {} }] })).toContain("neither which it is");
    expect(read({ version: 1, prefabs: ["x"] })).toBeDefined();
  });

  it("should have no prefab hold itself, whatever the file says", () => {
    const odd = { ...BUTTON, document: insertTextDraws(BUTTON.document, textdraws, groups)[0] };

    expect(parsePrefabs(serializePrefabs([odd]))[1]?.[0]?.document.groups.some(({ copy }) => copy !== undefined)).toBe(false);
  });
});
