/**
 * @description
 * The unit a wheel tells its delta in, numbered as a browser numbers them in the deltaMode of a wheel event
 */
export const EWheelMode = {
  PIXEL: 0,
  LINE: 1,
  PAGE: 2,
} as const;

export type TWheelMode = (typeof EWheelMode)[keyof typeof EWheelMode];
