import { createTextDraw, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { toLayerOrder, toLayerRowId, toLayerRows } from "./rows.helper.ts";



const TEXTDRAWS = [
  createTextDraw({ id: "a", name: "a" }),
  createTextDraw({ id: "b", name: "b", scope: EScope.PLAYER }),
  createTextDraw({ id: "c", name: "c" }),
  createTextDraw({ id: "d", name: "d", scope: EScope.PLAYER }),
];

describe("the rows of the list of layers", () => {
  it("should be none for a document with no TextDraw", () => {
    expect(toLayerRows([])).toEqual([]);
  });

  it("should head a player's own TextDraws first and the global ones after, each with how many it has", () => {
    const groups = toLayerRows(TEXTDRAWS).filter(row => row.type === "group");

    expect(groups).toEqual([
      { type: "group", scope: EScope.PLAYER, count: 2 },
      { type: "group", scope: EScope.GLOBAL, count: 2 },
    ]);
  });

  it("should list each scope from the TextDraw created last, which the game draws over the others", () => {
    expect(toLayerOrder(toLayerRows(TEXTDRAWS))).toEqual(["d", "b", "c", "a"]);
  });

  it("should put the head of a scope right before its TextDraws", () => {
    const rows = toLayerRows(TEXTDRAWS).map(row => row.type === "group" ? `scope ${row.scope}` : row.textdraw.id);

    expect(rows).toEqual([`scope ${EScope.PLAYER}`, "d", "b", `scope ${EScope.GLOBAL}`, "c", "a"]);
  });

  it("should head a scope that has no TextDraw, so that there is somewhere to drag one to", () => {
    const rows = toLayerRows([createTextDraw({ id: "a", name: "a" })]);

    expect(rows[0]).toEqual({ type: "group", scope: EScope.PLAYER, count: 0 });
    expect(rows[1]).toEqual({ type: "group", scope: EScope.GLOBAL, count: 1 });
    expect(rows).toHaveLength(3);
  });

  it("should list only the ones that are to show, and not head a scope with none of them, whose number stays that of all it has", () => {
    const rows = toLayerRows(TEXTDRAWS, new Set(["a"]));

    expect(rows.map(row => row.type === "group" ? `scope ${row.scope}: ${row.count}` : row.textdraw.id)).toEqual([`scope ${EScope.GLOBAL}: 2`, "a"]);
    expect(toLayerRows(TEXTDRAWS, new Set())).toEqual([]);
    expect(toLayerRows(TEXTDRAWS, new Set(["a", "b", "c", "d"]))).toEqual(toLayerRows(TEXTDRAWS));
  });

  it("should hand each TextDraw over as the document has it", () => {
    const rows = toLayerRows(TEXTDRAWS);

    expect(rows[1]).toEqual({ type: "textdraw", textdraw: TEXTDRAWS[3] });
  });
});

describe("the id of a row of the list of layers", () => {
  it("should be made from the id of its TextDraw, and differ from one TextDraw to another", () => {
    expect(toLayerRowId("a")).toBe("layer-a");
    expect(toLayerRowId("my row")).toBe("layer-my%20row");
    expect(toLayerRowId("b")).not.toBe(toLayerRowId("a"));
  });
});
