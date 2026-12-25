/**
 * @description
 * The kinds of vehicle, each named as the definition line of a vehicle writes it.
 * The kind decides which code of the game builds and moves the vehicle.
 */
export const EVehicleKind = {
  /**
   * @description
   * A car
   */
  CAR: "car",

  /**
   * @description
   * A monster truck
   */
  MONSTER_TRUCK: "mtruck",

  /**
   * @description
   * A quad bike
   */
  QUAD: "quad",

  /**
   * @description
   * A helicopter
   */
  HELICOPTER: "heli",

  /**
   * @description
   * A plane
   */
  PLANE: "plane",

  /**
   * @description
   * A boat
   */
  BOAT: "boat",

  /**
   * @description
   * A train
   */
  TRAIN: "train",

  /**
   * @description
   * A helicopter that only flies by, which nobody drives
   */
  FAKE_HELICOPTER: "f_heli",

  /**
   * @description
   * A plane that only flies by, which nobody drives
   */
  FAKE_PLANE: "f_plane",

  /**
   * @description
   * A motorbike
   */
  BIKE: "bike",

  /**
   * @description
   * A bicycle
   */
  BMX: "bmx",

  /**
   * @description
   * A trailer
   */
  TRAILER: "trailer",
} as const;

export type TVehicleKind = (typeof EVehicleKind)[keyof typeof EVehicleKind];
