/**
 * @description
 * What a model number can be, each named by the section of a definition file that declares it.
 * The kind decides what the game builds from the model's file, and how a preview places it.
 */
export const EModelKind = {
  /**
   * @description
   * An object, whose model file the game takes one atomic from
   */
  OBJECT: "objs",

  /**
   * @description
   * An object that is shown during a part of the day
   */
  TIMED_OBJECT: "tobj",

  /**
   * @description
   * A weapon, which is a clump drawn whole
   */
  WEAPON: "weap",

  /**
   * @description
   * A clump drawn whole
   */
  CLUMP: "hier",

  /**
   * @description
   * A clump drawn whole, which can be animated
   */
  ANIMATED_CLUMP: "anim",

  /**
   * @description
   * A vehicle
   */
  VEHICLE: "cars",

  /**
   * @description
   * A skin
   */
  SKIN: "peds",
} as const;

export type TModelKind = (typeof EModelKind)[keyof typeof EModelKind];
