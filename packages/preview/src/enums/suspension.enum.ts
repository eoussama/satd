/**
 * @description
 * How the game sets a kind of vehicle on its wheels when it makes one. Each rule grows the collision sphere
 * of the model in its own way, and the sphere is what the client's camera stands back by.
 * See "The collision sphere of a vehicle" in docs/models.md.
 */
export const ESuspension = {
  /**
   * @description
   * None: a boat and a train are not set on wheels, and keep the collision sphere of their files
   */
  NONE: "none",

  /**
   * @description
   * That of a car, which a quad bike and a helicopter share: the box is lowered to where the front left wheel
   * reaches at its lowest, by the place of its frame in the frame above it
   */
  CAR: "car",

  /**
   * @description
   * That of a plane: a car's, with the front left wheel measured in the space of the model,
   * through every frame above its own
   */
  PLANE: "plane",

  /**
   * @description
   * That of a monster truck, which rides on its tires: the box is lowered to how far the body stands above
   * the middle of a wheel, which is no lower than the box in any model made as the game's are
   */
  MONSTER_TRUCK: "monster-truck",

  /**
   * @description
   * That of a trailer, which stands on its wheels and on its supports: the box is lowered as a car's is
   */
  TRAILER: "trailer",

  /**
   * @description
   * That of a bike and of a bicycle: the box is lowered to where the front wheel reaches at its lowest,
   * by the place of its frame in the space of the model
   */
  BIKE: "bike",
} as const;

export type TSuspension = (typeof ESuspension)[keyof typeof ESuspension];
