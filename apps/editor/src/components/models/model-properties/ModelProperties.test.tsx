import { EFont } from "@satd/model";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../../state/settings.state.ts";
import { renderSelected } from "../../../test/selection.tsx";
import ModelProperties from "./ModelProperties.tsx";



/**
 * @description
 * List the fields the section has
 *
 * @returns The name of each field
 */
function fields(): Array<string | null> {
  return screen.getAllByRole("spinbutton").map(field => field.getAttribute("aria-label"));
}

const BASE = ["Model number", "Turn, rotation X", "Turn, rotation Y", "Turn, rotation Z", "Zoom"];

describe("the properties of a model preview", () => {
  it("should be its model, its rotation and its zoom", () => {
    renderSelected(ModelProperties, { id: "a", preview: { model: 7 } });

    expect(fields()).toEqual(BASE);
  });

  it("should have the two colors for a vehicle alone, and say what it takes to paint it until both are set", () => {
    renderSelected(ModelProperties, { id: "a", preview: { model: 411, vehicleColors: [3, -1] } });

    expect(fields()).toEqual([...BASE, "Paint, vehicle color 1", "Paint, vehicle color 2"]);
    expect(document.querySelector("[data-slot=unpainted]")?.textContent).toMatch(/^Set both colors to paint the vehicle\./);
    expect(document.querySelector("[data-slot=ignored-mark]")).toBeNull();
  });

  it("should say nothing more once both colors are set", () => {
    renderSelected(ModelProperties, { id: "a", preview: { model: 411, vehicleColors: [3, 1] } });

    expect(document.querySelector("[data-slot=unpainted]")).toBeNull();
  });

  it("should leave out colors that are set and that nothing uses", () => {
    renderSelected(ModelProperties, { id: "a", preview: { model: 7, vehicleColors: [3, 1] } });

    expect(fields()).toEqual(BASE);
  });

  it("should show colors that are set and that nothing uses, marked as ignored, when the settings have it shown", () => {
    useSettingsStore.getState().setEditor({ showIgnored: true });
    renderSelected(ModelProperties, { id: "a", preview: { model: 7, vehicleColors: [3, 1] } });

    expect(fields()).toContain("Paint, vehicle color 1");
    expect(screen.getByRole("button", { name: "Paint: ignored by the game. The model is not a vehicle." })).toBeTruthy();
  });

  it("should be left out for a TextDraw that is no model preview", () => {
    renderSelected(ModelProperties, { id: "a", font: EFont.MENU });

    expect(screen.queryByRole("region", { name: "Model" })).toBeNull();
  });

  it("should be marked as a whole for a TextDraw that is no model preview, when the settings have it shown", () => {
    useSettingsStore.getState().setEditor({ showIgnored: true });
    renderSelected(ModelProperties, { id: "a", font: EFont.MENU });

    expect(screen.getByRole("button", { name: "Model: ignored by the game. Only a model preview reads it." })).toBeTruthy();
    expect(fields()).toEqual(BASE);
  });
});
