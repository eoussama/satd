import type { ICatalogModel } from "../../src/types/catalog-model.type.ts";

import { describe, expect, it } from "vitest";

import { CATALOG_MODELS } from "../../src/consts/catalog-model.const.ts";
import { VEHICLES } from "../../src/consts/vehicle.const.ts";
import { EModelGroup } from "../../src/enums/model-group.enum.ts";
import { EVehicleCategory } from "../../src/enums/vehicle-category.enum.ts";
import { findCatalogModel, searchModels } from "../../src/helpers/catalog-model.helper.ts";



/**
 * @description
 * Search the catalog
 *
 * @param query - What to look for
 * @returns The numbers of the models that answer to it
 */
function search(query: string): Array<number> {
  return searchModels(query, CATALOG_MODELS).map(model => model.id);
}

describe("findCatalogModel", () => {
  it("should give the names of a model by its number", () => {
    expect(findCatalogModel(411)?.name).toBe("Infernus");
    expect(findCatalogModel(0)?.modelName).toBe("cj");
    expect(findCatalogModel(19320)?.aliases).toEqual(["Pumpkin"]);
  });

  it("should give nothing for a number people have no name for", () => {
    expect(findCatalogModel(74)).toBeNull();
    expect(findCatalogModel(-2000)).toBeNull();
  });
});

describe("searchModels", () => {
  it("should find a model by a part of its name, of the game's name for it or of another name, in any case", () => {
    expect(search("INFERN")).toEqual([411]);
    expect(search("copcar")).toEqual([596, 597, 598, 599]);
    expect(search("police car")).toEqual([596, 597, 598, 599]);
    expect(search("news maverick")).toEqual([488]);
  });

  it("should find models by the start of a number", () => {
    expect(search("41")).toEqual(expect.arrayContaining([41, 410, 411, 419]));
    expect(search("18631")).toEqual([18631]);
  });

  it("should ask for every word, in any order", () => {
    expect(search("exhaust elegy alien")).toEqual([1034]);
    expect(search("  alien   elegy exhaust ")).toEqual([1034]);
    expect(search("infernus elegy")).toEqual([]);
  });

  it("should give every model when nothing was typed", () => {
    expect(searchModels("  ", CATALOG_MODELS)).toEqual(CATALOG_MODELS);
  });

  it("should look through the models it is given, in the order it is given them", () => {
    const own: ReadonlyArray<ICatalogModel> = [
      { id: 616, name: "veg_treea1", modelName: "veg_treea1", aliases: [], group: EModelGroup.OBJECT },
      { id: 615, name: "veg_tree3", modelName: "veg_tree3", aliases: [], group: EModelGroup.OBJECT },
    ];

    expect(searchModels("tree", own)).toEqual(own);
    expect(searchModels("train", VEHICLES).map(model => model.id)).toEqual([515, 537, 538, 569, 570, 590]);
  });

  it("should give back all that a list has of its models", () => {
    expect(searchModels("news maverick", VEHICLES).map(vehicle => vehicle.category)).toEqual([EVehicleCategory.HELICOPTER]);
  });
});
