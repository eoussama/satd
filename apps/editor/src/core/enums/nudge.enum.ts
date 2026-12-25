/**
 * @description
 * How far an arrow key moves what is selected
 */
export const ENudge = {

  /**
   * @description
   * By the nudge of the settings, which is one canvas unit until it is changed
   */
  SMALL: "small",

  /**
   * @description
   * By the big nudge of the settings, which is ten canvas units until it is changed
   */
  BIG: "big",

  /**
   * @description
   * By one pixel of the target screen
   */
  PIXEL: "pixel",
} as const;

export type TNudge = (typeof ENudge)[keyof typeof ENudge];
