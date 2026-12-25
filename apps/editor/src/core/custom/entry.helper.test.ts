import { EModelGroup } from "@satd/catalog";
import { describe, expect, it } from "vitest";

import { createCustom } from "../../test/custom.ts";
import { findLostCustoms, getCustomName, proposeNumber, readCustomEntries, toCustomLibrary, toCustomModels } from "./entry.helper.ts";



const HASH = "0123456789abcdef".repeat(4);
const FILE = { name: "chair.dff", size: 10, hash: HASH };
const ENTRY = { model: -2000, base: 1500, shape: FILE, textures: { ...FILE, name: "chair.txd" } };

describe("the custom models a project names", () => {
  it("should be read as they were written, with nothing more", () => {
    expect(readCustomEntries([{ ...ENTRY, more: 1 }, { ...ENTRY, model: 20001, base: 7 }])).toEqual([ENTRY, { ...ENTRY, model: 20001, base: 7 }]);
  });

  it("should leave out what is no custom model, and a second one of a number", () => {
    const broken = [null, 5, {}, { ...ENTRY, model: 411 }, { ...ENTRY, model: "-2000" }, { ...ENTRY, base: -1 }, { ...ENTRY, shape: { ...FILE, hash: "x" } }, { ...ENTRY, textures: null }, ENTRY, { ...ENTRY, base: 1501 }];

    expect(readCustomEntries(broken)).toEqual([ENTRY]);
    expect(readCustomEntries("none")).toEqual([]);
    expect(readCustomEntries(undefined)).toEqual([]);
  });

  it("should be called by their model files", () => {
    expect(getCustomName(createCustom(-2000))).toBe("model-2000");
    expect(getCustomName({ ...createCustom(-2000), shape: { ...FILE, name: "old.chair.dff" } })).toBe("old.chair");
  });

  it("should be told from those whose files are not in this browser", () => {
    const statuses = [{ model: -2000, isMissing: true, problem: null }, { model: 20001, isMissing: false, problem: "It has no model." }];

    expect([...findLostCustoms(new Map(statuses.map(status => [status.model, status])))]).toEqual([-2000]);
  });

  it("should be a library under their numbers, and models for the picker", () => {
    expect(toCustomLibrary(-2000)).toBe("mdl-2000");
    expect(toCustomLibrary(20001)).toBe("mdl20001");
    expect(toCustomModels([createCustom(-2000), createCustom(20001, 7)]).map(({ id, name, group }) => [id, name, group])).toEqual([[-2000, "model-2000", EModelGroup.OBJECT], [20001, "model20001", EModelGroup.SKIN]]);
  });

  it("should be proposed the first number of their kind that is free", () => {
    expect(proposeNumber(true, [])).toBe(20001);
    expect(proposeNumber(false, [])).toBe(-1000);
    expect(proposeNumber(false, [createCustom(-1000), createCustom(-1001), createCustom(20001)])).toBe(-1002);
  });
});
