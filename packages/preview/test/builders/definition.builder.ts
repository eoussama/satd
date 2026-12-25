import type { IClumpDefinition, IObjectDefinition, ISkinDefinition, IVehicleDefinition, IVehicleWheels, IWeaponDefinition, TModelDefinition, TVehicleKind } from "@satd/models";

import type { IModelTable } from "../../src/types/model-table.type.ts";

import { EModelKind, EVehicleKind } from "@satd/models";

import { toModelTable } from "../../src/helpers/table.helper.ts";



/**
 * @description
 * Build the definition of an object
 *
 * @param id - Its model number
 * @param modelName - The name of its model file
 * @param dictionaryName - The name of its texture dictionary
 * @returns The definition
 */
export function buildObject(id: number, modelName: string = "crate", dictionaryName: string = "crates"): IObjectDefinition {
  return { kind: EModelKind.OBJECT, id, modelName, dictionaryName, drawDistance: 100, flags: 0 };
}

/**
 * @description
 * Build the definition of a weapon
 *
 * @param id - Its model number
 * @param drawDistance - From how far the game draws it
 * @returns The definition
 */
export function buildWeapon(id: number, drawDistance: number = 50): IWeaponDefinition {
  return { kind: EModelKind.WEAPON, id, modelName: "pistol", dictionaryName: "pistol", drawDistance };
}

/**
 * @description
 * Build the definition of a clump that is drawn whole
 *
 * @param id - Its model number
 * @returns The definition
 */
export function buildClump(id: number): IClumpDefinition {
  return { kind: EModelKind.CLUMP, id, modelName: "hands", dictionaryName: "hands" };
}

/**
 * @description
 * Build the definition of a skin
 *
 * @param id - Its model number
 * @param modelName - The name of its model file
 * @param dictionaryName - The name of its texture dictionary
 * @returns The definition
 */
export function buildSkin(id: number, modelName: string = "walker", dictionaryName: string = "walker"): ISkinDefinition {
  return { kind: EModelKind.SKIN, id, modelName, dictionaryName, animationGroup: "man" };
}

/**
 * @description
 * Build the definition of a vehicle
 *
 * @param id - Its model number
 * @param vehicleKind - The kind of vehicle
 * @param wheels - Its wheels, as its line gives them
 * @returns The definition
 */
export function buildVehicle(id: number, vehicleKind: TVehicleKind = EVehicleKind.CAR, wheels: IVehicleWheels | null = { model: -1, frontSize: 0.7, rearSize: 0.7 }): IVehicleDefinition {
  return { kind: EModelKind.VEHICLE, id, modelName: "cart", dictionaryName: "cart", vehicleKind, handlingName: "CART", componentRules: 0, wheels };
}

/**
 * @description
 * Build what the definition files say from a list of definitions and of parents of dictionaries
 *
 * @param models - The definitions
 * @param parents - The parents, each as the name of a dictionary and the name of its parent
 * @returns The table
 */
export function buildTable(models: ReadonlyArray<TModelDefinition>, parents: ReadonlyArray<readonly [string, string]> = []): IModelTable {
  return toModelTable([{ models, parents: parents.map(([name, parentName]) => ({ name, parentName })), problems: [] }]);
}
