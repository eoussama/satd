import type { ICopy, IDocument, IPiece } from "@satd/model";

import type { IPrefabMark } from "../../src/index.ts";

import { describe, expect, it } from "vitest";

import { countTaken, countVersion, createMark, updateCopies } from "../../src/index.ts";
import { draw, edit, hold, listUnlike, nameIn, put } from "../fixtures/prefab.fixture.ts";
import { putPiece } from "../fixtures/setting.fixture.ts";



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

  it("should be one in which places changed for whatever has a text come to other lines, which the letters of a larger copy are sized by", () => {
    for (const change of [{ text: "More words than there were" }, { useBox: true }, { proportional: false }]) {
      expect(countVersion(MARK, BEFORE, edit(BEFORE, "a", change), 200)).toEqual({ ...MARK, version: 200, shaped: 200 });
    }
  });

  it("should be one in which places changed where a copy of another that is in it is as another version of that, or was given something, though nothing of it tells", () => {
    const say = (copy: Partial<ICopy>): IDocument => ({ ...BEFORE, groups: [...BEFORE.groups, { id: "c", name: "c", group: null, copy: { prefab: "other", name: "Other", version: 1, place: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, without: [], isArranged: false, ...copy } }] });
    const gold = { palette: "shop", color: "gold" };
    const count = (before: IDocument, after: IDocument): IPrefabMark => countVersion(MARK, before, after, 200);

    for (const copy of [{ version: 2 }, { values: { corner: 9 } }, { scale: { x: 2, y: 1 } }, { without: ["corner"] }]) {
      expect(count(say({}), say(copy))).toEqual({ ...MARK, version: 200, shaped: 200 });
    }

    expect(count(say({ values: { accent: 1 }, named: { accent: gold } }), say({ values: { accent: 2 }, named: { accent: gold } }))).toEqual(MARK);
    expect(count(say({ name: "Other" }), say({ name: "Else" }))).toEqual(MARK);
  });

  it("should be another one for a color of what is ready-made that no part of it has for now, and the same one for what a palette does to that", () => {
    const SHOP = { id: "shop", name: "Shop", colors: [{ id: "gold", name: "gold", color: 5 }] };
    const gold = { color: { palette: "shop", color: "gold" } };
    const ring = putPiece(draw(), "radial", [100, 100, 60, 60], { dots: 8, full: 0 });
    const set = (color: number, named?: IPiece["named"], palettes: IDocument["palettes"] = [SHOP]): IDocument => ({ ...ring, palettes, groups: ring.groups.map(group => ({ ...group, piece: { ...group.piece!, values: { ...group.piece!.values, color }, ...named === undefined ? null : { named } } })) });
    const count = (before: IDocument, after: IDocument): number => countVersion(createMark(before, 100), before, after, 200).version;

    expect([count(set(1), set(2)), count(set(5), set(5, gold)), count(set(5, gold), set(5))]).toEqual([200, 200, 200]);
    expect([count(set(1), set(1)), count(set(5, gold), set(7, gold)), count(set(5, gold), set(5, undefined, [{ ...SHOP, colors: [] }]))]).toEqual([100, 100, 100]);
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

describe("the version of a prefab that takes the place of another", () => {
  const known = { id: "p", document: BEFORE, ...MARK, version: 1000, shaped: 900 };
  const painted = edit(BEFORE, "a", { color: 5 });
  const shifted = edit(BEFORE, "a", { position: { x: 12, y: 20 } });

  it("should be the one it is in where that is later, and a new one where it is not", () => {
    expect(countTaken(known, { ...known, document: painted, version: 5000 }, 9000)).toEqual({ version: 5000, shaped: 900, origin: MARK.origin });
    expect(countTaken(known, { ...known, document: painted, version: 500, shaped: 500 }, 9000)).toEqual({ version: 9000, shaped: 900, origin: MARK.origin });
    expect(countTaken(known, { ...known, version: 500, shaped: 500 }, 9000)).toEqual({ version: 1000, shaped: 900, origin: MARK.origin });
  });

  it("should tell that places changed by what the two have, since both were changed on their own", () => {
    expect(countTaken(known, { ...known, document: shifted, version: 5000, shaped: 100 }, 9000)).toMatchObject({ version: 5000, shaped: 5000 });
    expect(countTaken(known, { ...known, document: shifted, version: 500, shaped: 100 }, 9000)).toMatchObject({ version: 9000, shaped: 9000 });
    expect(countTaken(known, { ...known, document: painted, version: 5000, shaped: 4000 }, 9000)).toMatchObject({ version: 5000, shaped: 4000 });
  });

  it("should have the corner it has, and be another one where only that differs", () => {
    const moved = move(BEFORE, 7);

    expect(countTaken(known, { ...known, document: moved, origin: { x: 17, y: 12 } }, 9000)).toEqual({ version: 1000, shaped: 900, origin: { x: 17, y: 12 } });
    expect(countTaken(known, { ...known, document: moved }, 9000)).toEqual({ version: 9000, shaped: 9000, origin: MARK.origin });
  });

  it("should have the copies of either be as it is, once those that were of the other have followed", () => {
    const first = { ...known, version: 1000, shaped: 1000 };
    // One of the two moved a part of it, then all of it, and painted it last. The other moved another part meanwhile.
    const once = { ...first, document: shifted, ...countVersion(first, BEFORE, shifted, 1100) };
    const twice = { ...once, document: move(shifted, 7), ...countVersion(once, shifted, move(shifted, 7), 1200) };
    const theirs = { ...twice, document: edit(twice.document, "a", { color: 5 }), ...countVersion(twice, twice.document, edit(twice.document, "a", { color: 5 }), 1300) };
    const own = edit(BEFORE, "b", { position: { x: 40, y: 5 } });
    const ours = { ...first, document: own, ...countVersion(first, BEFORE, own, 1250) };

    for (const [here, there] of [[ours, theirs], [theirs, ours]] as const) {
      const taken = { ...there, ...countTaken(here, there, 9000) };
      const [mine, yours] = [put(draw(), here, { x: 30, y: 0 }), put(draw(), there, { x: 30, y: 0 })];
      const followed = updateCopies(mine, taken, nameIn(mine));

      expect([...listUnlike(yours, taken)]).toEqual([]);
      expect(followed.textdraws.map(({ position }) => position.x - followed.groups[0]!.copy!.place.x)).toEqual(taken.document.textdraws.map(({ position }) => position.x - taken.origin.x));
    }
  });
});
