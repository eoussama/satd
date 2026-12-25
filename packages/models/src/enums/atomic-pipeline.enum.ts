/**
 * @description
 * The ways of drawing an atomic that the game knows by a number of its own, which the atomic's file can ask for.
 * An atomic that asks for none is drawn the engine's own way, unless its geometry has both vertex colors
 * and night colors, which also makes it a building.
 */
export const EAtomicPipeline = {
  /**
   * @description
   * The way the game draws a building whose vertex colors change between day and night
   */
  BUILDING_DAY_NIGHT: 0x53F20098,

  /**
   * @description
   * The way the game draws a vehicle, with its reflections
   */
  VEHICLE: 0x53F2009A,

  /**
   * @description
   * The way the game draws a building
   */
  BUILDING: 0x53F2009C,
} as const;

export type TAtomicPipeline = (typeof EAtomicPipeline)[keyof typeof EAtomicPipeline];
