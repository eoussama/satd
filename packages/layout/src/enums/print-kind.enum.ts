/**
 * @description
 * What a print of a line is. The game prints a line once for itself,
 * and before that once for its shadow or eight times for its outline, shifted and in the background color.
 */
export const EPrintKind = {
  /**
   * @description
   * The one copy that makes the shadow
   */
  SHADOW: 0,

  /**
   * @description
   * One of the eight copies that make the outline
   */
  OUTLINE: 1,

  /**
   * @description
   * The line itself, which is printed last and lies on top of its copies
   */
  LINE: 2,
} as const;

export type TPrintKind = (typeof EPrintKind)[keyof typeof EPrintKind];
