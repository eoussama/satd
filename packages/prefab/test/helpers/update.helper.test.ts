import type { IDocument, ITextDraw } from "@satd/model";

import type { IPrefab } from "../../src/index.ts";

import { createTextDraw, EMemberKind, moveTextDraw, toMembers, withMembers } from "@satd/model";
import { describe, expect, it, vi } from "vitest";

import { createUnlikeList, followPrefab, isAhead, isBehind, scaleNumbers, trackCopies, updateCopies } from "../../src/index.ts";
import { BUTTON, draw, edit, hold, listUnlike, nameIn, put, revise, tell } from "../fixtures/prefab.fixture.ts";



const SCREEN = put(draw({ id: "a", name: "a" }), BUTTON, { x: 10, y: 5 });

/**
 * @description
 * Bring every copy of a document to a prefab
 *
 * @param document - The document
 * @param prefab - The prefab
 * @returns The document
 */
function follow(document: IDocument, prefab: IPrefab): IDocument {
  return updateCopies(document, prefab, nameIn(document));
}

/**
 * @description
 * Find a TextDraw of a document
 *
 * @param document - The document
 * @param id - Its id
 * @returns The TextDraw
 */
function find(document: IDocument, id: string): ITextDraw {
  return document.textdraws.find(textdraw => textdraw.id === id)!;
}

/**
 * @description
 * Put something into a group of a document
 *
 * @param document - The document
 * @param group - The id of the group
 * @param id - What the new TextDraw goes by
 * @param index - How much of what is right in the group is under it
 * @returns The document
 */
function putInto(document: IDocument, group: string, id: string, index: number): IDocument {
  const [added] = toMembers({ groups: [], textdraws: [createTextDraw({ id, name: id })] });
  const change = (members: ReturnType<typeof toMembers>): ReturnType<typeof toMembers> => members.map(member => member.kind === EMemberKind.TEXTDRAW ? member : { ...member, members: member.group.id === group ? member.members.toSpliced(index, 0, added!) : change(member.members) });

  return withMembers(document, change(toMembers(document)));
}

