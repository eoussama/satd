import { describe, expect, it } from "vitest";

import { EPreviewKind } from "../../src/enums/preview-kind.enum.ts";
import { listPreviewFiles, resolvePreview } from "../../src/helpers/subject.helper.ts";
import { buildClump, buildObject, buildSkin, buildTable, buildVehicle, buildWeapon } from "../builders/definition.builder.ts";



/**
 * @description
 * A table with one model of each kind, and the placeholder
 */
const TABLE = buildTable([buildSkin(7), buildSkin(20001), buildVehicle(411), buildVehicle(537), buildWeapon(346), buildClump(330), buildObject(1337), buildObject(-2000), buildObject(18631, "nomodel", "nomodel")]);

describe("resolvePreview", () => {
  it("should draw a number the files declare as a skin as a skin", () => {
    expect(resolvePreview(7, TABLE)).toEqual({ kind: EPreviewKind.SKIN, model: 7, definition: buildSkin(7) });
  });

  it("should draw a custom skin, which has a number above 20000", () => {
    expect(resolvePreview(20001, TABLE)).toEqual({ kind: EPreviewKind.SKIN, model: 20001, definition: buildSkin(20001) });
  });

  it("should test for a skin before anything else", () => {
    const table = buildTable([buildSkin(411), buildSkin(1337)]);

    expect(resolvePreview(411, table).kind).toBe(EPreviewKind.SKIN);
    expect(resolvePreview(1337, table).kind).toBe(EPreviewKind.SKIN);
  });

  it("should not take a skin above 30000 for one", () => {
    const table = buildTable([buildSkin(30000), buildSkin(30001)]);

    expect(resolvePreview(30000, table).kind).toBe(EPreviewKind.SKIN);
    expect(resolvePreview(30001, table)).toEqual({ kind: EPreviewKind.OBJECT, model: 18631, definition: null });
  });

  it("should draw 400 to 611 as a vehicle", () => {
    expect(resolvePreview(411, TABLE)).toEqual({ kind: EPreviewKind.VEHICLE, model: 411, definition: buildVehicle(411) });
    expect(resolvePreview(400, TABLE)).toEqual({ kind: EPreviewKind.VEHICLE, model: 400, definition: null });
    expect(resolvePreview(611, TABLE)).toEqual({ kind: EPreviewKind.VEHICLE, model: 611, definition: null });
  });

  it("should draw the two carriages as their engines", () => {
    expect(resolvePreview(569, TABLE)).toEqual({ kind: EPreviewKind.VEHICLE, model: 537, definition: buildVehicle(537) });
    expect(resolvePreview(570, TABLE)).toEqual({ kind: EPreviewKind.VEHICLE, model: 538, definition: null });
  });

  it("should give a vehicle no definition when its number is declared as something else", () => {
    expect(resolvePreview(411, buildTable([buildObject(411)]))).toEqual({ kind: EPreviewKind.VEHICLE, model: 411, definition: null });
  });

  it("should draw 321 to 373 and 615 or more as an object", () => {
    expect(resolvePreview(346, TABLE)).toEqual({ kind: EPreviewKind.OBJECT, model: 346, definition: buildWeapon(346) });
    expect(resolvePreview(330, TABLE)).toEqual({ kind: EPreviewKind.OBJECT, model: 330, definition: buildClump(330) });
    expect(resolvePreview(1337, TABLE)).toEqual({ kind: EPreviewKind.OBJECT, model: 1337, definition: buildObject(1337) });
  });

  it("should draw a number below 0 as a custom object", () => {
    expect(resolvePreview(-2000, TABLE)).toEqual({ kind: EPreviewKind.OBJECT, model: -2000, definition: buildObject(-2000) });
  });

  it("should draw the placeholder for an object with no definition", () => {
    const placeholder = { kind: EPreviewKind.OBJECT, model: 18631, definition: buildObject(18631, "nomodel", "nomodel") };

    expect(resolvePreview(18000, TABLE)).toEqual(placeholder);
    expect(resolvePreview(-1000, TABLE)).toEqual(placeholder);
    expect(resolvePreview(615, TABLE)).toEqual(placeholder);
    expect(resolvePreview(18631, TABLE)).toEqual(placeholder);
  });

  it("should draw the placeholder for the four objects the client never previews", () => {
    const table = buildTable([buildObject(1373), buildObject(3118), buildObject(3552), buildObject(3553), buildObject(18631)]);

    for (const model of [1373, 3118, 3552, 3553]) {
      expect(resolvePreview(model, table)).toEqual({ kind: EPreviewKind.OBJECT, model: 18631, definition: buildObject(18631) });
    }
  });

  it("should draw the placeholder for an object whose number is declared as a vehicle", () => {
    expect(resolvePreview(1337, buildTable([buildVehicle(1337)]))).toEqual({ kind: EPreviewKind.OBJECT, model: 18631, definition: null });
  });

  it("should never draw anything else", () => {
    for (const model of [0, 1, 320, 374, 399, 612, 613, 614]) {
      expect(resolvePreview(model, TABLE)).toEqual({ kind: EPreviewKind.NONE, model, definition: null });
    }
  });

  it("should read the number as a signed 16-bit value", () => {
    expect(resolvePreview(65536 + 411, TABLE)).toEqual({ kind: EPreviewKind.VEHICLE, model: 411, definition: buildVehicle(411) });
    expect(resolvePreview(65536 - 2000, TABLE)).toEqual({ kind: EPreviewKind.OBJECT, model: -2000, definition: buildObject(-2000) });
  });
});

describe("listPreviewFiles", () => {
  it("should name the model file and the dictionary of an object", () => {
    expect(listPreviewFiles(resolvePreview(1337, TABLE), TABLE)).toEqual({ modelName: "crate", dictionaryNames: ["crates"] });
  });

  it("should go up through the parents of a dictionary, whatever the case of their names", () => {
    const table = buildTable([buildObject(1337, "crate", "Crates")], [["crates", "boxes"], ["BOXES", "generic"]]);

    expect(listPreviewFiles(resolvePreview(1337, table), table)).toEqual({ modelName: "crate", dictionaryNames: ["Crates", "BOXES", "GENERIC"] });
  });

  it("should stop at a dictionary that is its own ancestor", () => {
    const table = buildTable([buildSkin(7, "walker", "a")], [["a", "b"], ["b", "a"]]);

    expect(listPreviewFiles(resolvePreview(7, table), table)).toEqual({ modelName: "walker", dictionaryNames: ["a", "B"] });
  });

  it("should look in the dictionary all vehicles share before a vehicle's own, and in no parent", () => {
    const table = buildTable([buildVehicle(411)], [["cart", "wagons"]]);

    expect(listPreviewFiles(resolvePreview(411, table), table)).toEqual({ modelName: "cart", dictionaryNames: ["vehicle", "cart"] });
  });

  it("should name nothing for a model with no definition", () => {
    expect(listPreviewFiles(resolvePreview(400, TABLE), TABLE)).toBeNull();
  });

  it("should name nothing for a number that is never drawn", () => {
    expect(listPreviewFiles(resolvePreview(0, TABLE), TABLE)).toBeNull();
  });
});
