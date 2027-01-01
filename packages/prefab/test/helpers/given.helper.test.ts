import type { ICopy, IDocument, IPalette } from "@satd/model";

import type { IPrefab } from "../../src/index.ts";

import { createDocument, createTextDraw, EOwnField, moveTextDraw, parseDocument, serializeDocument, settleColors, settleGroups, withGiven } from "@satd/model";
import { describe, expect, it } from "vitest";

import { addSetting, becomeCopy, changeSetting, createPrefab, ECopyChange, listChanges, makeUnique, moveSetting, placePrefab, putBack, readParts, removeSetting, scaleNumbers, shiftCopies, shiftPart, stretchCopies, takeSetting, updateCopies } from "../../src/index.ts";
import { edit, listUnlike, nameIn, put, tell } from "../fixtures/prefab.fixture.ts";
import { CARD, copyOf, find, followIn, give, givenOf, listOther, onPiece, onTextDraw, pieceOf, putPiece, settle } from "../fixtures/setting.fixture.ts";



/**
 * @description
 * A screen with two copies of the card beside one another
 */
const SHOP: IDocument = put(put(createDocument({ name: "Shop" }), CARD), CARD, { x: 105, y: 0 });

/**
 * @description
 * What the card comes to as its name, its price and all else is given anew, as a version of its own
 *
 * @param change - Changes what is in it
 * @returns The card after that
 */
function revise(change: (document: IDocument) => IDocument): IPrefab {
  return { ...CARD, document: settle(CARD.document, change(CARD.document)), version: 2000, shaped: 2000 };
}

/**
 * @description
 * Bring the copies of a screen to another version of the card
 *
 * @param document - The screen
 * @param prefab - The card
 * @returns The screen after that
 */
function follow(document: IDocument, prefab: IPrefab): IDocument {
  return settle(document, updateCopies(document, prefab, followIn(document)), prefab);
}

/**
 * @description
 * Change a screen, and bring it to its rules
 *
 * @param document - The screen
 * @param change - Changes it
 * @returns The screen after that
 */
function act(document: IDocument, change: (document: IDocument) => IDocument): IDocument {
  return settle(document, change(document), CARD);
}

/**
 * @description
 * Scale a copy as a whole, and note that it was, as the handles around it do
 *
 * @param document - The document
 * @param id - The id of its group
 * @param factor - How many times as large it is then
 * @returns The document
 */
function scale(document: IDocument, id: string, factor: number): IDocument {
  const inside = [...readParts(document).get(id)!.textdraws.values()];
  const { place } = copyOf(document, id);
  const along = { x: { from: place.x, to: place.x, factor }, y: { from: place.y, to: place.y, factor } };
  const scaled = new Map(scaleNumbers(inside, along).map(textdraw => [textdraw.id, textdraw]));

  return stretchCopies({ ...document, textdraws: document.textdraws.map(textdraw => scaled.get(textdraw.id) ?? textdraw) }, inside.map(textdraw => textdraw.id), along);
}

