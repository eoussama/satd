import type { ICatalogModel, ICatalogVehicle, INamedColor, ISpriteLibrary, ITextColor, TModelGroup, TSpriteSource, TVehicleCategory } from "../src/index.ts";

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
      "ESpriteSource",
      "EVehicleCategory",
      "NAMED_COLORS",
      "NAMED_OBJECTS",
      "SAMP_OBJECTS",
      "SKINS",
      "SPRITE_LIBRARIES",
      "TEXT_COLORS",
      "VEHICLES",
      "VEHICLE_COLORS",
      "WEAPONS",
      "WEAPON_ICONS",
      "findCatalogModel",
      "searchModels",
    ]);
  });

  it("should export its types", () => {
    expectType<ICatalogModel>();
    expectType<ICatalogVehicle>();
    expectType<INamedColor>();
    expectType<ISpriteLibrary>();
    expectType<ITextColor>();
    expectType<TModelGroup>();
    expectType<TSpriteSource>();
    expectType<TVehicleCategory>();
  });
});
