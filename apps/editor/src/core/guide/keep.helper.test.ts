import { createDocument, createTextDraw } from "@satd/model";
import { EAxis } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { GUIDE_LIMIT } from "../consts/guide.const.ts";
import { carryGuides, getGuides, readGuides, setGuides, toSavedGuides, withGuides } from "./keep.helper.ts";



const MIDDLE = { id: "middle", axis: EAxis.X, position: 320 };
const HUD = { id: "hud", axis: EAxis.Y, position: 100.5 };

describe("the guides of a document", () => {
  it("should be none for a document nobody gave any", () => {
    expect(getGuides(createDocument({ name: "HUD" }))).toEqual([]);
  });

  it("should be the ones it was given, and leave the document itself as it is", () => {
    const document = createDocument({ name: "HUD" });

    setGuides(document, [MIDDLE]);

    expect(getGuides(document)).toEqual([MIDDLE]);
    expect(Object.keys(document)).toEqual(["version", "name", "textdraws", "groups", "palettes"]);
  });

  it("should make another document with the same TextDraws as they change, and leave the one before with its own", () => {
    const document = createDocument({ name: "HUD", textdraws: [createTextDraw({ id: "a", name: "A" })] });
    const changed = withGuides(document, [MIDDLE, HUD]);

    expect(changed).not.toBe(document);
    expect(changed.textdraws).toBe(document.textdraws);
    expect(getGuides(changed)).toEqual([MIDDLE, HUD]);
    expect(getGuides(document)).toEqual([]);
  });

  it("should leave the document as it is when they do not change", () => {
    const document = withGuides(createDocument({ name: "HUD" }), [MIDDLE]);

    expect(withGuides(document, getGuides(document))).toBe(document);
  });

  it("should be handed on to a document that is made of another", () => {
    const document = withGuides(createDocument({ name: "HUD" }), [MIDDLE]);
    const next = createDocument({ name: "Made of it" });

    carryGuides(document, next);

    expect(getGuides(next)).toBe(getGuides(document));
  });

  it("should stay what they are where the other document has its own, none included", () => {
    const bare = createDocument({ name: "HUD" });
    const later = withGuides(bare, [MIDDLE]);

    carryGuides(bare, later);
    carryGuides(later, bare);

    expect(getGuides(later)).toEqual([MIDDLE]);
    expect(getGuides(bare)).toEqual([]);
  });

  describe("as a project is saved with them", () => {
    it("should be which way each runs and where it is, and nothing for a document with none", () => {
      expect(toSavedGuides(withGuides(createDocument({ name: "HUD" }), [MIDDLE, HUD]))).toEqual([{ axis: "x", position: 320 }, { axis: "y", position: 100.5 }]);
      expect(toSavedGuides(createDocument({ name: "HUD" }))).toBeUndefined();
    });

    it("should be read back in their places, each with an id of its own", () => {
      const read = readGuides([{ axis: "x", position: 320 }, { axis: "y", position: 100.5 }]);

      expect(read.map(({ axis, position }) => [axis, position])).toEqual([[EAxis.X, 320], [EAxis.Y, 100.5]]);
      expect(new Set(read.map(guide => guide.id)).size).toBe(2);
    });

    it("should be read without what is no guide", () => {
      const read = readGuides([null, 7, "x", {}, { axis: "z", position: 1 }, { axis: "x" }, { axis: "x", position: "1" }, { axis: "y", position: Number.POSITIVE_INFINITY }, { axis: "y", position: 8, more: true }, { axis: "x", position: 8 }]);

      expect(read.map(({ axis, position }) => [axis, position])).toEqual([[EAxis.Y, 8], [EAxis.X, 8]]);
    });

    it("should all be read back where one was moved onto another, as many as were saved", () => {
      const saved = toSavedGuides(withGuides(createDocument({ name: "HUD" }), [MIDDLE, { ...HUD, axis: MIDDLE.axis, position: MIDDLE.position }]));
      const read = readGuides(saved);

      expect(read.map(({ axis, position }) => ({ axis, position }))).toEqual(saved);
      expect(new Set(read.map(guide => guide.id)).size).toBe(2);
    });

    it("should be brought within how far a guide can be", () => {
      expect(readGuides([{ axis: "x", position: 1e9 }, { axis: "x", position: -1e9 }]).map(guide => guide.position)).toEqual([GUIDE_LIMIT, -GUIDE_LIMIT]);
    });

    it("should be none for anything that is no list", () => {
      for (const value of [undefined, null, {}, "x", 5]) {
        expect(readGuides(value)).toEqual([]);
      }
    });
  });
});