describe("what a copy is given for a setting", () => {
  it("should be that of everything in it that takes the setting, and of nothing else", () => {
    const red = act(SHOP, document => give(document, "Card2", "accent", 0xFF0000FF));

    expect([find(red, "price2").color, find(red, "bar_fill2").color, find(red, "button_fill2").color]).toEqual([0xFF0000FF, 0xFF0000FF, 0xFF0000FF]);
    expect([find(red, "price").color, find(red, "button_label2").color, find(red, "bar_back2").color]).toEqual([0xF2C14EFF, 0xFFFFFFFF, 0x101820FF]);
    expect(red.textdraws.every(({ own }) => own === undefined)).toBe(true);
    expect(listOther({ ...red, textdraws: red.textdraws.filter(({ name }) => name.endsWith("2")) }, "Card2", CARD)).toEqual([]);
  });

  it("should move what it moves, and bring in and take away what it does", () => {
    const low = act(SHOP, document => give(document, "Card2", "stock", 10));
    const round = act(low, document => give(document, "Card2", "corner", 6));
    const sharp = act(round, document => give(document, "Card2", "corner", null));

    expect(find(low, "bar_fill2").textSize.x).toBeCloseTo(find(low, "bar_fill").textSize.x / 8, 2);
    expect(round.textdraws).toHaveLength(low.textdraws.length + 5);
    expect(tell(round)).toContain("Card2(box2 name2 price2 bar2(bar_back2 bar_fill2) button2(button_top_left button_top_right button_bottom_left button_bottom_right button_fill2 button_sides button_label2))");
    expect(sharp.textdraws).toEqual(low.textdraws);
  });

  it("should stay whatever the prefab has, which all else follows", () => {
    const given = act(SHOP, document => give(give(document, "Card2", "accent", 0xFF0000FF), "Card2", "stock", 10));
    const after = follow(given, revise(document => changeSetting(changeSetting(changeSetting(document, "accent", { given: { value: 1 } }), "stock", { given: { value: 50 } }), "name", { given: { value: "Knife" } })));

    expect([find(after, "price").color, find(after, "price2").color]).toEqual([1, 0xFF0000FF]);
    expect([find(after, "name").text, find(after, "name2").text]).toEqual(["Knife", "Knife"]);
    expect(find(after, "bar_fill2").textSize).toEqual(find(given, "bar_fill2").textSize);
    expect(find(after, "bar_fill").textSize.x).not.toBe(find(given, "bar_fill").textSize.x);
    expect(copyOf(after, "Card2")).toMatchObject({ version: 2000, values: { accent: 0xFF0000FF, stock: 10 } });
  });

  it("should go to what takes the setting by now, with what moves for that, and leave what no longer does", () => {
    const given = act(SHOP, document => give(give(document, "Card2", "accent", 0xFF0000FF), "Card2", "stock", 10));
    const wider = revise((document) => {
      const bar = putPiece(document, "gradient", [280, 170, 80, 40]);

      return takeSetting(takeSetting(bar, [onTextDraw("name", "color"), onPiece("gradient", "steps")], "stock"), [onTextDraw("name", "color")], "accent");
    });
    const after = follow(given, wider);

    expect([find(after, "name").color, find(after, "name2").color]).toEqual([0xF2C14EFF, 0xFF0000FF]);
    expect(after.textdraws.filter(({ part }) => part?.startsWith("gradient"))).toHaveLength(32 + 10);
    expect(find(follow(given, revise(document => takeSetting(document, [onTextDraw("price", "color")], undefined))), "price2").color).toBe(0xF2C14EFF);
  });

  it("should do nothing once the prefab has no such setting, and be there again as that has it back", () => {
    const given = act(SHOP, document => give(give(document, "Card2", "stock", 10), "Card2", "accent", 0xFF0000FF));
    const after = follow(given, revise(document => removeSetting(document, "stock")));
    const back = follow(after, { ...CARD, version: 3000, shaped: 3000 });

    expect(find(after, "bar_fill2").textSize).toEqual(find(SHOP, "bar_fill2").textSize);
    expect(find(after, "price2").color).toBe(0xFF0000FF);
    expect(find(back, "bar_fill2").textSize).toEqual(find(given, "bar_fill2").textSize);
    expect(copyOf(back, "Card2").values).toEqual({ accent: 0xFF0000FF, stock: 10 });
  });

  it("should leave what was changed by hand in the same step as it is, as where a text is pasted over another", () => {
    const both = act(SHOP, (document) => {
      const red = give(document, "Card2", "accent", 0xFF0000FF);

      return edit(edit(edit(red, "price2", { color: 0xFF0000FF }), "name2", { text: "Rifle", boxColor: 7 }), "bar_fill2", { color: 0x00FF00FF });
    });

    expect(find(both, "price2")).toMatchObject({ color: 0xFF0000FF });
    expect(find(both, "price2")).not.toHaveProperty("own");
    expect(find(both, "name2")).toMatchObject({ text: "Rifle", boxColor: 7, own: ["boxColor"] });
    expect(find(both, "bar_fill2")).toMatchObject({ color: 0x00FF00FF, own: ["color"] });
    expect(copyOf(both, "Card2").values).toEqual({ accent: 0xFF0000FF, name: "Rifle" });
  });

  it("should leave what was changed in the same step where nobody knows the prefab", () => {
    const both = settle(SHOP, edit(give(SHOP, "Card2", "accent", 1), "name2", { color: 5 }));

    expect(find(both, "name2")).toMatchObject({ color: 5, own: ["color"] });
  });

  it("should not be told to be other than the prefab, nor be as that is called otherwise", () => {
    const given = act(SHOP, document => give(document, "Card2", "corner", 6));

    expect([...listUnlike(given, { ...CARD, version: 1001 })]).toEqual([]);
    expect([...listUnlike(given, { ...revise(document => moveSetting(changeSetting(document, "corner", { name: "Radius" }), "corner", -2)), shaped: 1000 })]).toEqual([]);
    expect([...listUnlike(given, revise(document => edit(document, "price", { text: "$1" })))]).toEqual(["Card", "Card2"]);
  });

  it("should be kept within what the setting can be, and be none for one of another kind", () => {
    expect(givenOf(act(SHOP, document => give(document, "Card2", "stock", 900)), "Card2", "stock")).toBe(100);
    expect(copyOf(act(SHOP, document => give(document, "Card2", "stock", "many")), "Card2")).not.toHaveProperty("values");
  });

  it("should wait for the copy to be brought to the prefab where that was changed since", () => {
    const late = settle(SHOP, give(SHOP, "Card2", "accent", 5), revise(document => document));

    expect(find(late, "price2").color).toBe(0xF2C14EFF);
    expect(find(follow(late, revise(document => edit(document, "price", { text: "$1" }))), "price2")).toMatchObject({ color: 5, text: "$1" });
  });

  it("should follow a color of a palette, in what is worked out from it as well", () => {
    const fade = (color: number): IPalette => ({ id: "p", name: "P", colors: [{ id: "ink", name: "ink", color }] });
    const drawn = putPiece(createDocument({ name: "Fade" }), "gradient", [0, 0, 100, 50], { from: 0xFFFFFFFF, to: 0x000000FF, steps: 3 });
    const set = addSetting(drawn, [onPiece("gradient", "from")], "From")[0];
    const prefab: IPrefab = { id: "fade", version: 1, shaped: 1, origin: { x: 0, y: 0 }, document: settle(drawn, set) };
    const screen = { ...put(createDocument({ name: "x" }), prefab), palettes: [fade(0x0000FFFF)] };
    const named = { ...screen, groups: screen.groups.map(group => group.copy === undefined ? group : { ...group, copy: withGiven(group.copy, "from", { value: 0, named: { palette: "p", color: "ink" } }) }) };
    const blue = settle(screen, settleColors(screen, named), prefab);
    const green = settle(blue, settleColors(blue, { ...blue, palettes: [fade(0x00FF00FF)] }), prefab);

    expect(blue.textdraws.map(({ color }) => color)).toEqual([0x0000FFFF, 0x000080FF, 0x000000FF]);
    expect(green.textdraws.map(({ color }) => color)).toEqual([0x00FF00FF, 0x008000FF, 0x000000FF]);
    expect(green.textdraws.every(({ own }) => own === undefined)).toBe(true);
  });

  it("should be written and read with the copy", () => {
    const given = act(SHOP, document => give(document, "Card2", "corner", 6));

    expect(parseDocument(serializeDocument(given))).toEqual([null, given]);
  });
});

