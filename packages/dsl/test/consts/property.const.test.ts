import { describe, expect, it } from "vitest";

import { DEFAULT_SHEET_FIELDS } from "../../src/consts/field.const.ts";
import { SHEET_COPY_PROPERTIES, SHEET_PROPERTIES, SHEET_PROPERTY_SPECS } from "../../src/consts/property.const.ts";
import { ESheetProperty } from "../../src/enums/property.enum.ts";



describe("the properties of a sheet", () => {
  it("should list every property once, in the order a sheet is printed in", () => {
    expect(SHEET_PROPERTIES.map(spec => spec.name)).toEqual(Object.values(ESheetProperty));
  });

  it("should hold each property under its own name", () => {
    for (const property of Object.values(ESheetProperty)) {
      expect(SHEET_PROPERTY_SPECS[property].name).toBe(property);
    }
  });

  it("should take as many values as the property has by default", () => {
    for (const spec of SHEET_PROPERTIES) {
      expect(DEFAULT_SHEET_FIELDS[spec.name], spec.name).toHaveLength(spec.count);
    }
  });

  it("should take two numbers for a place and a size, three for a rotation, four for the frame of what is ready-made, and one value for the rest", () => {
    const counts = Object.fromEntries(SHEET_PROPERTIES.filter(spec => spec.count !== 1).map(spec => [spec.name, spec.count]));

    expect(counts).toEqual({ "position": 2, "letter-size": 2, "text-size": 2, "preview-rotation": 3, "preview-vehicle-colors": 2, "origin": 2, "prefab": 2, "prefab-place": 2, "prefab-scale": 2, "prefab-settings": 0, "piece": 2, "piece-place": 4, "piece-screen": 2, "piece-settings": 0 });
  });

  it("should hold as floats what the game holds in 32 bits", () => {
    expect(SHEET_PROPERTIES.filter(spec => spec.kind === "float").map(spec => spec.name)).toEqual(["position", "letter-size", "text-size", "preview-rotation", "preview-zoom", "origin", "prefab-place", "prefab-scale", "piece-place"]);
  });

  it("should hold as they are written the numbers the model keeps as given", () => {
    expect(SHEET_PROPERTIES.filter(spec => spec.kind === "number").map(spec => spec.name)).toEqual(["shadow", "outline", "preview-model", "preview-vehicle-colors", "prefab-version", "piece-screen"]);
  });

  it("should take a color for the three colors, a switch for what is on or off, and a text for what is written", () => {
    expect(SHEET_PROPERTIES.filter(spec => spec.kind === "color").map(spec => spec.name)).toEqual(["color", "box-color", "background-color"]);
    expect(SHEET_PROPERTIES.filter(spec => spec.kind === "switch").map(spec => spec.name)).toEqual(["use-box", "proportional", "selectable", "prefab-arranged", "piece-arranged"]);
    expect(SHEET_PROPERTIES.filter(spec => spec.kind === "text").map(spec => spec.name)).toEqual(["id", "text", "part", "prefab"]);
    expect(SHEET_PROPERTY_SPECS.scope.kind).toBe("scope");
    expect(SHEET_PROPERTY_SPECS.alignment.kind).toBe("alignment");
    expect(SHEET_PROPERTY_SPECS.font.kind).toBe("font");
  });

  it("should let a rule have every property but the origin and what a copy of a prefab and what is ready-made say of themselves", () => {
    expect(SHEET_PROPERTIES.filter(spec => !spec.rule).map(spec => spec.name)).toEqual(["origin", ...[...SHEET_COPY_PROPERTIES].filter(name => /^(?:piece|prefab)/.test(name))]);
  });

  it("should let a group have every property but the position and what of a rule is its own", () => {
    expect(SHEET_PROPERTIES.filter(spec => !spec.group).map(spec => spec.name)).toEqual(["position", "own"]);
  });

  it("should have a group share everything but what is of the group alone", () => {
    expect(SHEET_PROPERTIES.filter(spec => spec.group && !spec.shared).map(spec => spec.name)).toEqual(["id", "origin", ...[...SHEET_COPY_PROPERTIES].filter(name => name !== "own")]);
    expect(SHEET_PROPERTIES.filter(spec => spec.shared && !spec.group)).toEqual([]);
  });
});
