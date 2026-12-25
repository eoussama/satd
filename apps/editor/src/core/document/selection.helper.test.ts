import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { isSameSelection, repairSelection } from "./selection.helper.ts";



const document = createDocument({
  name: "Untitled",
  textdraws: ["a", "b", "c"].map(id => createTextDraw({ id, name: id.toUpperCase() })),
});

describe("a selection", () => {
  describe("repairing", () => {
    it("should be the same list when the document has every TextDraw of it", () => {
      const selection = ["c", "a"];

      expect(repairSelection(selection, document)).toBe(selection);
    });

    it("should leave out the TextDraws the document does not have, and keep the order of the others", () => {
      expect(repairSelection(["c", "z", "a", "y"], document)).toEqual(["c", "a"]);
    });

    it("should leave out an id that is there a second time", () => {
      expect(repairSelection(["b", "a", "b"], document)).toEqual(["b", "a"]);
    });

    it("should be empty when the document has no TextDraws", () => {
      expect(repairSelection(["a"], createDocument({ name: "Untitled" }))).toEqual([]);
    });

    it("should keep an empty selection as it is", () => {
      const selection: Array<string> = [];

      expect(repairSelection(selection, document)).toBe(selection);
    });
  });

  describe("comparing", () => {
    it("should tell two selections of the same ids in the same order are the same", () => {
      expect(isSameSelection(["a", "b"], ["a", "b"])).toBe(true);
      expect(isSameSelection([], [])).toBe(true);
    });

    it("should tell two selections apart by an id, by their order and by their length", () => {
      expect(isSameSelection(["a", "b"], ["a", "c"])).toBe(false);
      expect(isSameSelection(["a", "b"], ["b", "a"])).toBe(false);
      expect(isSameSelection(["a", "b"], ["a"])).toBe(false);
      expect(isSameSelection(["a"], ["a", "b"])).toBe(false);
    });
  });
});
