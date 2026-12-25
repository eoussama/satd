import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { getLayerPreview } from "./preview.helper.ts";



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
