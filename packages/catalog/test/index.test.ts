import type { ICatalogModel, ICatalogVehicle, TModelGroup, TVehicleCategory } from "../src/index.ts";

import { describe, expect, it } from "vitest";

import * as catalog from "../src/index.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

describe("the catalog", () => {
  it("should export its constants, enums and helpers, and nothing else", () => {
    expect(Object.keys(catalog).sort()).toEqual([
      "CATALOG_MODELS",
      "CLIENT_DEFINITIONS",
      "COMPONENTS",
      "EModelGroup",
      "EVehicleCategory",
      "NAMED_OBJECTS",
      "SAMP_OBJECTS",
      "SKINS",
      "VEHICLES",
      "VEHICLE_COLORS",
      "WEAPONS",
      "findCatalogModel",
      "searchModels",
    ]);
  });

  it("should export its types", () => {
    expectType<ICatalogModel>();
    expectType<ICatalogVehicle>();
    expectType<TModelGroup>();
    expectType<TVehicleCategory>();
  });
});