describe("what is changed on a copy that takes a setting", () => {
  it("should be what the copy has for the setting where it is all that takes it", () => {
    const typed = act(SHOP, document => edit(document, "name2", { text: "Rifle" }));

    expect(givenOf(typed, "Card2", "name")).toBe("Rifle");
    expect(find(typed, "name2")).not.toHaveProperty("own");
    expect(listChanges(typed, "Card2")).toEqual([{ kind: ECopyChange.SETTING, setting: "name" }]);
  });

  it("should be by hand where the rest that takes it was left, and be what the setting is where all was given the same", () => {
    const one = act(SHOP, document => edit(document, "price2", { color: 5 }));
    const all = act(SHOP, document => ["price2", "bar_fill2", "button_fill2"].reduce((next, id) => edit(next, id, { color: 5 }), document));
    const rest = act(one, document => ["bar_fill2", "button_fill2"].reduce((next, id) => edit(next, id, { color: 6 }), document));

    expect(find(one, "price2").own).toEqual(["color"]);
    expect(copyOf(one, "Card2")).not.toHaveProperty("values");
    expect(givenOf(all, "Card2", "accent")).toBe(5);
    expect(all.textdraws.every(({ own }) => own === undefined)).toBe(true);
    expect([givenOf(rest, "Card2", "accent"), find(rest, "price2").color]).toEqual([6, 5]);
  });

  it("should stay by hand as the setting changes", () => {
    const one = act(SHOP, document => edit(document, "price2", { color: 5 }));
    const red = act(one, document => give(document, "Card2", "accent", 7));

    expect([find(red, "price2").color, find(red, "button_fill2").color]).toEqual([5, 7]);
  });

  it("should be that a part was taken out as well where the prefab itself has none such, as a corner that is round on the copy alone", () => {
    const round = act(SHOP, document => give(document, "Card2", "corner", 6));
    const cut = act(round, document => settleGroups({ ...document, textdraws: document.textdraws.filter(({ name }) => name !== "button_top_left") }));
    const after = follow(cut, revise(document => edit(document, "price", { text: "$1" })));

    expect(copyOf(cut, "Card2").without).toEqual(["button_top_left"]);
    expect([find(after, "button_top_left"), find(after, "price2").text]).toEqual([undefined, "$1"]);
    expect(copyOf(after, "Card2").without).toEqual(["button_top_left"]);
  });

  it("should be put back with the setting alone, or with everything else", () => {
    const given = act(act(SHOP, document => give(give(document, "Card2", "accent", 7), "Card2", "stock", 10)), document => edit(document, "price2", { text: "$5" }));
    const one = act(given, document => putBack(document, "Card2", CARD, followIn(document), [{ kind: ECopyChange.SETTING, setting: "stock" }]));
    const all = act(given, document => putBack(document, "Card2", CARD, followIn(document), listChanges(document, "Card2")));

    expect(copyOf(one, "Card2").values).toEqual({ accent: 7 });
    expect(find(one, "bar_fill2").textSize).toEqual(find(SHOP, "bar_fill2").textSize);
    expect(find(one, "price2").text).toBe("$5");
    expect(all.textdraws).toEqual(SHOP.textdraws);
    expect(copyOf(all, "Card2")).toEqual(copyOf(SHOP, "Card2"));
  });
});

