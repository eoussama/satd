import type { TNullable } from "@eoussama/core";

import type { EModelKind, TVehicleKind } from "../enums/index.ts";



/**
 * @description
 * What a definition line says of every kind of model: its number and the two files it is made from
 */
interface IModelFiles {

  /**
   * @description
   * The model number
   */
  readonly id: number;

  /**
   * @description
   * The name of the model, which is that of its model file without the extension.
   * The game finds the file in its archives without regard to the case of the letters a to z.
   */
  readonly modelName: string;

  /**
   * @description
   * The name of the model's texture dictionary, which is that of its file without the extension
   */
  readonly dictionaryName: string;
}

/**
 * @description
 * The definition of an object, or of one that is shown during a part of the day
 */
export interface IObjectDefinition extends IModelFiles {

  /**
   * @description
   * What the model is
   */
  readonly kind: typeof EModelKind.OBJECT | typeof EModelKind.TIMED_OBJECT;

  /**
   * @description
   * From how far the game draws the object
   */
  readonly drawDistance: number;

  /**
   * @description
   * The flags of the object, of which EObjectFlag names the ones that bear on a picture
   */
  readonly flags: number;
}

/**
 * @description
 * The definition of a weapon
 */
export interface IWeaponDefinition extends IModelFiles {

  /**
   * @description
   * What the model is
   */
  readonly kind: typeof EModelKind.WEAPON;

  /**
   * @description
   * From how far the game draws the weapon
   */
  readonly drawDistance: number;
}

/**
 * @description
 * The definition of a clump that is drawn whole
 */
export interface IClumpDefinition extends IModelFiles {

  /**
   * @description
   * What the model is
   */
  readonly kind: typeof EModelKind.CLUMP;
}

/**
 * @description
 * The definition of a clump that can be animated
 */
export interface IAnimatedClumpDefinition extends IModelFiles {

  /**
   * @description
   * What the model is
   */
  readonly kind: typeof EModelKind.ANIMATED_CLUMP;

  /**
   * @description
   * The name of the animation file the clump is animated from, without its extension.
   * It is null where the line writes the word null, which is how a definition says that there is none.
   */
  readonly animationFile: TNullable<string>;

  /**
   * @description
   * From how far the game draws the clump
   */
  readonly drawDistance: number;

  /**
   * @description
   * The flags of the clump
   */
  readonly flags: number;
}

/**
 * @description
 * The wheels a vehicle's definition gives it
 */
export interface IVehicleWheels {

  /**
   * @description
   * The model number of the wheel, or -1 for the wheel the vehicle's own file holds
   */
  readonly model: number;

  /**
   * @description
   * The size of a front wheel
   */
  readonly frontSize: number;

  /**
   * @description
   * The size of a rear wheel
   */
  readonly rearSize: number;
}

/**
 * @description
 * The definition of a vehicle
 */
export interface IVehicleDefinition extends IModelFiles {

  /**
   * @description
   * What the model is
   */
  readonly kind: typeof EModelKind.VEHICLE;

  /**
   * @description
   * The kind of vehicle
   */
  readonly vehicleKind: TVehicleKind;

  /**
   * @description
   * The name of the vehicle's line in the handling file, which gives its suspension and its flags
   */
  readonly handlingName: string;

  /**
   * @description
   * The rules by which the game chooses the extras of the vehicle
   */
  readonly componentRules: number;

  /**
   * @description
   * The wheels of the vehicle, or null when the line stops before them, as it does for vehicles without road wheels.
   * The game then has whatever its memory held.
   */
  readonly wheels: TNullable<IVehicleWheels>;
}

/**
 * @description
 * The definition of a skin
 */
export interface ISkinDefinition extends IModelFiles {

  /**
   * @description
   * What the model is
   */
  readonly kind: typeof EModelKind.SKIN;

  /**
   * @description
   * The name of the skin's animation group, whose idle animation a previewed skin stands in
   */
  readonly animationGroup: string;
}

/**
 * @description
 * What a definition file says a model number is: its kind, the files it is made from,
 * and what the game needs to know of that kind before it builds one
 */
export type TModelDefinition = IAnimatedClumpDefinition | IClumpDefinition | IObjectDefinition | ISkinDefinition | IVehicleDefinition | IWeaponDefinition;
