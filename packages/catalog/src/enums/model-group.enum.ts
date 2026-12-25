/**
 * @description
 * What a model of the catalog is to the people who pick one, which is not always what the game draws it as:
 * a weapon, a part of a vehicle and an object SA-MP adds are all objects to the client's previews
 */
export const EModelGroup = {
  /**
   * @description
   * A skin: a person
   */
  SKIN: "skin",

  /**
   * @description
   * A vehicle
   */
  VEHICLE: "vehicle",

  /**
   * @description
   * A weapon, or another thing a person carries
   */
  WEAPON: "weapon",

  /**
   * @description
   * A part a vehicle can be tuned with
   */
  COMPONENT: "component",

  /**
   * @description
   * An object of the game that people have a name for, most of them because it makes a good pickup
   */
  OBJECT: "object",

  /**
   * @description
   * An object SA-MP adds to the game
   */
  SAMP_OBJECT: "samp-object",
} as const;

export type TModelGroup = (typeof EModelGroup)[keyof typeof EModelGroup];