describe("a larger copy", () => {
  const ROUND: IPrefab = { ...CARD, document: settle(CARD.document, changeSetting(CARD.document, "corner", { given: { value: 6 } })) };
  const SCREEN = put(createDocument({ name: "Shop" }), ROUND);

  it("should have what is ready-made in it as round as it was, and everything else larger", () => {
    const document = settle(SCREEN, scale(SCREEN, "Card", 2), ROUND);

    expect(find(document, "button_top_left").textSize).toEqual(find(SCREEN, "button_top_left").textSize);
    expect(find(document, "button_fill").textSize.y).toBeCloseTo(34, 3);
    expect(find(document, "box").textSize.x - find(document, "box").position.x).toBeCloseTo(180, 3);
    expect(document.textdraws.every(({ own }) => own === undefined)).toBe(true);
    expect(listOther(document, "Card", ROUND)).toEqual([]);
  });

  it("should be as it was once it is as large as before", () => {
    const large = settle(SCREEN, scale(SCREEN, "Card", 2), ROUND);
    const back = settle(large, scale(large, "Card", 0.5), ROUND);

    expect(listOther(back, "Card", ROUND)).toEqual([]);
    expect(find(back, "button_fill").textSize).toEqual(find(SCREEN, "button_fill").textSize);
  });

  it("should be stretched where nobody knows the prefab", () => {
    const document = settle(SCREEN, scale(SCREEN, "Card", 2));

    expect(find(document, "button_top_left").textSize.y).toBeCloseTo(find(SCREEN, "button_top_left").textSize.y * 2, 3);
  });

  it("should be round in a prefab in a prefab as well", () => {
    const inner = put(createDocument({ name: "Shelf" }), ROUND);
    const shelf = createPrefab({ ...inner, groups: [{ id: "shelf", name: "Shelf", group: null }, ...inner.groups.map(group => group.group === null ? { ...group, group: "shelf" } : group)] }, "shelf", { id: "shelf", name: "Shelf", now: 5 });
    const screen = put(createDocument({ name: "x" }), shelf);
    const placed = placePrefab(shelf, { ...copyOf(screen, "Shelf"), scale: { x: 2, y: 2 } }, { nameWithin: nameIn, toPrefab: id => id === "card" ? ROUND : undefined });

    expect(placed.textdraws.find(({ name }) => name === "button_top_left")?.textSize).toEqual(find(SCREEN, "button_top_left").textSize);

    // The prefab in there got a setting since, which makes none of its copies another one, or is another by now, which the copy in there waits for.
    const place = (now: IPrefab): number | undefined => placePrefab(shelf, { ...copyOf(screen, "Shelf"), scale: { x: 2, y: 2 } }, { nameWithin: nameIn, toPrefab: () => now }).textdraws.find(({ name }) => name === "button_top_left")?.textSize.y;

    expect(place({ ...ROUND, version: 2000, shaped: 2000, document: settle(ROUND.document, addSetting(ROUND.document, [onTextDraw("price", "text")], "Price")[0]) })).toBe(find(SCREEN, "button_top_left").textSize.y);
    expect(place({ ...ROUND, version: 2000, shaped: 2000, document: edit(ROUND.document, "price", { text: "$5" }) })).toBeCloseTo(find(SCREEN, "button_top_left").textSize.y * 2, 3);
    expect(placePrefab(shelf, { ...copyOf(screen, "Shelf"), scale: { x: 2, y: 2 } }, {}).textdraws.find(({ name }) => name === "button_top_left")?.textSize.y).toBeCloseTo(find(SCREEN, "button_top_left").textSize.y * 2, 3);
  });
});

