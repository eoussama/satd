import { createTextDraw, EFont, ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { describeGroup, describeLayer, getGroupMark, getGroupPreview, getLayerPreview } from "./preview.helper.ts";



describe("what a row of the list of layers says of its TextDraw", () => {
  it("should be the text of text, tokens included", () => {
    expect(getLayerPreview(createTextDraw({ id: "a", name: "A", text: "~r~Wasted" }))).toBe("~r~Wasted");
  });

  it("should be the texture a sprite names", () => {
    expect(getLayerPreview(createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, text: "hud:radardisc" }))).toBe("hud:radardisc");
  });

  it("should be the model of a model preview, whose text the game does not read", () => {
    expect(getLayerPreview(createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW, text: "_", preview: { model: 411 } }))).toBe("Infernus (411)");
    expect(getLayerPreview(createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW, preview: { model: 12345 } }))).toBe("Model 12345");
  });

  it("should be nothing for a box, whose text is a blank", () => {
    expect(getLayerPreview(createTextDraw({ id: "a", name: "A", text: "_", useBox: true }))).toBe("");
  });
});

describe("what the row of a group says", () => {
  const group = { id: "card", name: "Card", group: null };
  const calm = { hidden: "none", locked: "none", severity: null } as const;

  it("should be how many TextDraws are in it, and how many of them are under the scope it stands in", () => {
    expect([getGroupPreview(1), getGroupPreview(5), getGroupPreview(5, 2)]).toEqual(["1 TextDraw", "5 TextDraws", "2 of 5 TextDraws"]);
  });

  it("should tell all of it from some and from none", () => {
    expect(getGroupMark(new Set(["a", "b", "z"]), ["a", "b"])).toBe("all");
    expect(getGroupMark(new Set(["a"]), ["a", "b"])).toBe("some");
    expect(getGroupMark(new Set(["z"]), ["a", "b"])).toBe("none");
    expect(getGroupMark(new Set(), ["a"])).toBe("none");
  });

  it("should be all of it in words for a screen reader", () => {
    expect(describeGroup({ group, here: 2, textdraws: ["a", "b"] }, calm)).toBe("Card 2 TextDraws, group");
    expect(describeGroup({ group: { ...group, name: "" }, here: 1, textdraws: ["a", "b"] }, { hidden: "all", locked: "some", severity: ESeverity.WARNING })).toBe("Group 1 of 2 TextDraws, group, hidden, some locked, warning");
  });

  it("should say of a copy of a prefab that it is one", () => {
    knowPrefabs(makePrefab());

    const [group] = editCopies(nest(), makePrefab(), 0).groups;

    expect(describeGroup({ group: group!, here: 3, textdraws: ["a", "b", "c"] }, { hidden: "none", locked: "none", severity: null })).toBe("Button 3 TextDraws, prefab");
  });
});

describe("what a row of the list of layers is called for a screen reader", () => {
  it("should be the name, what the TextDraw shows and its kind", () => {
    const marks = { hidden: false, locked: false, severity: null };

    expect(describeLayer(createTextDraw({ id: "a", name: "Title", text: "~r~Wasted" }), marks)).toBe("Title ~r~Wasted, Text");
    expect(describeLayer(createTextDraw({ id: "a", name: "Panel", text: "_", useBox: true }), marks)).toBe("Panel, Box");
  });

  it("should say that players can click it, which the row shows with a mark", () => {
    expect(describeLayer(createTextDraw({ id: "a", name: "Buy", text: "BUY", selectable: true }), { hidden: true, locked: false, severity: null })).toBe("Buy BUY, Text, players can click it, hidden");
  });

  it("should say what the row only shows with icons", () => {
    expect(describeLayer(createTextDraw({ id: "a", name: "Panel", text: "_", useBox: true }), { hidden: true, locked: true, severity: ESeverity.ERROR })).toBe("Panel, Box, hidden, locked, error");
  });
});
