import { createTextDraw, DEFAULT_TEXTDRAW, EColorField } from "@satd/model";
import { describe, expect, it } from "vitest";

import { COLOR_FIELDS, DEFAULT_SHEET_FIELDS, FIELD_PROPERTIES, PREVIEW_FIELD_PROPERTIES } from "../../src/consts/field.const.ts";
import { SHEET_PROPERTIES } from "../../src/consts/property.const.ts";
import { ESheetProperty } from "../../src/enums/property.enum.ts";
import { getSheetFields } from "../../src/helpers/field.helper.ts";



describe("the default fields", () => {
  it("should be the defaults of a TextDraw, laid out the way a sheet writes one", () => {
    expect(DEFAULT_SHEET_FIELDS).toMatchObject(Object.fromEntries(Object.entries(getSheetFields(createTextDraw({ id: "", name: "" }))).filter(([, values]) => values.length > 0)));
    expect(DEFAULT_SHEET_FIELDS.origin).toEqual([0, 0]);
    expect(DEFAULT_SHEET_FIELDS["prefab-scale"]).toEqual([1, 1]);
  });

  it("should hold the letter size as the float32 the game holds", () => {
    expect(DEFAULT_SHEET_FIELDS["letter-size"]).toEqual([Math.fround(0.48), Math.fround(1.12)]);
  });

  it("should have a value for every property", () => {
    expect(Object.keys(DEFAULT_SHEET_FIELDS)).toEqual(Object.values(ESheetProperty));
  });
});

describe("the fields of the colors", () => {
  it("should be those that can follow a color of a palette, each by the property it is written as", () => {
    expect([...COLOR_FIELDS.values()]).toEqual(Object.values(EColorField));
    expect([...COLOR_FIELDS].every(([property, field]) => FIELD_PROPERTIES[field] === property)).toBe(true);
    expect([...COLOR_FIELDS.keys()]).toEqual(SHEET_PROPERTIES.filter(({ kind }) => kind === "color").map(({ name }) => name));
  });
});

describe("the properties of the fields", () => {
  it("should have a property for every field of a TextDraw but its id, its name, its group and its preview, and for what it is of a prefab", () => {
    const { group, preview, ...fields } = DEFAULT_TEXTDRAW;

    expect(Object.keys(FIELD_PROPERTIES)).toEqual([...Object.keys(fields), "part", "own"]);
    expect([group, preview]).toHaveLength(2);
  });

  it("should have a property for every field of a model preview", () => {
    expect(Object.keys(PREVIEW_FIELD_PROPERTIES)).toEqual(Object.keys(DEFAULT_TEXTDRAW.preview));
  });

  it("should name the property a field is written as", () => {
    expect(FIELD_PROPERTIES.letterSize).toBe("letter-size");
    expect(FIELD_PROPERTIES.useBox).toBe("use-box");
    expect(FIELD_PROPERTIES.backgroundColor).toBe("background-color");
    expect(PREVIEW_FIELD_PROPERTIES.vehicleColors).toBe("preview-vehicle-colors");
    expect(PREVIEW_FIELD_PROPERTIES.rotation).toBe("preview-rotation");
  });

  it("should name every property of a rule but the id once", () => {
    const named = [...Object.values(FIELD_PROPERTIES), ...Object.values(PREVIEW_FIELD_PROPERTIES)];

    expect(named.sort()).toEqual(SHEET_PROPERTIES.filter(({ name, rule }) => rule && name !== "id").map(({ name }) => name).sort());
  });
});
