/**
 * @description
 * Why there is no picture of a model preview
 */
export const EPreviewLack = {

  /**
   * @description
   * The game shows no model for the number
   */
  NOT_SHOWN: "not-shown",

  /**
   * @description
   * What the model is made of is not kept, and the archives that hold it are out of reach.
   * It shows once the user brings their folder back.
   */
  AWAY: "away",

  /**
   * @description
   * The game folder the user gave does not have what the model is made of, or what it has cannot be read
   */
  MISSING: "missing",
} as const;

export type TPreviewLack = (typeof EPreviewLack)[keyof typeof EPreviewLack];
