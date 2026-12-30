import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { editNest, nest } from "../../test/groups.ts";
import { filterUnits, findHeld, getSelectedGroup, getSelectedUnits, isSameUnit, partByUnit, readUnitText, selectUnits, toGroupUnit, toPicked, toSelected, toTextDrawUnit, toUnits, toUnitText } from "./unit.helper.ts";



const DOCUMENT = nest("a", { Card: ["b", { Buttons: ["c", "d"] }] }, "e");

describe("what is selected, thing by thing", () => {
  it("should be told by what each is and by its id, which a group and a TextDraw can share", () => {
    expect(isSameUnit(toGroupUnit("x"), toGroupUnit("x"))).toBe(true);
    expect(isSameUnit(toGroupUnit("x"), toTextDrawUnit("x"))).toBe(false);
    expect(isSameUnit(null, toGroupUnit(""))).toBe(false);
    expect(isSameUnit(null, null)).toBe(true);
  });

  it.each([toGroupUnit("Group 1"), toTextDrawUnit("a b"), toGroupUnit(""), toTextDrawUnit("group x"), toTextDrawUnit("")])("should be written as one text and read back: %j", (unit) => {
    expect(readUnitText(toUnitText(unit))).toEqual(unit);
  });

  it("should hold what is in a group that is selected as one with that group, at any depth", () => {
    expect([...findHeld(DOCUMENT, ["Card"])]).toEqual([["b", "Card"], ["c", "Card"], ["d", "Card"]]);
    expect([...findHeld(DOCUMENT, ["Buttons"])]).toEqual([["c", "Buttons"], ["d", "Buttons"]]);
    expect(findHeld(DOCUMENT, []).size).toBe(0);
  });

  it("should list a group once, where the first of it was selected", () => {
    expect(toUnits(DOCUMENT, { selection: ["e", "b", "c", "d", "a"], selectedGroups: ["Card"] })).toEqual([toTextDrawUnit("e"), toGroupUnit("Card"), toTextDrawUnit("a")]);
    expect(toUnits(DOCUMENT, { selection: ["c", "d"], selectedGroups: [] })).toEqual([toTextDrawUnit("c"), toTextDrawUnit("d")]);
  });

  it("should be selected with all that is in each group, and be the same things then", () => {
    const units = [toTextDrawUnit("e"), toGroupUnit("Card")];
    const selected = toSelected(DOCUMENT, units);

    expect(selected).toEqual({ selection: ["e", "b", "c", "d"], selectedGroups: ["Card"] });
    expect(toUnits(DOCUMENT, selected)).toEqual(units);
    expect(toPicked(units)).toEqual({ groups: ["Card"], textdraws: ["e"] });
  });

  it("should be left out where none of it is meant", () => {
    const units = [toTextDrawUnit("a"), toGroupUnit("Card"), toTextDrawUnit("e")];

    expect(filterUnits(DOCUMENT, units, id => id === "d")).toEqual([toGroupUnit("Card")]);
    expect(filterUnits(DOCUMENT, units, id => id === "a" || id === "e")).toEqual([toTextDrawUnit("a"), toTextDrawUnit("e")]);
    expect(filterUnits(DOCUMENT, units, () => false)).toEqual([]);
  });

  it("should hold for a group nobody named, whose id is empty", () => {
    const groups = [{ id: "", name: "", group: null }];
    const document = { ...DOCUMENT, groups, textdraws: DOCUMENT.textdraws.map(textdraw => ({ ...textdraw, group: textdraw.id < "c" ? "" : null })) };

    expect(toSelected(document, [toGroupUnit("")])).toEqual({ selection: ["a", "b"], selectedGroups: [""] });
    expect(toUnits(document, { selection: ["a", "b", "c"], selectedGroups: [""] })).toEqual([toGroupUnit(""), toTextDrawUnit("c")]);
  });
});

describe("what is selected in the document that is edited", () => {
  it("should be the very same list until something else is selected, whatever else changes", () => {
    editNest("a", { Card: ["b", "c"] });
    selectUnits([toGroupUnit("Card")]);

    const units = getSelectedUnits();

    expect(units).toEqual([toGroupUnit("Card")]);

    useDocumentStore.getState().change("Rename", document => ({ ...document, name: "Other" }));

    expect(getSelectedUnits()).toBe(units);

    selectUnits([toTextDrawUnit("b")]);

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("b")]);
  });

  it("should be a group while it is selected as one and alone", () => {
    editNest("a", { Card: ["b", "c"] });
    selectUnits([toGroupUnit("Card")]);

    expect(getSelectedGroup()?.name).toBe("Card");

    selectUnits([toGroupUnit("Card"), toTextDrawUnit("a")]);

    expect(getSelectedGroup()).toBeNull();

    selectUnits([toTextDrawUnit("b"), toTextDrawUnit("c")]);

    expect(getSelectedGroup()).toBeNull();
  });

  it("should part TextDraws into those of each group that is selected as one, and the others each by itself", () => {
    const { textdraws } = editNest("a", { Card: ["b", { Buttons: ["c"] }] }, { Other: ["d", "e"] });

    selectUnits([toGroupUnit("Card"), toTextDrawUnit("a"), toTextDrawUnit("d"), toTextDrawUnit("e")]);

    expect(partByUnit(textdraws).map(part => part.map(({ id }) => id))).toEqual([["a"], ["b", "c"], ["d"], ["e"]]);
  });
});
