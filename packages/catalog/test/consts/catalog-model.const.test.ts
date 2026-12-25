import { describe, expect, it } from "vitest";

import { CATALOG_MODELS } from "../../src/consts/catalog-model.const.ts";
import { idsOf } from "../builders/number.builder.ts";



describe("the models of the catalog", () => {
  it("should be those of every group, each number once, in order", () => {
    const ids = idsOf(CATALOG_MODELS);

    expect(ids).toEqual(Array.from(new Set(ids)).sort((first, second) => first - second));
    expect(CATALOG_MODELS).toHaveLength(212 + 311 + 50 + 194 + 47 + 1435);
  });

  it("should each have a name, another than its aliases", () => {
    for (const { name, modelName, aliases } of CATALOG_MODELS) {
      expect(name.trim()).toBe(name);
      expect(name).not.toBe("");
      expect(modelName).not.toBe("");
      expect(aliases).not.toContain(name);
    }
  });
});
