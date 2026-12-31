import type { IDocument } from "@satd/model";

import { createDocument, createTextDraw, MAX_GLOBAL_TEXTDRAWS, MAX_PLAYER_TEXTDRAWS, validateDocument } from "@satd/model";
import { isCopy } from "@satd/prefab";
import { EAxis } from "@satd/snap";
import { describe, expect, it, vi } from "vitest";

import { nest, toNest } from "../../test/groups.ts";
import { editCopies, makePrefab } from "../../test/prefabs.ts";
import { getGuides, withGuides } from "../guide/keep.helper.ts";
import { addTextDraw, duplicateTextDraws, insertTextDraws, removeTextDraws, renameDocument, takeName } from "./document.helper.ts";



/**
 * @description
 * Create a document with one TextDraw for each name, whose id is its name in lower case
 *
 * @param names - The names of the TextDraws
 * @returns The document
 */
function documentOf(...names: Array<string>): IDocument {
  return createDocument({
    name: "Untitled",
    textdraws: names.map((name, index) => createTextDraw({ id: name.toLowerCase(), name, text: name, position: { x: index * 10, y: index * 20 } })),
  });
}

describe("a document", () => {
  describe("renaming", () => {
    it("should take the new name", () => {
      const document = documentOf("A");
      const renamed = renameDocument(document, "Speedometer");

      expect(renamed.name).toBe("Speedometer");
      expect(renamed.textdraws).toBe(document.textdraws);
    });

    it("should keep the guides that lie over it", () => {
      const document = withGuides(documentOf("Speed"), [{ id: "one", axis: EAxis.X, position: 320 }]);

      expect(getGuides(renameDocument(document, "Speedometer"))).toBe(getGuides(document));
    });

    it("should drop the spaces around the name", () => {
      expect(renameDocument(documentOf(), "  My HUD \n").name).toBe("My HUD");
    });

    it("should keep its name when the new one is empty or only spaces", () => {
      const document = documentOf();

      expect(renameDocument(document, "")).toBe(document);
      expect(renameDocument(document, "   ")).toBe(document);
    });

    it("should be the same document when the name does not change", () => {
      const document = documentOf();

      expect(renameDocument(document, "Untitled")).toBe(document);
      expect(renameDocument(document, " Untitled ")).toBe(document);
    });
  });

  describe("taking the name of a screen that comes into it", () => {
    it("should be called so while it is empty and nobody named it, with the guides it has", () => {
      const document = withGuides(documentOf(), [{ id: "one", axis: EAxis.X, position: 320 }]);
      const named = takeName(document, " Bank ");

      expect(named.name).toBe("Bank");
      expect(getGuides(named)).toBe(getGuides(document));
      expect(takeName({ ...document, name: "Untitled 12" }, "Bank").name).toBe("Bank");
    });

    it("should keep its name where somebody gave it one, where something is in it, and where the text has none to give", () => {
      const empty = documentOf();

      for (const name of ["Shop", "Untitled shop", "untitled"]) {
        const given = { ...empty, name };

        expect(takeName(given, "Bank")).toBe(given);
      }

      const filled = documentOf("A");

      expect(takeName(filled, "Bank")).toBe(filled);
      expect(takeName(empty, null)).toBe(empty);
      expect(takeName(empty, "  ")).toBe(empty);
    });

    it("should not be called what another one is that nobody named either, which the number tells it from", () => {
      const second = { ...documentOf(), name: "Untitled 2" };

      expect(takeName(second, "Untitled")).toBe(second);
      expect(takeName(second, " Untitled 3 ")).toBe(second);
    });
  });

  describe("adding a TextDraw", () => {
    it("should put it after the ones the document has", () => {
      const document = documentOf("A", "B");
      const textdraw = createTextDraw({ id: "c", name: "C" });
      const added = addTextDraw(document, textdraw);

      expect(added.textdraws.map(item => item.id)).toEqual(["a", "b", "c"]);
      expect(added.textdraws[2]).toBe(textdraw);
    });

    it("should put it over what is in a group, and leave the group where it stands", () => {
      const document = nest("a", { Card: ["b", { Icon: ["c"] }] }, "d");
      const textdraw = createTextDraw({ id: "e", name: "e" });

      expect(toNest(addTextDraw(document, textdraw, "Card"))).toEqual(["a", { Card: ["b", { Icon: ["c"] }, "e"] }, "d"]);
      expect(toNest(addTextDraw(document, textdraw, "Icon"))).toEqual(["a", { Card: ["b", { Icon: ["c", "e"] }] }, "d"]);
    });

    it("should leave the document it is given alone", () => {
      const document = documentOf("A");

      addTextDraw(document, createTextDraw({ id: "b", name: "B" }));

      expect(document.textdraws).toHaveLength(1);
    });
  });

  describe("adding TextDraws from elsewhere", () => {
    it("should put them after the ones the document has, each with the id its name gives, and tell the ids in their order", () => {
      const [document, ids] = insertTextDraws(documentOf("A"), documentOf("C", "B").textdraws);

      expect(document.textdraws.map(textdraw => [textdraw.id, textdraw.name])).toEqual([["a", "A"], ["C", "C"], ["B", "B"]]);
      expect(ids).toEqual(["C", "B"]);
    });

    it("should give an id that is taken to nothing else, though the name is free", () => {
      const [document, ids] = insertTextDraws(documentOf("A"), [createTextDraw({ id: "z", name: "a" })]);

      expect(document.textdraws.map(textdraw => textdraw.name)).toEqual(["A", "a"]);
      expect(ids).toEqual(["a#2"]);
    });

    it("should keep each name but one the document has, or one that came before it", () => {
      const [document] = insertTextDraws(documentOf("Speed1", "Unit"), documentOf("Speed1", "Unit", "Unit", "Needle").textdraws);

      expect(document.textdraws.map(textdraw => textdraw.name)).toEqual(["Speed1", "Unit", "Speed2", "Unit2", "Unit3", "Needle"]);
    });
  });

  describe("adding groups from elsewhere", () => {
    it("should put them on top, outside of every group, with what is in them, under names that are free", () => {
      const from = nest({ Card: ["a", { Icon: ["b"] }] }, "c");
      const [document, ids, groups] = insertTextDraws(nest({ Card: ["a"] }), from.textdraws, from.groups);

      expect(toNest(document)).toEqual([{ Card: ["a"] }, { "Card 2": ["a2", { Icon: ["b"] }] }, "c"]);
      expect(ids).toEqual(["a2", "b", "c"]);
      expect(groups).toEqual(["Card 2"]);
      expect(validateDocument(document)).toEqual([]);
    });

    it("should put them over what is in a group of the document where they go into one", () => {
      const from = nest({ Card: ["a"] }, "c");
      const [document, ids, groups] = insertTextDraws(nest({ Card: ["a"] }, "d"), from.textdraws, from.groups, "Card");

      expect(toNest(document)).toEqual([{ Card: ["a", { "Card 2": ["a2"] }, "c"] }, "d"]);
      expect(ids).toEqual(["a2", "c"]);
      expect(groups).toEqual(["Card 2"]);
      expect(validateDocument(document)).toEqual([]);
    });

    it("should leave a TextDraw in no group whose group does not come with it", () => {
      const from = nest({ Card: ["a"] });

      expect(toNest(insertTextDraws(nest({ Card: ["b"] }), from.textdraws)[0])).toEqual([{ Card: ["b"] }, "a"]);
    });
  });

  describe("removing TextDraws", () => {
    it("should remove a group with the last TextDraw in it, and the group around that has nothing else", () => {
      const document = nest("a", { Card: [{ Icon: ["b"] }] }, { Other: ["c", "d"] });

      const removed = removeTextDraws(document, ["b", "c"]);

      expect(toNest(removed)).toEqual(["a", { Other: ["d"] }]);
      expect(removed.groups.map(group => group.name)).toEqual(["Other"]);
    });

    it("should remove the ones named and keep the others in their order", () => {
      const removed = removeTextDraws(documentOf("A", "B", "C", "D"), ["c", "a"]);

      expect(removed.textdraws.map(item => item.id)).toEqual(["b", "d"]);
    });

    it("should be the same document when it has none of them", () => {
      const document = documentOf("A", "B");

      expect(removeTextDraws(document, [])).toBe(document);
      expect(removeTextDraws(document, ["z"])).toBe(document);
    });

    it("should leave the document it is given alone", () => {
      const document = documentOf("A", "B");

      removeTextDraws(document, ["a"]);

      expect(document.textdraws).toHaveLength(2);
    });
  });

  describe("duplicating TextDraws", () => {
    it("should put a copy right after the TextDraw it is a copy of", () => {
      const { document } = duplicateTextDraws(documentOf("A", "B", "C"), ["b"]);

      expect(document.textdraws.map(item => item.id)).toEqual(["a", "b", "B2", "c"]);
    });

    it("should keep the copies of several together, in their order, right after the last of what they are copies of", () => {
      const { document, copies, sources } = duplicateTextDraws(documentOf("Box", "Name", "Price", "Hint"), ["price", "box", "name"]);

      expect(document.textdraws.map(item => item.name)).toEqual(["Box", "Name", "Price", "Box2", "Name2", "Price2", "Hint"]);
      expect(sources).toEqual(["box", "name", "price"]);
      expect(copies).toEqual(["Box2", "Name2", "Price2"]);
    });

    it("should give each copy a name of its own, after the name it copies", () => {
      const { document } = duplicateTextDraws(documentOf("Speedo", "Fuel1", "Fuel2"), ["speedo", "fuel1", "fuel2"]);

      expect(document.textdraws.map(item => item.name)).toEqual(["Speedo", "Fuel1", "Fuel2", "Speedo2", "Fuel3", "Fuel4"]);
      expect(validateDocument(document)).toEqual([]);
    });

    it("should name the copies of TextDraws numbered in a row after the last of them, in their order", () => {
      const names = Array.from({ length: 40 }, (_, index) => `TextDraw${index + 1}`);
      const { document, copies } = duplicateTextDraws(documentOf(...names), names.map(name => name.toLowerCase()));

      expect(document.textdraws.filter(item => copies.includes(item.id)).map(item => item.name)).toEqual(
        Array.from({ length: 40 }, (_, index) => `TextDraw${index + 41}`),
      );
      expect(validateDocument(document)).toEqual([]);
    });

    it("should name the copies of as many TextDraws as a server holds in a few looks at the names for each", () => {
      const names = Array.from({ length: MAX_GLOBAL_TEXTDRAWS + MAX_PLAYER_TEXTDRAWS }, (_, index) => `TextDraw${index + 1}`);
      const document = documentOf(...names);
      const has = vi.spyOn(Set.prototype, "has");
      const { copies } = duplicateTextDraws(document, names.map(name => name.toLowerCase()));
      const looks = has.mock.calls.length;

      has.mockRestore();

      expect(copies).toHaveLength(names.length);
      expect(looks).toBeLessThan(names.length * 10);
    });

    it("should put a copy a little down and to the right of what it copies, and change nothing else", () => {
      const before = documentOf("A", "B");
      const { document } = duplicateTextDraws(before, ["b"]);
      const [, original, copy] = document.textdraws;

      expect(original).toBe(before.textdraws[1]);
      expect(copy).toEqual({ ...original, id: "B2", name: "B2", position: { x: 18, y: 28 } });
    });

    it("should make the copy of a box as wide as the box, whose right edge is a place on the canvas", () => {
      const box = createTextDraw({ id: "a", name: "Box", text: "_", useBox: true, position: { x: 100, y: 50 }, textSize: { x: 220, y: 0 } });
      const { document } = duplicateTextDraws(createDocument({ name: "Untitled", textdraws: [box] }), ["a"]);
      const [, copy] = document.textdraws;

      expect(copy!.textSize.x - copy!.position.x).toBe(120);
    });

    it("should be the same document, with no copies, when it has none of the TextDraws", () => {
      const document = documentOf("A");

      expect(duplicateTextDraws(document, [])).toEqual({ document, copies: [], groups: [], sources: [] });
      expect(duplicateTextDraws(document, ["z"]).document).toBe(document);
    });

    it("should put a copy in the group of what it copies, right after the last one there", () => {
      const before = nest("a", { Card: ["b", "c", { Icon: ["d"] }] });

      expect(toNest(duplicateTextDraws(before, ["b", "d"]).document)).toEqual(["a", { Card: ["b", "b2", "c", { Icon: ["d", "d2"] }] }]);
    });

    it("should copy a group that is copied as one to another group beside it, with the groups in it, under names of their own", () => {
      const before = nest("a", { Card: ["b", { Icon: ["c"] }] }, { "Card 2": ["d"] }, "e");
      const { copies, document, groups, sources } = duplicateTextDraws(before, ["b", "c", "a"], undefined, ["Card"]);

      expect(toNest(document)).toEqual(["a", { Card: ["b", { Icon: ["c"] }] }, "a2", { "Card 3": ["b2", { "Icon 2": ["c2"] }] }, { "Card 2": ["d"] }, "e"]);
      expect(groups).toEqual(["Card 3"]);
      expect(sources).toEqual(["a", "b", "c"]);
      expect(copies).toEqual(["a2", "b2", "c2"]);
      expect(validateDocument(document)).toEqual([]);
    });

    it("should copy a TextDraw once however many times it is named", () => {
      const { document, copies } = duplicateTextDraws(documentOf("A"), ["a", "a"]);

      expect(document.textdraws).toHaveLength(2);
      expect(copies).toEqual(["A2"]);
    });

    describe("to several places at once", () => {
      const places = [{ x: 10, y: 0 }, { x: 20, y: 0 }, { x: 0, y: 30 }];

      it("should put the copies for each place together, one place after the other, after the last of what is copied", () => {
        const { copies, document, sources } = duplicateTextDraws(nest("box", "hint", "price", "over"), ["price", "box"], places);

        expect(document.textdraws.map(item => item.name)).toEqual(["box", "hint", "price", "box2", "price2", "box3", "price3", "box4", "price4", "over"]);
        expect(copies).toEqual(["box2", "price2", "box3", "price3", "box4", "price4"]);
        expect(sources).toEqual(["box", "price", "box", "price", "box", "price"]);
        expect(document.textdraws.filter(item => item.name.startsWith("price")).map(item => item.position)).toEqual([{ x: 200, y: 100 }, { x: 210, y: 100 }, { x: 220, y: 100 }, { x: 200, y: 130 }]);
        expect(validateDocument(document)).toEqual([]);
      });

      it("should be the same document for no place at all", () => {
        const document = documentOf("A");

        expect(duplicateTextDraws(document, ["a"], [])).toEqual({ document, copies: [], groups: [], sources: [] });
      });

      it("should move the right edge of a box and of a text with one along, with no noise of floats in it", () => {
        const box = createTextDraw({ id: "a", name: "Box", text: "_", useBox: true, position: { x: 100.1, y: 50 }, textSize: { x: 220.3, y: 0 } });
        const { document } = duplicateTextDraws(createDocument({ name: "Untitled", textdraws: [box] }), ["a"], [{ x: 1.1, y: 0 }, { x: 56.67, y: 0 }]);

        expect(document.textdraws.map(({ position, textSize }) => [position.x, textSize.x].map(value => Number(value.toFixed(4))))).toEqual([[100.1, 220.3], [101.2, 221.4], [156.77, 276.97]]);
      });

      it("should give a group beside it for each place, with the groups in it, and keep loose ones in the group they are in", () => {
        const before = nest({ slot: ["back", { art: ["icon"] }] }, { list: ["row_1", "end"] });
        const { document, groups } = duplicateTextDraws(before, ["back", "icon", "row_1"], places.slice(0, 2), ["slot"]);

        expect(toNest(document)).toEqual([
          { slot: ["back", { art: ["icon"] }] },
          { "slot 2": ["back2", { "art 2": ["icon2"] }] },
          { "slot 3": ["back3", { "art 3": ["icon3"] }] },
          { list: ["row_1", "row_2", "row_3", "end"] },
        ]);
        expect(groups).toEqual(["slot 2", "slot 3"]);
        expect(validateDocument(document)).toEqual([]);
      });

      it("should name groups that are numbered in a row after the last of them, in their order", () => {
        const { groups } = duplicateTextDraws(nest({ "Card 1": ["a"] }, { "Card 2": ["b"] }, { "Card 5": ["c"] }), ["a", "b"], places, ["Card 1", "Card 2"]);

        expect(groups).toEqual(["Card 3", "Card 4", "Card 6", "Card 7", "Card 8", "Card 9"]);
      });

      it("should make copies of a prefab, each where it stands, without what was left out of the one that is copied", () => {
        const prefab = makePrefab();
        const before = editCopies(nest("a"), prefab, 0);
        const [copy] = before.groups.filter(isCopy);
        const shown = before.textdraws.filter(textdraw => textdraw.name !== "a" && textdraw.name !== "icon").map(textdraw => textdraw.id);
        const { document, groups } = duplicateTextDraws(before, shown, places, [copy!.id]);
        const made = document.groups.filter(group => groups.includes(group.id));

        expect(made.map(group => group.copy?.place)).toEqual(places.map(({ x, y }) => ({ x: copy!.copy.place.x + x, y: copy!.copy.place.y + y })));
        expect(made.every(group => group.copy?.prefab === prefab.id && group.copy.without.length === 1)).toBe(true);
        expect(copy!.copy.without).toEqual([]);
        expect(validateDocument(document)).toEqual([]);
      });

      it("should name as many copies as a server holds in a few looks at the names for each", () => {
        const document = nest({ slot: ["back", "icon"] });
        const has = vi.spyOn(Set.prototype, "has");
        const { copies, groups } = duplicateTextDraws(document, ["back", "icon"], Array.from({ length: 1023 }, (_, index) => ({ x: index, y: 0 })), ["slot"]);
        const looks = has.mock.calls.length;

        has.mockRestore();

        expect(copies).toHaveLength(2046);
        expect(groups.at(-1)).toBe("slot 1024");
        expect(copies.at(-1)).toBe("icon1024");
        expect(looks).toBeLessThan(2046 * 12);
      });
    });
  });
});
