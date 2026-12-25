import { describe, expect, it } from "vitest";

import { createCustom } from "../../test/custom.ts";
import { getCustomName, readCustomEntries } from "./entry.helper.ts";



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
});
