import { describe, expect, it } from "vitest";

import { VEHICLES } from "../../src/consts/vehicle.const.ts";
import { EModelGroup } from "../../src/enums/model-group.enum.ts";
import { EVehicleCategory } from "../../src/enums/vehicle-category.enum.ts";
import { idsOf, range } from "../builders/number.builder.ts";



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
