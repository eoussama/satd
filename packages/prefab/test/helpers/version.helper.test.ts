import type { IDocument } from "@satd/model";

import { describe, expect, it } from "vitest";

import { countVersion, createMark } from "../../src/index.ts";
import { draw, edit, hold } from "../fixtures/prefab.fixture.ts";



const BEFORE = draw({ id: "a", name: "a", position: { x: 10, y: 20 } }, hold("g", { id: "b", name: "b", position: { x: 30.5, y: 5 } }));
const MARK = createMark(BEFORE, 100);

/**
 * @description
 * Move everything of a document
 *
 * @param document - The document
 * @param by - How far, across and down
 * @returns The document
 */
function move(document: IDocument, by: number): IDocument {
  return { ...document, textdraws: document.textdraws.map(({ position, ...textdraw }) => ({ ...textdraw, position: { x: position.x + by, y: position.y + by } })) };
}

describe("the versions of a prefab", () => {
  it("should begin with the time it is made at, and with its corner", () => {
    expect(MARK).toEqual({ version: 100, shaped: 100, origin: { x: 10, y: 5 } });
  });

  it("should be another one for whatever a copy follows, told apart by whether places changed", () => {
    expect(countVersion(MARK, BEFORE, edit(BEFORE, "a", { color: 5 }), 200)).toEqual({ ...MARK, version: 200 });
    expect(countVersion(MARK, BEFORE, edit(BEFORE, "a", { letterSize: { x: 1, y: 1 } }), 200)).toEqual({ ...MARK, version: 200, shaped: 200 });
    expect(countVersion(MARK, BEFORE, edit(BEFORE, "a", { position: { x: 50, y: 20 } }), 200)).toEqual({ ...MARK, version: 200, shaped: 200 });
    expect(countVersion(MARK, BEFORE, { ...BEFORE, textdraws: BEFORE.textdraws.slice(1) }, 200)).toEqual({ ...MARK, version: 200 });
    expect(countVersion(MARK, BEFORE, { ...BEFORE, groups: [], textdraws: BEFORE.textdraws.map(textdraw => ({ ...textdraw, group: null })) }, 200)).toEqual({ ...MARK, version: 200 });
  });

  it("should be the same one for a name, and for nothing", () => {
    expect(countVersion(MARK, BEFORE, BEFORE, 200)).toEqual(MARK);
    expect(countVersion(MARK, BEFORE, edit({ ...BEFORE, name: "Other" }, "a", { name: "other" }), 200)).toEqual(MARK);
  });

  it("should be the same one where all of it was moved, with its corner gone along", () => {
    expect(countVersion(MARK, BEFORE, move(BEFORE, 7), 200)).toEqual({ ...MARK, origin: { x: 17, y: 12 } });
    expect(countVersion(MARK, BEFORE, edit(move(BEFORE, 7), "a", { color: 5 }), 200)).toEqual({ version: 200, shaped: 100, origin: { x: 17, y: 12 } });
  });

  it("should always be later than the one before, whatever the clock says", () => {
    expect(countVersion(MARK, BEFORE, edit(BEFORE, "a", { color: 5 }), 50).version).toBe(101);
  });

  it("should wait while there is nothing in it, and begin anew with what comes in then", () => {
    const empty = draw();

    expect(countVersion(MARK, BEFORE, empty, 200)).toEqual(MARK);
    expect(countVersion(MARK, empty, BEFORE, 300)).toEqual({ version: 300, shaped: 300, origin: { x: 10, y: 5 } });
  });
});
