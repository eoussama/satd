import type { ICatalogModel } from "@satd/catalog";

import { EModelGroup, VEHICLES } from "@satd/catalog";
import { describe, expect, it } from "vitest";

import { ALL_SHELF, BASE_SHELVES, CUSTOM_SHELF } from "../consts/shelf.const.ts";
import { buildShelves, findShelf, searchShelves } from "./shelf.helper.ts";



const NONE = new Map<number, string>();
const NAMES = new Map([[411, "infernus"], [1500, "test_crate"], [7, "male01"], [313, "gangrl2"], [18632, "FishingRod"], [1337, "BinNt07_LA"]]);
const CUSTOM: ICatalogModel = { id: -2000, name: "wheelchair", modelName: "-2000", aliases: [], group: EModelGroup.OBJECT };

describe("the shelves of the model picker", () => {
  it("should hold what people have names for: the vehicles by their sorts, the skins, the weapons, what SA-MP adds, the parts and the pickups", () => {
    const shelves = buildShelves(NONE);

    expect(shelves.filter(shelf => !shelf.isPart).map(shelf => shelf.title)).toEqual(["All models", "Vehicles", "Skins", "Weapons", "SA-MP objects", "Vehicle parts", "Pickups"]);
    expect(shelves.filter(shelf => shelf.isPart).flatMap(shelf => shelf.models)).toHaveLength(VEHICLES.length);
    expect(shelves.find(shelf => shelf.title === "Boats")?.models.map(model => model.name)).toContain("Squalo");
  });

  it("should have every model once on the first of them", () => {
    const [all] = buildShelves(NAMES, [CUSTOM]);
    const ids = all?.models.map(model => model.id) ?? [];

    expect(all?.id).toBe(ALL_SHELF);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(expect.arrayContaining([411, 7, 1337, -2000]));
  });

  it("should have the objects of the user's game that nobody has a name for on a shelf of their own, in the order of their numbers", () => {
    const map = buildShelves(NAMES).at(-1);

    expect(map?.title).toBe("Map objects");
    expect(map?.models.map(model => [model.id, model.name])).toEqual([[1337, "BinNt07_LA"], [1500, "test_crate"]]);
  });

  it("should have the custom models of the project first, and none twice though the game's files name them too", () => {
    const shelves = buildShelves(new Map([...NAMES, [-2000, "-2000"]]), [CUSTOM]);

    expect(shelves[1]).toMatchObject({ id: CUSTOM_SHELF, models: [CUSTOM] });
    expect(shelves[0]?.models.filter(model => model.id === -2000)).toHaveLength(1);
  });

  it("should be only those that are asked for", () => {
    const shelves = buildShelves(NAMES, [CUSTOM], BASE_SHELVES.skin);

    expect(shelves.map(shelf => shelf.title)).toEqual(["All models", "Skins"]);
    expect(shelves[0]?.models).toEqual(shelves[1]?.models);
  });

  it("should keep what answers to a search by number and by name, in any order of the words, and leave out the shelves with nothing", () => {
    const shelves = buildShelves(NAMES);
    const find = (query: string): Array<[string, Array<number>]> => searchShelves(shelves, query).map(shelf => [shelf.title, shelf.models.map(model => model.id)]);

    expect(find("infern")).toEqual([["All models", [411]], ["Vehicles", [411]], ["Sports cars", [411]]]);
    expect(find("crate test")).toEqual([["All models", expect.arrayContaining([1500])], expect.anything()]);
    expect(find("1337").at(-1)).toEqual(["Map objects", [1337]]);
    expect(find("no such model")).toEqual([]);
    expect(searchShelves(shelves, "  ")).toBe(shelves);
  });

  it("should tell where a model stands: on the narrowest shelf that has it", () => {
    const shelves = buildShelves(NAMES, [CUSTOM]);

    expect([411, 7, 346, 1500, -2000, 12345].map(model => shelves.find(shelf => shelf.id === findShelf(shelves, model))?.title)).toEqual(["Sports cars", "Skins", "Weapons", "Map objects", "Custom models", "All models"]);
  });
});
