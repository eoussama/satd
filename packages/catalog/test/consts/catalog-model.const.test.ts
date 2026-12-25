import type { ICatalogModel } from "../../src/types/catalog-model.type.ts";

import { describe, expect, it } from "vitest";

import { CATALOG_MODELS } from "../../src/consts/catalog-model.const.ts";
import { COMPONENTS } from "../../src/consts/component.const.ts";
import { NAMED_OBJECTS } from "../../src/consts/object.const.ts";
import { SAMP_OBJECTS } from "../../src/consts/samp-object.const.ts";
import { SKINS } from "../../src/consts/skin.const.ts";
import { VEHICLES } from "../../src/consts/vehicle.const.ts";
import { WEAPONS } from "../../src/consts/weapon.const.ts";
import { EModelGroup } from "../../src/enums/model-group.enum.ts";
import { EVehicleCategory } from "../../src/enums/vehicle-category.enum.ts";



/**
 * @description
 * List the whole numbers from one to another, both included
 *
 * @param from - The first
 * @param to - The last
 * @param except - The ones to leave out
 * @returns The numbers, in order
 */
function range(from: number, to: number, except: ReadonlyArray<number> = []): Array<number> {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index).filter(id => !except.includes(id));
}

/**
 * @description
 * Give the numbers of models
 *
 * @param models - The models
 * @returns Their numbers, in the same order
 */
function idsOf(models: ReadonlyArray<ICatalogModel>): Array<number> {
  return models.map(model => model.id);
}

describe("the vehicles", () => {
  it("should be every number from 400 to 611, in order", () => {
    expect(idsOf(VEHICLES)).toEqual(range(400, 611));
  });

  it("should each have a category the documentation has", () => {
    const categories = new Set<string>(Object.values(EVehicleCategory));

    expect(VEHICLES.every(vehicle => categories.has(vehicle.category))).toBe(true);
    expect(new Set(VEHICLES.map(vehicle => vehicle.category)).size).toBe(categories.size);
  });

  it("should have the names people use, with the name of the game's file and the older name beside them", () => {
    expect(VEHICLES.find(vehicle => vehicle.id === 411)).toEqual({ id: 411, name: "Infernus", modelName: "infernus", aliases: [], group: EModelGroup.VEHICLE, category: EVehicleCategory.SPORT_VEHICLE });
    expect(VEHICLES.find(vehicle => vehicle.id === 596)).toMatchObject({ name: "LSPD car", modelName: "copcarla", aliases: ["Police Car (LSPD)"] });
    expect(VEHICLES.find(vehicle => vehicle.id === 504)?.modelName).toBe("bloodra");
  });
});

describe("the skins", () => {
  it("should be every number from 0 to 311 but 74, in order", () => {
    expect(idsOf(SKINS)).toEqual(range(0, 311, [74]));
  });

  it("should have the names people use, with the name of the game's file beside them", () => {
    expect(SKINS.find(skin => skin.id === 0)).toEqual({ id: 0, name: "Carl \"CJ\" Johnson (Main Character)", modelName: "cj", aliases: [], group: EModelGroup.SKIN });
    expect(SKINS.find(skin => skin.id === 271)?.modelName).toBe("ryder2");
    expect(SKINS.find(skin => skin.id === 311)?.modelName).toBe("dsherna");
  });
});

describe("the weapons", () => {
  it("should be the models from 321 to 373 that the game declares, in order", () => {
    expect(idsOf(WEAPONS)).toEqual(range(321, 373, [329, 332, 340]));
  });

  it("should have the name of the game's file for the four nobody has a name for", () => {
    expect(WEAPONS.filter(weapon => weapon.name === weapon.modelName).map(weapon => weapon.id)).toEqual([327, 328, 345, 373]);
    expect(WEAPONS.find(weapon => weapon.id === 356)).toMatchObject({ name: "M4", modelName: "m4", aliases: ["M4 Assault Rifle"], group: EModelGroup.WEAPON });
  });
});

describe("the parts of vehicles", () => {
  it("should be every number from 1000 to 1193, in order", () => {
    expect(idsOf(COMPONENTS)).toEqual(range(1000, 1193));
  });

  it("should name the vehicle a part is for when it is for one alone", () => {
    expect(COMPONENTS.find(part => part.id === 1034)?.name).toBe("Alien Exhaust (Elegy)");
    expect(COMPONENTS.find(part => part.id === 1010)?.name).toBe("Nitro, 10 times");
    expect(COMPONENTS.every(part => part.group === EModelGroup.COMPONENT)).toBe(true);
  });
});

describe("the objects of the game that have a name", () => {
  it("should each be a number the game keeps for its objects, once and in order", () => {
    const ids = idsOf(NAMED_OBJECTS);

    expect(ids).toEqual(Array.from(new Set(ids)).sort((first, second) => first - second));
    expect(ids.every(id => id >= 615 && id <= 18630)).toBe(true);
    expect(NAMED_OBJECTS.find(object => object.id === 1210)).toEqual({ id: 1210, name: "Briefcase", modelName: "briefcase", aliases: [], group: EModelGroup.OBJECT });
  });
});

describe("the objects SA-MP adds", () => {
  it("should be 72 from 11682 on and 1,363 from 18631 on, with six numbers left out", () => {
    expect(idsOf(SAMP_OBJECTS)).toEqual([...range(11682, 11753), ...range(18631, 19999, [18860, 18861, 19199, 19275, 19276, 19596])]);
  });

  it("should have the names of the client's own definition file for people and game alike", () => {
    expect(SAMP_OBJECTS.every(object => object.name === object.modelName && object.group === EModelGroup.SAMP_OBJECT)).toBe(true);
    expect(SAMP_OBJECTS.find(object => object.id === 18631)?.name).toBe("NoModelFile");
    expect(SAMP_OBJECTS.find(object => object.id === 18846)?.name).toBe("UFO");
    expect(SAMP_OBJECTS.at(-1)).toMatchObject({ id: 19999, name: "CutsceneChair2" });
  });

  it("should have another name where people have one", () => {
    expect(SAMP_OBJECTS.find(object => object.id === 19130)).toMatchObject({ name: "ArrowType1", aliases: ["Arrow (type 1)"] });
  });

  it("should each have a name the game can keep: 19 characters at the most, all of them letters, digits and dashes", () => {
    expect(SAMP_OBJECTS.filter(object => !/^[\w-]{1,19}$/.test(object.modelName))).toEqual([]);
  });
});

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
