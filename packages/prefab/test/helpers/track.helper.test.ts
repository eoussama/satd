import type { ICopy, IDocument, ITextDraw } from "@satd/model";

import { createTextDraw, EFont, moveTextDraw, renameGroup, toMembers, ungroupMembers, withMembers } from "@satd/model";
import { describe, expect, it } from "vitest";

import { stretchCopies, trackCopies } from "../../src/index.ts";
import { BUTTON, draw, edit, put } from "../fixtures/prefab.fixture.ts";



const SCREEN = put(draw({ id: "a", name: "a" }), BUTTON, { x: 10, y: 5 });

/**
 * @description
 * Read what is its own of each TextDraw of a document
 *
 * @param document - The document
 * @returns The fields, by the ids of the TextDraws that have any
 */
function own(document: IDocument): Record<string, ReadonlyArray<string>> {
  return Object.fromEntries(document.textdraws.flatMap(textdraw => textdraw.own === undefined ? [] : [[textdraw.id, textdraw.own]]));
}

/**
 * @description
 * Read what the first copy of a document says of itself
 *
 * @param document - The document
 * @returns What its group says
 */
function copyOf(document: IDocument) {
  return document.groups.find(({ copy }) => copy !== undefined)?.copy;
}

/**
 * @description
 * Move some TextDraws of a document
 *
 * @param document - The document
 * @param ids - Their ids
 * @param x - How far across
 * @param y - How far down
 * @returns The document
 */
function move(document: IDocument, ids: ReadonlyArray<string>, x: number, y: number): IDocument {
  return { ...document, textdraws: document.textdraws.map(textdraw => ids.includes(textdraw.id) ? moveTextDraw(textdraw, { x, y }) : textdraw) };
}

