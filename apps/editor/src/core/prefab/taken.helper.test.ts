import { createDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { countOn, noteMark } from "./taken.helper.ts";



const { document, origin, shaped, version } = makePrefab();
const MARK = { version, shaped, origin };

describe("which version a prefab that is open is in", () => {
  it("should be counted on from the one that is kept as it is changed", () => {
    const { document: changed } = revisePrefab(makePrefab(), "label", { text: "Press" });

    expect(countOn(MARK, document, document)).toEqual(MARK);
    expect(countOn(MARK, document, changed)?.version).toBeGreaterThan(version);
    expect(countOn(null, document, changed)).toBeNull();
  });

  it("should be the one that came with a document which took the place of another, for that very document alone", () => {
    const { document: given } = revisePrefab(makePrefab(), "label", { text: "Older" });
    const mark = { version: 5000, shaped: 4000, origin: { x: 1, y: 2 } };

    noteMark(given, mark);

    expect(countOn(MARK, document, given)).toEqual({ ...mark, shaped: 5000 });
    expect(countOn(MARK, document, { ...given })?.origin).toEqual(origin);
  });

  it("should be a later one again once the one before comes back, with the corner that had", () => {
    const before = createDocument({ ...document });
    const taken = { version: 5000, shaped: 5000, origin: { x: 1, y: 2 } };

    noteMark(before, MARK);

    const back = countOn(taken, revisePrefab(makePrefab(), "label", { text: "Older" }).document, before);

    expect(back?.version).toBeGreaterThan(taken.version);
    expect(back?.origin).toEqual(origin);
  });
});
