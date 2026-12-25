/**
 * @description
 * The ready views a model preview can be turned to with one click, each named after the side of the model it shows.
 * The models of the game face the camera when they are not turned.
 */
export const EModelView = {

  /**
   * @description
   * The front of the model, which is how a preview starts
   */
  FRONT: "front",

  /**
   * @description
   * The front and a side at once, from a little above
   */
  QUARTER: "quarter",

  /**
   * @description
   * The side of the model
   */
  SIDE: "side",

  /**
   * @description
   * The back of the model
   */
  BACK: "back",
} as const;

export type TModelView = (typeof EModelView)[keyof typeof EModelView];
