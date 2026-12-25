/**
 * @description
 * What the client draws a model number as. Each kind is built, placed and drawn by rules of its own.
 * See "Which kind" in docs/models.md.
 */
export const EPreviewKind = {
  /**
   * @description
   * Nothing: the client never renders the number, and its TextDraw stays in the text path
   */
  NONE: "none",

  /**
   * @description
   * A skin: a ped in one instant of its idle animation
   */
  SKIN: "skin",

  /**
   * @description
   * A vehicle, as the game makes one
   */
  VEHICLE: "vehicle",

  /**
   * @description
   * An object: one atomic of an object's file, or the whole clump of a weapon or of another clump
   */
  OBJECT: "object",
} as const;

export type TPreviewKind = (typeof EPreviewKind)[keyof typeof EPreviewKind];