describe("a copy that is to follow nothing anymore", () => {
  const unfollow = (document: IDocument, id: string, prefab: IPrefab = CARD): IDocument => settle(document, makeUnique(document, [id], { toPrefab: () => prefab, following: followIn(document) }), prefab);

  it("should have what is ready-made in it be that again, with what the copy had", () => {
    const given = act(SHOP, document => give(give(document, "Card2", "accent", 7), "Card2", "corner", 6));
    const unique = unfollow(given, "Card2");

    expect(unique.groups.find(({ id }) => id === "Card2")).toEqual({ id: "Card2", name: "Card2", group: null });
    expect(pieceOf(unique, "button2")).toMatchObject({ kind: "button", place: { x: 388, y: 257 }, values: { text: "Buy", color: 7, corner: 6 }, without: [], isArranged: false });
    expect(pieceOf(unique, "button2")).not.toHaveProperty("settings");
    expect(unique.textdraws.map(({ own: _own, part: _part, ...rest }) => rest)).toEqual(given.textdraws.map(({ own: _own, part: _part, ...rest }) => rest));
    expect(find(unique, "button_fill2").part).toBe("button_fill");
    expect(unique.textdraws.every(({ own }) => own === undefined)).toBe(true);
  });

  it("should keep the letters of a ring whose words were typed over in the copy, which a ring that says its own has others of", () => {
    const drawn = putPiece(createDocument({ name: "Dial" }), "radial", [100, 100, 60, 60], { dots: 8 });
    const dial: IPrefab = { id: "dial", version: 1, shaped: 1, origin: { x: 100, y: 100 }, document: drawn };
    const screen = put(createDocument({ name: "x" }), dial);
    const typed = settle(screen, edit(screen, "radial_label", { text: "HP" }), dial);
    const unique = unfollow(typed, "Dial", dial);
    const fuller = settle(unique, { ...unique, groups: unique.groups.map(group => group.piece === undefined ? group : { ...group, piece: { ...group.piece, values: { ...group.piece.values, full: 80 } } }) });

    expect(pieceOf(unique, "radial").values).toMatchObject({ "text-kind": "own", "text": "HP" });
    expect(find(unique, "radial_label")).toMatchObject({ font: find(typed, "radial_label").font, letterSize: find(typed, "radial_label").letterSize });
    expect(find(fuller, "radial_label")).toEqual(find(unique, "radial_label"));
  });

  it("should be that wherever the copy stands on the pixels of the screen, with nothing that is drawn another", () => {
    for (const offset of [{ x: 12.5, y: 7.3 }, { x: 97, y: -8 }, { x: 1, y: 1 }]) {
      const moved = act(SHOP, document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name.endsWith("2") ? moveTextDraw(textdraw, offset) : textdraw) }));
      const unique = unfollow(act(moved, document => give(document, "Card2", "corner", 6)), "Card2");

      expect(unique.groups.flatMap(({ id, piece }) => piece === undefined ? [] : [id])).toEqual(["bar2", "button2"]);
      expect(unique.textdraws.every(({ own }) => own === undefined)).toBe(true);
      expect(pieceOf(unique, "button2").place).toEqual({ x: Math.fround(388 + offset.x), y: Math.fround(257 + offset.y) });
    }
  });

  it("should tell what was changed on it by hand from there", () => {
    const changed = act(SHOP, document => settleGroups({
      ...document,
      textdraws: document.textdraws.filter(({ id }) => id !== "button_label2").map(textdraw => textdraw.id === "bar_back2" ? { ...textdraw, color: 3 } : textdraw.id === "button_fill2" ? moveTextDraw(textdraw, { x: 4, y: 0 }) : textdraw),
    }));
    const unique = unfollow(changed, "Card2");

    expect(pieceOf(unique, "button2")).toMatchObject({ place: { x: 392, y: 257 }, without: ["button_label"] });
    expect(pieceOf(unique, "bar2").values.background).toBe(3);
    expect(unique.textdraws.every(({ own }) => own === undefined)).toBe(true);

    const wider = settle(unique, { ...unique, groups: unique.groups.map(group => group.id === "bar2" ? { ...group, piece: { ...group.piece!, values: { ...group.piece!.values, full: 100 } } } : group) });

    expect(find(wider, "bar_fill2").textSize.x).toBeGreaterThan(find(unique, "bar_fill2").textSize.x);
  });

  it("should have what is ready-made in a copy that is in its prefab be that as well, with what each of the two copies had, and come to an end where two are in each other", () => {
    const inner = act(put(createDocument({ name: "Shelf" }), CARD), document => give(give(document, "Card", "accent", 7), "Card", "corner", 6));
    const bare = createPrefab({ ...inner, groups: [{ id: "shelf", name: "Shelf", group: null }, ...inner.groups.map(group => group.group === null ? { ...group, group: "shelf" } : group)] }, "shelf", { id: "shelf", name: "Shelf", now: 5 });
    const shelf = { ...bare, document: act(bare.document, document => addSetting(document, [onTextDraw("button_label", "text")], "Label")[0]) };
    const toPrefab = ({ prefab }: Pick<ICopy, "prefab">): IPrefab => prefab === "shelf" ? shelf : CARD;
    const screen = put(createDocument({ name: "x" }), shelf);
    const given = settle(screen, give(screen, "Shelf", "label", "Sell"), shelf);
    const unique = settle(given, makeUnique(given, ["Shelf"], { toPrefab, following: followIn(given) }));

    expect(unique.groups.flatMap(({ id, piece }) => piece === undefined ? [] : [id])).toEqual(["bar", "button"]);
    expect(pieceOf(unique, "button")).toMatchObject({ values: { text: "Sell", color: 7, corner: 6 }, without: [], isArranged: false });
    expect(unique.textdraws.every(({ own }) => own === undefined)).toBe(true);
    expect(unique.textdraws.map(({ own: _own, part: _part, ...rest }) => rest)).toEqual(given.textdraws.map(({ own: _own, part: _part, ...rest }) => rest));

    const endless = { ...shelf, document: { ...shelf.document, groups: shelf.document.groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, prefab: "shelf" } }) } };

    expect(makeUnique(given, ["Shelf"], { toPrefab: () => endless, following: followIn(given) }).groups.some(({ copy, piece }) => copy !== undefined || piece !== undefined)).toBe(false);
  });

  it("should leave what somebody made a prefab of its own in it a copy of that, which follows nothing else, though it may say still which part it was", () => {
    const sell = createPrefab(SHOP, "button2", { id: "sell", name: "Sell", now: 5 });
    const made = settle(SHOP, becomeCopy(SHOP, "button2", sell));
    const held = { ...made, groups: made.groups.map(group => group.id === "button2" ? { ...group, part: "button" } : group) };
    const unique = unfollow(held, "Card2");

    expect(unique.groups.find(({ id }) => id === "button2")).toEqual({ id: "button2", name: "button2", group: "Card2", copy: copyOf(held, "button2") });
    expect(pieceOf(unique, "bar2").kind).toBe("bar");
    expect(unique.textdraws.filter(({ group }) => group === "button2")).toEqual(held.textdraws.filter(({ group }) => group === "button2"));
    expect(makeUnique(held, ["Card2", "button2"], { toPrefab: ({ prefab }) => prefab === "sell" ? sell : CARD, following: followIn(held) }).groups.find(({ id }) => id === "button2")).toEqual({ id: "button2", name: "button2", group: "Card2" });
  });

  it("should have a plain group where nothing is left of what is ready-made in its prefab, and be settled then", () => {
    const badge = createTextDraw({ id: "badge", name: "badge", group: "button2" });
    const held = act({ ...SHOP, textdraws: [...SHOP.textdraws, badge] }, document => settleGroups({ ...document, textdraws: document.textdraws.filter(({ group, part }) => group !== "button2" || part === undefined) }));
    const unique = unfollow(held, "Card2");

    expect(copyOf(held, "Card2").without).toEqual(["button_fill", "button_label"]);
    expect(unique.groups.find(({ id }) => id === "button2")).toEqual({ id: "button2", name: "button2", group: "Card2" });
    expect(pieceOf(unique, "bar2").kind).toBe("bar");
    expect(settleGroups(unique)).toBe(unique);
  });

  it("should be a plain group where nobody knows its prefab, and where something would look other with that", () => {
    const changed = { ...SHOP, textdraws: SHOP.textdraws.map(textdraw => textdraw.id === "bar_back2" ? { ...textdraw, shadow: 3, own: [EOwnField.SHADOW] } : textdraw) };

    expect(makeUnique(SHOP, ["Card2"]).groups.some(({ piece }) => piece !== undefined)).toBe(false);
    expect(makeUnique(SHOP, ["none"])).toBe(SHOP);
    expect(unfollow(changed, "Card2").textdraws.find(({ id }) => id === "bar_back2")).toMatchObject({ shadow: 3, own: ["shadow"] });
  });
});

