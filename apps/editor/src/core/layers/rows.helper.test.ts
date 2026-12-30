import type { ILayerGroupRow, ILayerView, TLayerRow } from "../types/layer.type.ts";

import { createDocument, createTextDraw, EScope, MAX_GROUP_DEPTH } from "@satd/model";
import { describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { LAYER_INDENT, LAYER_INDENT_DEEPEST } from "../consts/layers.const.ts";
import { toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { findRowKey, getRowIndent, isSameGroupRow, isSameLayer, listLayers, readRowKey, toGroupRowKey, toLayerOrder, toLayerRowId, toLayerRows, toRowUnits, toSelectedRows } from "./rows.helper.ts";



const TEXTDRAWS = [
  createTextDraw({ id: "a", name: "a" }),
  createTextDraw({ id: "b", name: "b", scope: EScope.PLAYER }),
  createTextDraw({ id: "c", name: "c" }),
  createTextDraw({ id: "d", name: "d", scope: EScope.PLAYER }),
];

const DOCUMENT = createDocument({ name: "Test", textdraws: TEXTDRAWS });

/**
 * @description
 * Show only what is found of a document
 *
 * @param textdraws - The ids of the TextDraws that are found
 * @returns What the rows are made with
 */
function found(...textdraws: ReadonlyArray<string>): ILayerView {
  return { found: { textdraws: new Set(textdraws), groups: new Set() } };
}

/**
 * @description
 * Write rows as text: how deep each stands, by the spaces before it, and what it is of
 *
 * @param rows - The rows
 * @returns A line for each, with an arrow before a group
 */
function write(rows: ReadonlyArray<TLayerRow>): Array<string> {
  return rows.map(row => row.type === "scope" ? `scope ${row.scope}` : `${"  ".repeat(row.depth)}${row.type === "group" ? `${row.isOpen ? "v" : ">"} ${row.group.name} ${row.here}/${row.textdraws.length}` : row.textdraw.name}`);
}

describe("the rows of the list of layers", () => {
  it("should be none for a document with no TextDraw", () => {
    expect(toLayerRows(createDocument({ name: "Empty" }))).toEqual([]);
  });

  it("should head a player's own TextDraws first and the global ones after, each with how many it has", () => {
    const scopes = toLayerRows(DOCUMENT).filter(row => row.type === "scope");

    expect(scopes).toEqual([
      { type: "scope", scope: EScope.PLAYER, count: 2 },
      { type: "scope", scope: EScope.GLOBAL, count: 2 },
    ]);
  });

  it("should list each scope from the TextDraw created last, which the game draws over the others", () => {
    expect(toLayerOrder(toLayerRows(DOCUMENT))).toEqual(["d", "b", "c", "a"]);
  });

  it("should put the head of a scope right before its TextDraws", () => {
    const rows = toLayerRows(DOCUMENT).map(row => row.type === "scope" ? `scope ${row.scope}` : row.key);

    expect(rows).toEqual([`scope ${EScope.PLAYER}`, "d", "b", `scope ${EScope.GLOBAL}`, "c", "a"]);
  });

  it("should head a scope that has no TextDraw, so that there is somewhere to drag one to", () => {
    const rows = toLayerRows(createDocument({ name: "One", textdraws: [createTextDraw({ id: "a", name: "a" })] }));

    expect(rows[0]).toEqual({ type: "scope", scope: EScope.PLAYER, count: 0 });
    expect(rows[1]).toEqual({ type: "scope", scope: EScope.GLOBAL, count: 1 });
    expect(rows).toHaveLength(3);
  });

  it("should list only the ones that are to show, and not head a scope with none of them, whose number stays that of all it has", () => {
    const rows = toLayerRows(DOCUMENT, found("a"));

    expect(rows.map(row => row.type === "scope" ? `scope ${row.scope}: ${row.count}` : row.key)).toEqual([`scope ${EScope.GLOBAL}: 2`, "a"]);
    expect(toLayerRows(DOCUMENT, found())).toEqual([]);
    expect(toLayerRows(DOCUMENT, found("a", "b", "c", "d"))).toEqual(toLayerRows(DOCUMENT));
  });

  it("should hand each TextDraw over as the document has it", () => {
    const rows = toLayerRows(DOCUMENT);

    expect(rows[1]).toEqual({ type: "textdraw", key: "d", textdraw: TEXTDRAWS[3], scope: EScope.PLAYER, depth: 0, position: 1, count: 2 });
  });
});

describe("the rows of groups", () => {
  const document = nest("a", { Card: ["b", { Buttons: ["c", "p1"] }, "d"] }, "p2");

  it("should be one for a group that is closed, and those of what is in it under one that is open, from the one on top", () => {
    expect(write(toLayerRows(document))).toEqual(["scope 1", "p2", "> Card 1/4", "scope 0", "> Card 3/4", "a"]);
    expect(write(toLayerRows(document, { opened: new Set(["Card"]) }))).toEqual([
      "scope 1",
      "p2",
      "v Card 1/4",
      "  > Buttons 1/2",
      "scope 0",
      "v Card 3/4",
      "  d",
      "  > Buttons 1/2",
      "  b",
      "a",
    ]);
  });

  it("should know its place among those of its group alone, for a screen reader", () => {
    const rows = toLayerRows(document, { opened: new Set(["Card"]) }).filter(row => row.type !== "scope" && row.scope === EScope.GLOBAL);

    expect(rows.map(row => row.type === "scope" ? null : [row.position, row.count, row.depth])).toEqual([[1, 2, 0], [1, 3, 1], [2, 3, 1], [3, 3, 1], [2, 2, 0]]);
  });

  it("should open around what is found in them, for as long as they are not closed by hand, and leave out what is not", () => {
    expect(write(toLayerRows(document, found("c")))).toEqual(["scope 0", "v Card 3/4", "  v Buttons 1/2", "    c"]);
    expect(write(toLayerRows(document, { ...found("c"), shut: new Set(["Buttons"]) }))).toEqual(["scope 0", "v Card 3/4", "  > Buttons 1/2"]);
  });

  it("should be there for a group that is found by itself, closed or open as it was, with all that is in it", () => {
    const search = { found: { textdraws: new Set<string>(), groups: new Set(["Buttons"]) } };

    expect(write(toLayerRows(document, search))).toEqual(["scope 1", "v Card 1/4", "  > Buttons 1/2", "scope 0", "v Card 3/4", "  > Buttons 1/2"]);
    expect(write(toLayerRows(document, { ...search, opened: new Set(["Buttons"]) })).slice(-4)).toEqual(["scope 0", "v Card 3/4", "  v Buttons 1/2", "    c"]);
  });

  it("should be found by what is selected: each row of a group that stands under both scopes, and the nearest around what does not show", () => {
    const order = toLayerOrder(toLayerRows(document));
    const card = [toGroupRowKey(EScope.PLAYER, "Card"), toGroupRowKey(EScope.GLOBAL, "Card")];

    expect(toSelectedRows([toGroupUnit("Card"), toTextDrawUnit("a")], order)).toEqual([...card, "a"]);
    expect(toRowUnits([...card, "a"])).toEqual([toGroupUnit("Card"), toTextDrawUnit("a")]);
    expect(isSameLayer(card[0]!, card[1]!)).toBe(true);
    expect(isSameLayer(card[0]!, "Card")).toBe(false);
  });

  it("should have a key that is read back, also of a group whose id is empty or looks like a key", () => {
    for (const id of ["Card", "", "\u00001", "a b"]) {
      expect(readRowKey(toGroupRowKey(EScope.PLAYER, id))).toEqual(toGroupUnit(id));
    }

    expect(findRowKey(document, toGroupUnit("Buttons"))).toBe(toGroupRowKey(EScope.PLAYER, "Buttons"));
    expect(findRowKey(document, toTextDrawUnit("a"))).toBe("a");
  });

  it("should be indented by a step for each group around, and no further than there is room", () => {
    const [flat, one, two] = [0, 1, 2].map(getRowIndent);

    expect([one! - flat!, two! - one!]).toEqual([LAYER_INDENT, LAYER_INDENT]);
    expect(getRowIndent(MAX_GROUP_DEPTH)).toBe(getRowIndent(LAYER_INDENT_DEEPEST));
  });

  it("should be the same while nothing of it is another, whatever happened to the rest of the document", () => {
    const [, , first] = toLayerRows(document);
    const [, , same] = toLayerRows({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, shadow: 1 })) });
    const [, , open] = toLayerRows(document, { opened: new Set(["Card"]) });

    expect(isSameGroupRow(first as ILayerGroupRow, same as ILayerGroupRow)).toBe(true);
    expect(isSameGroupRow(first as ILayerGroupRow, open as ILayerGroupRow)).toBe(false);
  });

  it("should list every TextDraw as if every group were open", () => {
    expect(listLayers(document)).toEqual(["p2", "p1", "d", "c", "b", "a"]);
  });
});

describe("the id of a row of the list of layers", () => {
  it("should be made from the id of its TextDraw, and differ from one TextDraw to another", () => {
    expect(toLayerRowId("a")).toBe("layer-a");
    expect(toLayerRowId("my row")).toBe("layer-my%20row");
    expect(toLayerRowId("b")).not.toBe(toLayerRowId("a"));
    expect(toLayerRowId(toGroupRowKey(EScope.PLAYER, "my row"))).toBe("layers-1-my%20row");
  });
});
