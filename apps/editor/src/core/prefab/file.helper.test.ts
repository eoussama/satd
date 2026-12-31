import { createCopyContent } from "@satd/prefab";
import { describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { LATEST_VERSION } from "../consts/prefab.const.ts";
import { SCREEN_MAX, SCREEN_MIN } from "../consts/screen.const.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { EBackground } from "../enums/background.enum.ts";
import { formatTime } from "../project/time.helper.ts";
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

  it("should say how the original is looked at, as the file of a project does, and be read where it says none of it or none that is one", () => {
    const seen = { ...BUTTON, screen: { width: 1280, height: 960 }, background: { kind: EBackground.COLOR, color: 0x336699FF }, hoverColor: 0x00FF00FF, hidden: ["label"], locked: ["back", "icon"] };
    const [entry] = (JSON.parse(serializePrefabs([seen])) as { prefabs: ReadonlyArray<{ readonly editor: object }> }).prefabs;
    const { background: _background, hidden: _hidden, hoverColor: _hoverColor, locked: _locked, screen: _screen, ...editor } = entry!.editor as Record<string, unknown>;
    const read = (said: object): unknown => parsePrefabs(JSON.stringify({ version: 1, prefabs: [{ ...entry, editor: { ...editor, ...said } }] }))[1];

    expect(parsePrefabs(serializePrefabs([seen]))[1]).toEqual([seen]);
    expect(read({})).toEqual([BUTTON]);
    expect(read({ screen: { width: "wide", height: 4 }, background: { kind: "sky", color: -1 }, hoverColor: "red", hidden: "label", locked: [1, "gone"] })).toEqual([BUTTON]);
    expect(read({ screen: { width: 1e300, height: -4 } })).toMatchObject([{ screen: { width: SCREEN_MAX.width, height: SCREEN_MIN.height } }]);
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

    expect(read({ version: 1 })).toBe("There are no SATD prefabs in it, or a part of them is missing.");
    expect(read({ version: 1, prefabs: [] })).toBe("There is no prefab in it.");
    expect(read({ version: 2, prefabs: [entry] })).toContain("newer version");
    expect(read({ version: 1, prefabs: [{ ...entry, id: "../x" }] })).toContain("neither which it is");
    expect(read({ version: 1, prefabs: [{ ...entry, editor: {} }] })).toContain("neither which it is");
    expect([["x"], [entry, null], [{ ...entry, version: 0 }], [{ ...entry, document: "x" }]].map(prefabs => read({ version: 1, prefabs }))).toEqual(Array.from({ length: 4 }).fill("There are no SATD prefabs in it, or a part of them is missing."));
    // One that was not downloaded to its end is no JSON at all.
    expect(parsePrefabs(serializePrefabs([BUTTON]).slice(0, -20))[0]?.message).toContain("a part of them is missing");
  });

  it("should be read in no version that is no time, which nothing could tell the user of or count on from", () => {
    const read = (version: number): string | undefined => parsePrefabs(serializePrefabs([{ ...BUTTON, version }]))[0]?.message;

    expect([0, LATEST_VERSION].map(read)).toEqual([undefined, undefined]);
    expect([-1, LATEST_VERSION + 1, 9e15, Number.MAX_SAFE_INTEGER - 1].map(read)).toEqual(Array.from({ length: 4 }).fill("One of its prefabs says neither which it is nor in what version."));
    expect(formatTime(LATEST_VERSION)).toBeTruthy();
  });

  it("should have no prefab hold itself, whatever the file says", () => {
    const odd = { ...BUTTON, document: insertTextDraws(BUTTON.document, textdraws, groups)[0] };

    expect(parsePrefabs(serializePrefabs([odd]))[1]?.[0]?.document.groups.some(({ copy }) => copy !== undefined)).toBe(false);
  });
});