describe("a prefab that is made in a prefab", () => {
  it("should have the settings of none, while each text and color in there goes on taking those of the one around it", () => {
    const { document } = CARD;
    const inner = createPrefab(document, "button", { id: "buy", name: "Buy", now: 5 });
    const after = settle(document, becomeCopy(document, "button", inner), inner);
    const red = settle(after, changeSetting(after, "accent", { given: { value: 7 } }), inner);

    expect(inner.document).not.toHaveProperty("settings");
    expect(find(after, "button_fill")).toMatchObject({ own: ["color"], settings: { color: "accent" } });
    expect(after.settings?.map(({ id }) => id)).toEqual(["name", "accent", "stock"]);
    expect([find(red, "button_fill").color, find(red, "price").color]).toEqual([7, 7]);
  });
});

describe("what is made a prefab of its own in a copy", () => {
  const sell = createPrefab(SHOP, "button2", { id: "sell", name: "Sell", now: 5 });
  const made = settle(SHOP, becomeCopy(SHOP, "button2", sell));
  const inside = (document: IDocument): IDocument["textdraws"] => document.textdraws.filter(({ group }) => group === "button2");
  const dearer = revise(document => edit(document, "price", { text: "$9" }));

  it("should be no part of that copy anymore, and stay whatever that follows", () => {
    const followed = follow(made, dearer);
    const without = follow(made, revise(document => settleGroups({ ...document, textdraws: document.textdraws.filter(({ group }) => group !== "button") })));

    expect(made.groups.find(({ id }) => id === "button2")).not.toHaveProperty("part");
    expect(find(followed, "price2").text).toBe("$9");
    expect(inside(made)).toHaveLength(2);

    for (const after of [followed, without]) {
      expect(inside(after)).toEqual(inside(made));
      expect(after.groups.find(({ id }) => id === "button2")).toEqual(made.groups.find(({ id }) => id === "button2"));
    }
  });

  it("should stay where the copy was arranged as well, and where an earlier version left it a part", () => {
    for (const isArranged of [false, true]) {
      const before = { ...made, groups: made.groups.map(group => group.id === "button2" ? { ...group, part: "button" } : group.id === "Card2" ? { ...group, copy: { ...group.copy!, isArranged } } : group) };
      const followed = follow(before, dearer);

      expect(find(followed, "price2").text).toBe("$9");
      expect(inside(followed)).toEqual(inside(made));
      expect(followed.groups.find(({ id }) => id === "button2")).toEqual(made.groups.find(({ id }) => id === "button2"));
    }
  });

  it("should stand beside what is put back there from the prefab of the copy", () => {
    const back = settle(made, putBack(made, "Card2", CARD, followIn(made), listChanges(made, "Card2")));

    expect(listChanges(back, "Card2")).toEqual([]);
    expect(inside(back)).toEqual(inside(made));
    expect(back.groups.filter(({ group }) => group === "Card2").map(({ id, part }) => [id, part])).toEqual([["bar2", "bar"], ["button2", undefined], ["button3", "button"]]);
    expect(back.textdraws.filter(({ group }) => group === "button3").map(({ part }) => part)).toEqual(["button_fill", "button_label"]);
  });
});

