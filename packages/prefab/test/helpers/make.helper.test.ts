import { readDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { becomeCopy, createCopyContent, createPrefab, dropCopies, listCopies, makeUnique, readParts } from "../../src/index.ts";
import { BUTTON, draw, hold, put, tell } from "../fixtures/prefab.fixture.ts";



describe("making a prefab of a group", () => {
  const screen = draw({ id: "a", name: "a" }, hold("button", { id: "back", name: "back", position: { x: 100, y: 200 } }, hold("art", { id: "icon", name: "icon", position: { x: 90, y: 210 } })), { id: "b", name: "b" });

  it("should have what is in the group, where it stands and under its names, and leave the document alone", () => {
    const prefab = createPrefab(screen, "button", { id: "p", name: "Button", now: 5 });

    expect(tell(prefab.document)).toBe("back art(icon)");
    expect(prefab.document.name).toBe("Button");
    expect(prefab).toMatchObject({ id: "p", version: 5, shaped: 5, origin: { x: 90, y: 200 } });
    expect(tell(screen)).toBe("a button(back art(icon)) b");
  });

  it("should be empty of a group there is none of", () => {
    expect(createPrefab(screen, "gone", { id: "p", name: "Button", now: 5 })).toMatchObject({ document: { textdraws: [] }, origin: { x: 0, y: 0 } });
  });

  it("should have the group be its first copy, with nothing that is drawn changed", () => {
    const prefab = createPrefab(screen, "button", { id: "p", name: "Button", now: 5 });
    const copied = becomeCopy(screen, "button", prefab);

    expect(copied.groups).toEqual([
      { id: "button", name: "button", group: null, copy: { prefab: "p", name: "Button", version: 5, place: { x: 90, y: 200 }, scale: { x: 1, y: 1 }, without: [], isArranged: false } },
      { id: "art", name: "art", group: "button", part: "art" },
    ]);
    expect(copied.textdraws.map(({ part }) => part)).toEqual([undefined, "back", "icon", undefined]);
    expect(copied.textdraws.map(({ part, ...textdraw }) => textdraw)).toEqual(screen.textdraws);
  });

  it("should leave no copy around it that has nothing of its own prefab anymore, as the document is once it is read again", () => {
    const nested = draw(hold("card", hold("button", { id: "back", name: "back" })));
    const card = becomeCopy(nested, "card", createPrefab(nested, "card", { id: "c", name: "Card", now: 1 }));
    const copied = becomeCopy(card, "button", createPrefab(card, "button", { id: "p", name: "Button", now: 2 }));

    expect(listCopies(copied).map(({ id }) => id)).toEqual(["button"]);
    expect(copied.groups[0]).toEqual({ id: "card", name: "card", group: null });
    expect(readDocument(copied)).toEqual([null, copied]);
  });
});

describe("a new copy of a prefab", () => {
  it("should be a group called as the prefab is, with every TextDraw and group of it as a part", () => {
    const { groups, textdraws } = createCopyContent(BUTTON);

    expect(groups.map(({ group, name, part }) => [name, group, part])).toEqual([["Button", null, undefined], ["art", "b1", "art"]]);
    expect(textdraws.map(({ group, part }) => [part, group])).toEqual([["back", "b1"], ["label", "b1"], ["icon", "art"]]);
  });

  it("should be told from a group in the prefab that has its id", () => {
    const { groups } = createCopyContent(createPrefab(draw(hold("x", hold("b1", { id: "a", name: "a" }))), "x", { id: "b1", name: "Odd", now: 1 }));

    expect(groups.map(({ group, id }) => [id, group])).toEqual([["b1_", null], ["b1", "b1_"]]);
  });

  it("should be nothing of a prefab with nothing in it", () => {
    expect(createCopyContent({ ...BUTTON, document: draw() })).toEqual({ groups: [], textdraws: [], palettes: [] });
  });
});

describe("a prefab with a copy of another in it", () => {
  const screen = put(draw(), BUTTON);
  const card = createPrefab({ ...screen, groups: [{ id: "card", name: "card", group: null }, ...screen.groups.map(group => group.group === null ? { ...group, group: "card" } : group)] }, "card", { id: "c1", name: "Card", now: 1 });

  it("should have it as a copy, which follows the other one there", () => {
    expect(tell(card.document)).toBe("Button(back label art(icon))");
    expect(listCopies(card.document, "b1")).toHaveLength(1);
    expect([...readParts(card.document).get("Button")!.textdraws.keys()]).toEqual(["back", "label", "icon"]);
  });

  it("should have its own copies follow it alone, with the other as a plain group in them", () => {
    const { groups, textdraws } = createCopyContent(card);

    expect(groups.map(({ copy, part }) => [copy?.prefab, part])).toEqual([["c1", undefined], [undefined, "Button"], [undefined, "art"]]);
    expect(textdraws.map(({ part }) => part)).toEqual(["back", "label", "icon"]);
  });
});

describe("making copies unique", () => {
  const screen = put(put(draw({ id: "a", name: "a" }), BUTTON), BUTTON);

  it("should leave plain groups that follow nothing, with everything as it is", () => {
    const unique = makeUnique(screen, ["Button"]);

    expect(listCopies(unique).map(({ id }) => id)).toEqual(["Button2"]);
    expect(unique.groups[0]).toEqual({ id: "Button", name: "Button", group: null });
    expect(unique.textdraws.map(({ part }) => part)).toEqual([undefined, undefined, undefined, undefined, "back", "label", "icon"]);
    expect(tell(unique)).toBe(tell(screen));
  });

  it("should change nothing where there is no such copy", () => {
    expect(makeUnique(screen, ["gone"])).toBe(screen);
    expect(dropCopies(screen, ({ prefab }) => prefab === "other")).toBe(screen);
  });

  it("should leave a copy that was put into another one a copy, whichever of the two follows nothing", () => {
    const nested = { ...screen, groups: screen.groups.map(group => group.id === "Button2" ? { ...group, group: "Button" } : group) };

    expect(readParts(makeUnique(nested, ["Button"])).get("Button2")?.textdraws.size).toBe(3);
    // What was in the inner one is no part of the outer one, which has parts of the same names.
    expect(readParts(makeUnique(nested, ["Button2"])).get("Button")?.textdraws.get("label")?.id).toBe("label");
    expect(makeUnique(nested, ["Button2"]).textdraws.filter(({ part }) => part !== undefined)).toHaveLength(3);
  });
});