describe("what of a copy is its own", () => {
  it("should be what was changed on it, field by field, and stay so", () => {
    const red = trackCopies(SCREEN, edit(SCREEN, "label", { text: "Buy", color: 5 }));

    expect(own(red)).toEqual({ label: ["text", "color"] });

    const { preview } = red.textdraws.find(({ id }) => id === "icon")!;
    const turned = trackCopies(red, edit(red, "icon", { font: EFont.PREVIEW, preview: { ...preview, model: 411, rotation: { x: 0, y: 0, z: 90 } } }));

    expect(own(turned)).toEqual({ label: ["text", "color"], icon: ["font", "model", "rotation"] });
    expect(own(trackCopies(turned, edit(turned, "label", { text: "Sell" })))).toEqual(own(turned));
  });

  it("should be nothing of what is in no copy, and leave the document as it is then", () => {
    const changed = edit(SCREEN, "a", { color: 5 });

    expect(trackCopies(SCREEN, changed)).toBe(changed);
    expect(trackCopies(SCREEN, SCREEN)).toBe(SCREEN);
    expect(trackCopies(draw(), SCREEN)).toBe(SCREEN);
  });

  it("should not be where all of it is, which its group says", () => {
    const moved = trackCopies(SCREEN, move(SCREEN, ["back", "label", "icon"], 0.1, -20));

    expect(own(moved)).toEqual({});
    expect(copyOf(SCREEN)?.place).toEqual({ x: 110, y: 205 });
    expect(copyOf(moved)?.place).toEqual({ x: Math.fround(110.1), y: 185 });
  });

  it("should be the place of a part that was moved by itself, and not the place its box ends at, which goes along", () => {
    expect(own(trackCopies(SCREEN, move(SCREEN, ["back"], 3, 0)))).toEqual({ back: ["position"] });
    expect(own(trackCopies(SCREEN, edit(SCREEN, "back", { textSize: { x: 200, y: 0 } })))).toEqual({ back: ["textSize"] });
    expect(copyOf(trackCopies(SCREEN, move(SCREEN, ["back"], 3, 0)))?.place).toEqual({ x: 110, y: 205 });
  });

  it("should not be the numbers of a copy that was scaled as a whole, and be those of a part that was scaled by itself", () => {
    const scaled = (ids: ReadonlyArray<string>): IDocument => {
      const larger = ids.reduce((document, id) => edit(document, id, { letterSize: { x: 1, y: 2 }, position: { x: 1, y: 2 } }), SCREEN);

      return trackCopies(SCREEN, stretchCopies(larger, ids, { x: { from: 110, to: 100, factor: 2 }, y: null }));
    };

    expect(own(scaled(["back", "label", "icon"]))).toEqual({});
    expect(copyOf(scaled(["back", "label", "icon"]))).toMatchObject({ place: { x: 100, y: 205 }, scale: { x: 2, y: 1 } });
    expect(own(scaled(["back", "a"]))).toEqual({ back: ["position", "letterSize", "textSize"] });
  });

  it("should be a part that is taken out, until it is there again", () => {
    const without = trackCopies(SCREEN, withMembers(SCREEN, toMembers({ ...SCREEN, textdraws: SCREEN.textdraws.filter(({ id }) => id !== "label") })));

    expect(copyOf(without)?.without).toEqual(["label"]);
    expect(copyOf(trackCopies(without, { ...SCREEN, groups: without.groups }))?.without).toEqual([]);
  });

  it("should not be a part the prefab does not have, as one whose name is typed over a letter at a time, where that is known", () => {
    const isPart = (_: ICopy, part: string): boolean => BUTTON.document.textdraws.some(({ id }) => id === part);
    const typed = ["labe", "lab", "label"].reduce<Array<IDocument>>((documents, part) => [...documents, trackCopies(documents.at(-1)!, edit(documents.at(-1)!, "label", { part }), { isPart })], [SCREEN]);

    expect(typed.map(document => copyOf(document)?.without)).toEqual([[], ["label"], ["label"], []]);
    expect(copyOf(trackCopies(typed[1]!, edit(typed[1]!, "label", { part: "lab" })))?.without).toEqual(["label", "labe"]);
  });

  it("should be the order and the groups of its parts once they were arranged, and not that something was put in", () => {
    const [a, back, label, icon] = SCREEN.textdraws as [ITextDraw, ITextDraw, ITextDraw, ITextDraw];

    expect(copyOf(trackCopies(SCREEN, { ...SCREEN, textdraws: [a, label, back, icon] }))?.isArranged).toBe(true);
    expect(copyOf(trackCopies(SCREEN, ungroupMembers(SCREEN, ["art"])))?.isArranged).toBe(true);
    expect(copyOf(trackCopies(SCREEN, { ...SCREEN, textdraws: [back, label, icon, a] }))?.isArranged).toBe(false);
    expect(copyOf(trackCopies(SCREEN, withMembers(SCREEN, toMembers({ ...SCREEN, textdraws: [{ ...a, group: "Button" }, back, label, icon] }))))?.isArranged).toBe(false);
  });

  it("should be noted though the part or its copy goes by another name", () => {
    const renamed = { ...edit(SCREEN, "label", { id: "title", name: "title", color: 5 }) };

    expect(own(trackCopies(SCREEN, renamed))).toEqual({ title: ["color"] });
    expect(own(trackCopies(SCREEN, renameGroup(edit(SCREEN, "label", { color: 5 }), "Button", { id: "Buy", name: "Buy" })))).toEqual({ label: ["color"] });
  });

  it("should be left as it says where it says how it stands to its prefab", () => {
    const red = trackCopies(SCREEN, edit(SCREEN, "label", { color: 5 }));
    const back = { ...edit(red, "label", { color: 9, own: undefined }) };
    const newer = { ...edit(SCREEN, "label", { color: 5 }), groups: SCREEN.groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, version: 2000 } }) };

    expect(own(trackCopies(red, back))).toEqual({});
    expect(trackCopies(SCREEN, newer)).toBe(newer);
  });

  it("should be noted of each of several, also where they were made from one another", () => {
    const { groups, textdraws } = SCREEN;
    const twice: IDocument = { ...SCREEN, textdraws: [...textdraws, ...textdraws.slice(1).map(textdraw => ({ ...textdraw, id: `${textdraw.id}2`, group: `${textdraw.group}2` }))], groups: [...groups, ...groups.map(group => ({ ...group, id: `${group.id}2`, group: group.group === null ? null : `${group.group}2` }))] };
    const without = trackCopies(twice, { ...twice, textdraws: twice.textdraws.filter(({ id }) => id !== "label2").map(textdraw => textdraw.id === "label" ? { ...textdraw, color: 5 } : textdraw) });

    expect(own(without)).toEqual({ label: ["color"] });
    expect(without.groups.flatMap(({ copy }) => copy === undefined ? [] : [copy.without])).toEqual([[], ["label"]]);
  });

  it("should be found by reading each TextDraw as often with many copies as with a few, since it is done with every move of a drag", () => {
    /**
     * @description
     * Count how often the ids are read as a TextDraw goes over a screen of copies
     *
     * @param count - How many copies there are
     * @returns How often for each TextDraw
     */
    const measure = (count: number): number => {
      const screen = Array.from({ length: count }).reduce<IDocument>((document, _, index) => put(document, BUTTON, { x: index, y: 0 }), draw());
      let reads = 0;
      const textdraws = screen.textdraws.map(textdraw => new Proxy(textdraw, {
        get(target, key) {
          reads += key === "id" ? 1 : 0;

          return Reflect.get(target, key) as unknown;
        },
      }));

      trackCopies({ ...screen, textdraws }, { ...screen, textdraws: [...textdraws, createTextDraw({ id: "new", name: "new" })] });

      return reads / textdraws.length;
    };

    expect(measure(40)).toBeLessThan(measure(4) + 1);
  });
});
