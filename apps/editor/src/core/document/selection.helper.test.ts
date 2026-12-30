import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { layOut } from "../../test/layout.ts";
import { addSprite } from "../../test/pointer.ts";
import { getSelectedTextDraws, getSelectionBounds, isSameSelection, listWholeGroups, repairSelection } from "./selection.helper.ts";



const document = createDocument({
  name: "Untitled",
  textdraws: ["a", "b", "c"].map(id => createTextDraw({ id, name: id.toUpperCase() })),
});

/**
 * @description
 * A document with a group in a group: "a", then "b" and "c" in the outer one, of which "c" is in the inner one, then "d"
 */
const grouped = createDocument({
  name: "Untitled",
  textdraws: [["a", null], ["b", "outer"], ["c", "inner"], ["d", null]].map(([id, group]) => createTextDraw({ id: String(id), name: String(id), group: group ?? null })),
  groups: [{ id: "outer", name: "Outer", group: null }, { id: "inner", name: "Inner", group: "outer" }],
});

describe("a selection", () => {
  describe("repairing", () => {
    /**
     * @description
     * Repair a selection without groups
     *
     * @param selection - The ids of the TextDraws
     * @param of - The document they are of
     * @returns The ids that are left
     */
    const repair = (selection: ReadonlyArray<string>, of = document): ReadonlyArray<string> => repairSelection({ selection, selectedGroups: [] }, of).selection;

    it("should be the same list when the document has every TextDraw of it", () => {
      const selection = ["c", "a"];

      expect(repair(selection)).toBe(selection);
    });

    it("should leave out the TextDraws the document does not have, and keep the order of the others", () => {
      expect(repair(["c", "z", "a", "y"])).toEqual(["c", "a"]);
    });

    it("should leave out an id that is there a second time", () => {
      expect(repair(["b", "a", "b"])).toEqual(["b", "a"]);
    });

    it("should be empty when the document has no TextDraws", () => {
      expect(repair(["a"], createDocument({ name: "Untitled" }))).toEqual([]);
    });

    it("should keep an empty selection as it is", () => {
      const selection: Array<string> = [];

      expect(repair(selection)).toBe(selection);
    });

    it("should select all that is in a group with it", () => {
      expect(repairSelection({ selection: ["d"], selectedGroups: ["outer"] }, grouped)).toEqual({ selection: ["d", "b", "c"], selectedGroups: ["outer"] });
    });

    it("should leave out a group the document does not have, and one that is in another that is selected", () => {
      expect(repairSelection({ selection: ["a"], selectedGroups: ["gone"] }, grouped)).toEqual({ selection: ["a"], selectedGroups: [] });
      expect(repairSelection({ selection: ["b", "c"], selectedGroups: ["inner", "outer", "outer"] }, grouped)).toEqual({ selection: ["b", "c"], selectedGroups: ["outer"] });
    });

    it("should be the same lists when nothing of them is another", () => {
      const selected = { selection: ["c", "b"], selectedGroups: ["outer"] };
      const repaired = repairSelection(selected, grouped);

      expect(repaired.selection).toBe(selected.selection);
      expect(repaired.selectedGroups).toBe(selected.selectedGroups);
    });
  });

  describe("its groups", () => {
    it("should stay as one as long as all that is in them is selected", () => {
      expect(listWholeGroups(grouped, ["outer"], ["c", "b", "a"])).toEqual(["outer"]);
      expect(listWholeGroups(grouped, ["outer"], ["b"])).toEqual([]);
      expect(listWholeGroups(grouped, ["inner"], ["c"])).toEqual(["inner"]);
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

  describe("the selected TextDraws", () => {
    it("should come in the order of the document, and be the same list for the same state", () => {
      addSprite("x", 0, 0);
      addSprite("y", 0, 0);
      addSprite("z", 0, 0);
      useDocumentStore.getState().select(["z", "x"]);

      const selected = getSelectedTextDraws(useDocumentStore.getState());

      expect(selected.map(textdraw => textdraw.id)).toEqual(["x", "z"]);
      expect(getSelectedTextDraws(useDocumentStore.getState())).toBe(selected);

      useDocumentStore.getState().select(["y"]);

      expect(getSelectedTextDraws(useDocumentStore.getState()).map(textdraw => textdraw.id)).toEqual(["y"]);

      useDocumentStore.getState().select([]);

      expect(getSelectedTextDraws(useDocumentStore.getState())).toEqual([]);
    });
  });
});