describe("copies that are changed by chance", () => {
  it("should have everything as the prefab with what they were given, but for what is their own", () => {
    let state = 7;
    const below = (limit: number): number => {
      state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;

      return Math.floor(state / 2_147_483_648 * limit);
    };
    let [document, prefab] = [put(createDocument({ name: "Shop", textdraws: [createTextDraw({ id: "x", name: "x" })] }), CARD), CARD];

    for (let step = 0; step < 400; step++) {
      const parts = [...readParts(document).get("Card")?.textdraws.values() ?? []];
      const target = parts[below(parts.length)]!;

      switch (below(8)) {
        case 0: document = settle(document, give(document, "Card", "accent", below(3) === 0 ? null : below(5)), prefab);
          break;

        case 1: document = settle(document, give(document, "Card", "stock", below(3) === 0 ? null : below(101)), prefab);
          break;

        case 2: document = settle(document, give(document, "Card", "corner", below(3) === 0 ? null : below(12)), prefab);
          break;

        case 3: document = settle(document, edit(document, target.id, { color: below(5) }), prefab);
          break;

        case 4: document = settle(document, { ...document, textdraws: document.textdraws.map(textdraw => parts.includes(textdraw) ? shiftPart(textdraw, { x: 3, y: -2 }) : textdraw) }, prefab);
          break;

        case 5: document = settle(document, putBack(document, "Card", prefab, followIn(document), listChanges(document, "Card").filter(() => below(2) === 0)), prefab);
          break;

        case 6: {
          const before = prefab;
          const changed = [(now: IDocument) => changeSetting(now, "stock", { given: { value: below(101) } }), (now: IDocument) => changeSetting(now, "corner", { given: { value: below(12) } }), (now: IDocument) => edit(now, "price", { color: below(5) }), (now: IDocument) => edit(now, "box", { boxColor: below(5) })][below(4)]!;

          prefab = { ...before, document: settle(before.document, changed(before.document)), version: before.version + 1, shaped: before.version + 1 };
          document = settle(document, updateCopies(document, prefab, followIn(document)), prefab);
          break;
        }

        default: document = settle(document, scale(document, "Card", [0.5, 2, 1][below(3)]!), prefab);
      }

      expect(listOther(document, "Card", prefab), `step ${step}`).toEqual([]);
    }
  });
});

describe("where the groups of a copy stand", () => {
  it("should go along with what is put elsewhere", () => {
    expect(shiftCopies(SHOP.groups, { x: 5, y: 5 }).find(({ id }) => id === "Card2")?.copy?.place).toEqual({ x: 385, y: 173 });
  });
});
