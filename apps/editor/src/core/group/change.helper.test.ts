import { undoLabel } from "@satd/history";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { editNest, toNest } from "../../test/groups.ts";
import { toGroupRowKey } from "../layers/rows.helper.ts";
import { canGroupSelection, giveGroupName, groupSelection, isSelectionInGroup, selectAround, selectInside, ungroupSelection } from "./change.helper.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toTextDrawUnit } from "./unit.helper.ts";



/**
 * @description
 * Count the steps that can be undone
 *
 * @returns How many there are
 */
function steps(): number {
  return useDocumentStore.getState().history.past.length;
}

describe("grouping what is selected", () => {
  beforeEach(() => {
    editNest("a", "b", { Card: ["c", "d"] }, "e");
  });

  it("should hold it together where the topmost stood, select the group, and be one step", () => {
    selectUnits([toTextDrawUnit("a"), toTextDrawUnit("e")]);

    expect(canGroupSelection()).toBe(true);

    groupSelection();

    expect(toNest()).toEqual(["b", { Card: ["c", "d"] }, { "Group 1": ["a", "e"] }]);
    expect(getSelectedUnits()).toEqual([toGroupUnit("Group 1")]);
    expect([steps(), undoLabel(useDocumentStore.getState().history)]).toEqual([1, "Group"]);

    useDocumentStore.getState().undo();

    expect(toNest()).toEqual(["a", "b", { Card: ["c", "d"] }, "e"]);
    expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toTextDrawUnit("e")]);
  });

  it("should nest a group that is selected as one", () => {
    selectUnits([toGroupUnit("Card"), toTextDrawUnit("b")]);
    groupSelection();

    expect(toNest()).toEqual(["a", { "Group 1": ["b", { Card: ["c", "d"] }] }, "e"]);
  });

  it("should not be possible with nothing selected", () => {
    selectUnits([]);

    expect(canGroupSelection()).toBe(false);
  });
});

describe("taking groups apart", () => {
  it("should leave what is in them where it is, the groups in them whole, and select it all with what else was", () => {
    const { textdraws } = editNest({ Card: ["a", { Buttons: ["b", "c"] }] }, "d", "e");

    selectUnits([toGroupUnit("Card"), toTextDrawUnit("d")]);
    ungroupSelection();

    expect(toNest()).toEqual(["a", { Buttons: ["b", "c"] }, "d", "e"]);
    expect(useDocumentStore.getState().history.present.state.textdraws.map(({ id, position }) => [id, position])).toEqual(textdraws.map(({ id, position }) => [id, position]));
    expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toGroupUnit("Buttons"), toTextDrawUnit("d")]);
    expect([steps(), undoLabel(useDocumentStore.getState().history)]).toEqual([1, "Ungroup"]);

    useDocumentStore.getState().undo();

    expect(getSelectedUnits()).toEqual([toGroupUnit("Card"), toTextDrawUnit("d")]);
  });
});

describe("going in and out with the keyboard", () => {
  beforeEach(() => {
    editNest("a", { Card: ["b", { Buttons: ["c", "d"] }] });
  });

  it("should select what is right in a group, and with that the groups in it", () => {
    selectUnits([toGroupUnit("Card"), toTextDrawUnit("a")]);
    selectInside();

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("b"), toGroupUnit("Buttons")]);
    expect(steps()).toBe(0);
  });

  it("should select the group around, and end outside of every group", () => {
    selectUnits([toTextDrawUnit("c"), toTextDrawUnit("d")]);

    expect(isSelectionInGroup()).toBe(true);

    selectAround();

    expect(getSelectedUnits()).toEqual([toGroupUnit("Buttons")]);

    selectAround();

    expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);
    expect(isSelectionInGroup()).toBe(false);
  });

  it("should keep what is in no group while the rest goes out", () => {
    selectUnits([toTextDrawUnit("a"), toTextDrawUnit("d")]);
    selectAround();

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toGroupUnit("Buttons")]);
  });

  it("should be in one group alone once the group around both is reached", () => {
    selectUnits([toTextDrawUnit("b"), toGroupUnit("Buttons")]);
    selectAround();

    expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);
  });
});

describe("naming a group", () => {
  it("should be one step, and leave it selected, open and on its row", () => {
    editNest("a", { Card: ["b"] });
    selectUnits([toGroupUnit("Card")]);

    const { id } = useProjectStore.getState();

    useLayersStore.getState().setOpen(id, ["Card"], true);
    useLayersStore.getState().track(toGroupRowKey(0, "Card"), toGroupRowKey(0, "Card"));
    giveGroupName("Card", "Window");

    expect(toNest()).toEqual(["a", { Window: ["b"] }]);
    expect(getSelectedUnits()).toEqual([toGroupUnit("Window")]);
    expect([...useLayersStore.getState().opened.get(id) ?? []]).toContain("Window");
    expect(useLayersStore.getState().active).toBe(toGroupRowKey(0, "Window"));
    expect([steps(), undoLabel(useDocumentStore.getState().history)]).toEqual([1, "Rename"]);

    giveGroupName("Window", "  ");

    expect(steps()).toBe(1);
  });
});
