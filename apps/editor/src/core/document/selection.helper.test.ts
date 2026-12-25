import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { getSelectionBounds, isSameSelection, repairSelection } from "./selection.helper.ts";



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

  describe("its bounds", () => {
    const sprites = createDocument({
      name: "Untitled",
      textdraws: [
        createTextDraw({ id: "a", name: "A", font: 4, position: { x: 10, y: 20 }, textSize: { x: 100, y: 50 } }),
        createTextDraw({ id: "b", name: "B", font: 4, position: { x: 300, y: 5 }, textSize: { x: 40, y: 40 } }),
        createTextDraw({ id: "c", name: "C", font: 4, position: { x: 600, y: 400 }, textSize: { x: 10, y: 10 } }),
      ],
    });

    // On a screen as large as the canvas a unit is a pixel, so a rectangle in units is the same rectangle in the world.
    const layout = layOut(sprites.textdraws, { screen: { width: 640, height: 448 } });

    it("should be the bounds of the one TextDraw selected, where the layout puts it", () => {
      expect(getSelectionBounds(["a"], sprites, layout)).toEqual({ x: 10, y: 20, width: 100, height: 50 });
    });

    it("should hold every selected TextDraw, and none of the others", () => {
      expect(getSelectionBounds(["b", "a"], sprites, layout)).toEqual({ x: 10, y: 5, width: 330, height: 65 });
    });

    it("should be in the pixels of the screen the document is laid out on", () => {
      const wide = layOut(sprites.textdraws, { screen: { width: 1280, height: 448 } });

      expect(getSelectionBounds(["a"], sprites, wide)).toEqual({ x: 20, y: 20, width: 200, height: 50 });
    });

    it("should be nothing when nothing is selected, or nothing the document has", () => {
      expect(getSelectionBounds([], sprites, layout)).toBeNull();
      expect(getSelectionBounds(["z"], sprites, layout)).toBeNull();
    });
  });
});
