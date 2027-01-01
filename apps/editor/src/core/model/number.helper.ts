import type { TNullable } from "@eoussama/core";

import { CUSTOM_OBJECT_MODELS, CUSTOM_SKIN_MODELS } from "@satd/game";
import { t } from "@satd/language";
import { FIRST_OBJECT_MODEL, FIRST_VEHICLE_MODEL, FIRST_WEAPON_MODEL, LAST_VEHICLE_MODEL, LAST_WEAPON_MODEL } from "@satd/preview";



/**
 * @description
 * Check if a number lies between two others, both included
 *
 * @param value - The number
 * @param range - The least and the greatest number
 * @returns True if it does, false otherwise
 */
function isWithin(value: number, range: readonly [number, number]): boolean {
  return value >= range[0] && value <= range[1];
}

/**
 * @description
 * Check if a model number is one the client shows a vehicle for, whether or not the user's game has it
 *
 * @param model - The model number
 * @returns True if it is, false otherwise
 */
export function isVehicleNumber(model: number): boolean {
  return isWithin(model, [FIRST_VEHICLE_MODEL, LAST_VEHICLE_MODEL]);
}

/**
 * @description
 * Check if a number is one a server can give a skin of its own
 *
 * @param model - The model number
 * @returns True if it is, false otherwise
 */
export function isCustomSkinNumber(model: number): boolean {
  return isWithin(model, CUSTOM_SKIN_MODELS);
}

/**
 * @description
 * Check if a number is one a server can give a model of its own, a skin or an object
 *
 * @param model - The model number
 * @returns True if it is, false otherwise
 */
export function isCustomNumber(model: number): boolean {
  return isCustomSkinNumber(model) || isWithin(model, CUSTOM_OBJECT_MODELS);
}

/**
 * @description
 * Check if a model number that is neither a skin nor a vehicle is one the client shows an object for
 *
 * @param model - The model number
 * @returns True if it is, false otherwise
 */
export function isObjectNumber(model: number): boolean {
  return isWithin(model, [FIRST_WEAPON_MODEL, LAST_WEAPON_MODEL]) || model >= FIRST_OBJECT_MODEL || model < 0;
}

/**
 * @description
 * Write what a model is called with its number after it, or its number alone when nothing names it
 *
 * @param model - The model number
 * @param name - What it is called, or null
 * @returns The two, such as "Infernus (411)" or "Model 12345"
 */
export function formatModel(model: number, name: TNullable<string>): string {
  return name === null ? t("model.modelNumber", { number: model }) : `${name} (${model})`;
}
