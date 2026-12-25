/**
 * @description
 * What turning the wheel over the canvas does by itself, with no key held
 */
export const EWheelAction = {

  /**
   * @description
   * The wheel pans the canvas, and zooms it with Control or Command held
   */
  PAN: "pan",

  /**
   * @description
   * The wheel zooms the canvas around the pointer, and pans it sideways with Shift held
   */
  ZOOM: "zoom",
} as const;

export type TWheelAction = (typeof EWheelAction)[keyof typeof EWheelAction];
