import { createTextDraw, EFont, ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { describeLayer, getLayerPreview } from "./preview.helper.ts";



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
