/**
 * @description
 * What the game draws behind the letters of a text. It draws one of the two, never both (docs/rendering/outline-shadow.md).
 */
export const EEdge = {

  /**
   * @description
   * An outline: the outline is not 0, and the shadow is not used
   */
  OUTLINE: "outline",

  /**
   * @description
   * A shadow: the outline is 0 and the shadow is not
   */
  SHADOW: "shadow",

  /**
   * @description
   * Neither: both are 0
   */
  NONE: "none",
} as const;

export type TEdge = (typeof EEdge)[keyof typeof EEdge];