describe("a copy that follows its prefab", () => {
  it("should be as the prefab is where it stands, and know the version", () => {
    const next = revise(BUTTON, document => edit(document, "label", { color: 5, position: { x: 112, y: 210 } }));
    const followed = follow(SCREEN, next);

    expect(find(followed, "label")).toMatchObject({ color: 5, position: { x: 122, y: 215 } });
    expect(find(followed, "back")).toBe(find(SCREEN, "back"));
    expect(followed.groups.find(({ id }) => id === "Button")?.copy).toMatchObject({ version: next.version, place: { x: 110, y: 205 } });
    expect(isBehind(followed.groups[0]!.copy!, next)).toBe(false);
  });

  it("should keep what is its own, and follow with everything else", () => {
    const own = trackCopies(SCREEN, edit(SCREEN, "label", { text: "Buy" }));
    const followed = follow(own, revise(BUTTON, document => edit(document, "label", { text: "Press", color: 5 })));

    expect(find(followed, "label")).toMatchObject({ text: "Buy", color: 5, own: ["text"] });
  });

  it("should have a box as wide as the prefab where only its place is its own, and as wide as its own where only its size is", () => {
    const moved = trackCopies(SCREEN, { ...SCREEN, textdraws: SCREEN.textdraws.map(textdraw => textdraw.id === "back" ? moveTextDraw(textdraw, { x: 20, y: 0 }) : textdraw) });
    const wider = revise(BUTTON, document => edit(document, "back", { textSize: { x: 190, y: 0 } }));

    expect(find(moved, "back")).toMatchObject({ own: ["position"], position: { x: 130 }, textSize: { x: 210 } });
    expect(find(follow(moved, wider), "back")).toMatchObject({ position: { x: 130 }, textSize: { x: 220 } });

    const sized = trackCopies(SCREEN, edit(SCREEN, "back", { textSize: { x: 300, y: 0 } }));
    const elsewhere = revise(BUTTON, document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "back" ? moveTextDraw(textdraw, { x: -10, y: 0 }) : textdraw) }));

    expect(find(sized, "back")).toMatchObject({ own: ["textSize"], position: { x: 110 }, textSize: { x: 300 } });
    expect(find(follow(sized, elsewhere), "back")).toMatchObject({ position: { x: 100 }, textSize: { x: 290 } });
  });

  it("should end its lines where the prefab does as a text is moved there and the place they end at is not, as when only one of the two is typed over", () => {
    const next = revise(BUTTON, document => edit(document, "back", { position: { x: 104, y: 200 } }));

    expect(find(follow(SCREEN, next), "back")).toMatchObject({ position: { x: 114, y: 205 }, textSize: { x: 190, y: 0 } });
  });

  it("should have what came in, under a name that is free, and lose what is gone", () => {
    const next = revise(BUTTON, document => draw(...document.textdraws.filter(({ id }) => id === "back"), { id: "a", name: "a", position: { x: 105, y: 201 } }, hold("rest", { id: "price", name: "price" })));
    const followed = follow(SCREEN, next);

    expect(tell(followed)).toBe("a Button(back a2 rest(price))");
    expect(find(followed, "a2")).toMatchObject({ part: "a", position: { x: 115, y: 206 } });
    expect(followed.groups.at(-1)).toMatchObject({ name: "rest", part: "rest" });
  });

  it("should leave out what was taken out of it, and forget that of what is gone", () => {
    const without = trackCopies(SCREEN, withMembers(SCREEN, toMembers({ ...SCREEN, textdraws: SCREEN.textdraws.filter(({ id }) => id !== "label" && id !== "icon") })));
    const next = revise(BUTTON, document => ({ ...edit(document, "back", { color: 5 }), textdraws: edit(document, "back", { color: 5 }).textdraws.filter(({ id }) => id !== "icon") }));
    const followed = follow(without, next);

    expect(tell(followed)).toBe("a Button(back)");
    expect(followed.groups[0]?.copy?.without).toEqual(["label"]);
  });

  it("should have its parts in the order of the prefab, and what was put into it over what it stood over", () => {
    const extra = putInto(putInto(putInto(SCREEN, "Button", "x", 0), "Button", "y", 2), "art", "z", 1);

    expect(tell(extra)).toBe("a Button(x back y label art(icon z))");

    const next = revise(BUTTON, ({ textdraws: [back, label, icon], ...document }) => ({ ...document, textdraws: [label!, back!, icon!] }));

    expect(tell(follow(trackCopies(SCREEN, extra), next))).toBe("a Button(x label back y art(icon z))");

    const loose = revise(BUTTON, document => ({ ...document, groups: [], textdraws: document.textdraws.map(textdraw => ({ ...textdraw, group: null })) }));

    expect(tell(follow(trackCopies(SCREEN, extra), loose))).toBe("a Button(x back y label z icon)");
  });

  it("should keep a group of it in which nothing is left but what was put into it", () => {
    const extra = putInto(SCREEN, "art", "z", 1);
    const without = trackCopies(extra, withMembers(extra, toMembers({ ...extra, textdraws: extra.textdraws.filter(({ id }) => id !== "icon") })));

    expect(tell(without)).toBe("a Button(back label art(z))");
    expect(tell(follow(without, revise(BUTTON, document => edit(document, "label", { color: 5 }))))).toBe("a Button(back label art(z))");
  });

  it("should stay arranged where it was, with what came in over what the prefab draws before it", () => {
    const [a, back, label, icon] = SCREEN.textdraws as [ITextDraw, ITextDraw, ITextDraw, ITextDraw];
    const arranged = trackCopies(SCREEN, withMembers(SCREEN, toMembers({ ...SCREEN, textdraws: [a, icon, label, back] })));

    expect(tell(arranged)).toBe("a Button(art(icon) label back)");

    const next = revise(BUTTON, document => draw({ id: "under", name: "under" }, ...document.textdraws.slice(0, 1), { id: "price", name: "price" }, hold("art", ...document.textdraws.slice(2), { id: "star", name: "star" })));

    expect(tell(follow(arranged, next))).toBe("a Button(under art(icon star) back price)");
  });

  it("should be as many times as large as the prefab as it was, scaled by whoever knows how", () => {
    const larger = { ...SCREEN, groups: SCREEN.groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, scale: { x: 2, y: 0.5 } } }) };
    const next = revise(BUTTON, document => edit(document, "label", { position: { x: 120, y: 210 } }));

    expect(find(follow(larger, next), "label")).toMatchObject({ position: { x: 150, y: 210 }, letterSize: { x: Math.fround(0.96), y: Math.fround(0.56) } });
    expect(find(follow(larger, next), "back")).toMatchObject({ position: { x: 110, y: 205 }, textSize: { x: 270, y: 0 } });

    const scale = vi.fn((textdraws: ReadonlyArray<ITextDraw>) => textdraws);

    updateCopies(larger, next, { ...nameIn(larger), scale });

    expect(scale).toHaveBeenCalledWith(next.document.textdraws, { x: { from: 100, to: 110, factor: 2 }, y: { from: 200, to: 205, factor: 0.5 } });
  });

  it("should not be laid out again where the prefab changed in nothing but looks, down to numbers that were worked out otherwise", () => {
    const larger = edit({ ...SCREEN, groups: SCREEN.groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, scale: { x: 2, y: 2 } } }) }, "label", { position: { x: 131.7, y: 213 } });
    const next = { ...BUTTON, document: edit(BUTTON.document, "label", { color: 5 }), version: 2000 };

    expect(find(follow(larger, next), "label")).toMatchObject({ color: 5, position: { x: 131.7, y: 213 } });
  });

  it("should be left alone where it is not behind, where it is of another prefab, and while there is nothing in the prefab", () => {
    expect(follow(SCREEN, BUTTON)).toBe(SCREEN);
    expect(follow(SCREEN, revise({ ...BUTTON, id: "b2" }, document => edit(document, "label", { color: 5 })))).toBe(SCREEN);
    expect(follow(SCREEN, revise(BUTTON, () => draw()))).toBe(SCREEN);
    expect(isBehind(SCREEN.groups[0]!.copy!, revise(BUTTON, () => draw()))).toBe(false);
  });

  it("should be told from those of a newer version than the one that is known, which are left as they are", () => {
    const newer = follow(SCREEN, revise(BUTTON, document => edit(document, "label", { color: 5 })));

    expect([SCREEN, newer].map(({ groups: [group] }) => isAhead(group!.copy!, BUTTON))).toEqual([false, true]);
    expect(follow(newer, BUTTON)).toBe(newer);
  });

  it("should be other than its prefab only where following it would change something, whatever the versions of the two say", () => {
    const [older, newer] = [500, 2000].map(version => ({ ...BUTTON, version, shaped: version })) as [IPrefab, IPrefab];
    const own = trackCopies(SCREEN, withMembers(edit(SCREEN, "label", { text: "Buy", position: { x: 130, y: 209 } }), toMembers({ ...edit(SCREEN, "label", { text: "Buy", position: { x: 130, y: 209 } }), textdraws: edit(SCREEN, "label", { text: "Buy", position: { x: 130, y: 209 } }).textdraws.filter(({ id }) => id !== "icon") })));
    const list = (document: IDocument, prefab: IPrefab): Array<string> => [...listUnlike(document, prefab)];

    expect([older, BUTTON, newer].flatMap(prefab => [list(SCREEN, prefab), list(own, prefab)])).toEqual(Array.from({ length: 6 }, () => []));

    for (const prefab of [older, newer]) {
      const change = (document: IDocument): IPrefab => ({ ...prefab, document });
      const { document } = prefab;

      expect(list(SCREEN, change(edit(document, "label", { color: 5 })))).toEqual(["Button"]);
      expect(list(SCREEN, change(edit(document, "label", { position: { x: 111, y: 204 } })))).toEqual(["Button"]);
      expect(list(SCREEN, change({ ...document, textdraws: document.textdraws.slice(1) }))).toEqual(["Button"]);
      expect(list(SCREEN, change({ ...document, textdraws: document.textdraws.toReversed() }))).toEqual(["Button"]);
      expect(list(SCREEN, change({ ...document, groups: [], textdraws: document.textdraws.map(textdraw => ({ ...textdraw, group: null })) }))).toEqual(["Button"]);
      // What is its own does not follow, and its name is nothing a copy follows.
      expect(list(own, change(edit({ ...document, name: "Other" }, "label", { text: "Press" })))).toEqual([]);
      expect(list(own, change(edit(document, "icon", { color: 5 })))).toEqual([]);
      // One that takes out what the prefab no longer has says so for nothing.
      expect(list(own, change({ ...document, textdraws: document.textdraws.filter(({ id }) => id !== "icon") }))).toEqual(["Button"]);
    }
  });

  it("should be told apart from the others, and one of another prefab not be looked at", () => {
    const two = put(follow(SCREEN, revise(BUTTON, document => edit(document, "label", { color: 5 }))), BUTTON);

    expect([...listUnlike(two, revise(BUTTON, document => edit(document, "label", { color: 5 })))]).toEqual(["Button2"]);
    expect([...listUnlike(SCREEN, { ...BUTTON, id: "b2", version: 2000 })]).toEqual([]);
  });

  it("should be looked at once, and again only as something in it is another", () => {
    const scaled = (document: IDocument): IDocument => ({ ...document, groups: document.groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, scale: { x: 2, y: 2 } } }) });
    const [first, second] = [1000, 1001].map(version => ({ ...BUTTON, version, shaped: version })) as [IPrefab, IPrefab];
    const two = scaled(put(SCREEN, first, { x: 0, y: 100 }));
    const document = followPrefab(two, first, nameIn(two), copy => copy, () => true);
    const scale = vi.fn(scaleNumbers);
    const list = createUnlikeList(second, { scale });
    const recolored = edit(document, "label2", { color: 5 });

    expect([...list(document)]).toEqual([]);
    expect(scale).toHaveBeenCalledTimes(2);

    // A change of one of them, one of what is in none, and going back to what was there.
    expect([...list(recolored)]).toEqual(["Button2"]);
    expect(scale).toHaveBeenCalledTimes(3);
    expect([...list({ ...document, name: "Other" })]).toEqual([]);
    expect([...list(document)]).toEqual([]);
    expect([...list(recolored)]).toEqual(["Button2"]);
    expect(scale.mock.calls.length).toBeLessThanOrEqual(4);

    // What stands elsewhere in one is seen, though each thing in it is the one it was.
    expect([...list({ ...document, textdraws: document.textdraws.map((textdraw, index, all) => index === 1 || index === 2 ? all[3 - index]! : textdraw) })]).toEqual(["Button"]);
  });

  it("should be the ones that are meant alone", () => {
    const two = put(SCREEN, BUTTON);
    const followed = updateCopies(two, revise(BUTTON, document => edit(document, "label", { color: 5 })), nameIn(two), (_, id) => id === "Button2");

    expect(followed.textdraws.map(({ color, id }) => color === 5 ? id : "")).toEqual(["", "", "", "", "", "label2", ""]);
  });

  it("should follow in the prefab another one is in, as on any screen, and where it was put into a copy of another", () => {
    const card: IPrefab = { ...BUTTON, id: "card", document: put(draw(), BUTTON) };
    const page = put(draw(), card);
    const both = put(page, BUTTON);
    const nested: IDocument = { ...both, groups: both.groups.map(group => group.copy?.prefab === "b1" ? { ...group, group: page.groups[0]!.id } : group) };
    const next = revise(BUTTON, document => edit(document, "label", { color: 5 }));

    expect(find(follow(card.document, next), "label").color).toBe(5);
    // What is in a copy of the card follows the card alone.
    expect(follow(page, next)).toBe(page);
    expect(follow(nested, next).textdraws.filter(({ color }) => color === 5)).toHaveLength(1);
  });
});
