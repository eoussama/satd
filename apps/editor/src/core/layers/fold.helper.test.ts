import { beforeEach, describe, expect, it } from "vitest";

import { useLayersStore } from "../../state/layers.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { editNest } from "../../test/groups.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { carryOpen, openAroundSelection, setRowOpen } from "./fold.helper.ts";



/**
 * @description
 * List the groups that are open in the project that is edited
 *
 * @returns Their ids
 */
function opened(): Array<string> {
  return [...useLayersStore.getState().opened.get(useProjectStore.getState().id) ?? []].sort();
}

describe("which groups are open in the list of layers", () => {
  const group = { id: "Card", name: "Card", group: null };

  beforeEach(() => {
    editNest("a", { Card: ["b", { Buttons: ["c", { Icon: ["d"] }] }] });
  });

  it("should be none at first, and the ones that are opened by hand", () => {
    expect(opened()).toEqual([]);

    setRowOpen({ group, isFound: false }, true);

    expect(opened()).toEqual(["Card"]);

    setRowOpen({ group, isFound: false }, false);

    expect(opened()).toEqual([]);
  });

  it("should be the ones around what is selected, and not a group that is selected itself", () => {
    selectUnits([toGroupUnit("Buttons")]);
    openAroundSelection();

    expect(opened()).toEqual(["Card"]);

    selectUnits([toTextDrawUnit("d")]);
    openAroundSelection();

    expect(opened()).toEqual(["Buttons", "Card", "Icon"]);
  });

  it("should not be closed by hand for longer than what is found in them is searched for", () => {
    setRowOpen({ group, isFound: false }, true);
    setRowOpen({ group, isFound: true }, false);

    expect(opened()).toEqual(["Card"]);
    expect(useLayersStore.getState().shut).toEqual(new Set(["Card"]));

    setRowOpen({ group, isFound: true }, true);

    expect(useLayersStore.getState().shut).toEqual(new Set());
  });

  it("should stay as they were for a group that goes on under another id", () => {
    setRowOpen({ group, isFound: false }, true);
    carryOpen(new Map([["Card", "Window"], ["Buttons", "Row"]]));

    expect(opened()).toEqual(["Card", "Window"]);
  });

  it("should be each project's own", () => {
    setRowOpen({ group, isFound: false }, true);
    useProjectStore.setState({ id: "another" });

    expect(opened()).toEqual([]);
  });
});
