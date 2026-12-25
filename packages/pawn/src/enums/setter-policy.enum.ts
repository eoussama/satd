/**
 * @description
 * Which setters are written for a TextDraw
 */
export const ESetterPolicy = {
  /**
   * @description
   * The setters of what the game reads of its kind, and of those only the ones whose value differs from the engine's default.
   * A setter is never left out because its value is 0 or false.
   * For SA-MP the ones its server's defaults are not known for are written too, unless they are asked not to be.
   */
  CHANGED: "changed",

  /**
   * @description
   * Every setter there is, whatever the value and whether the game reads it of the kind or not, such as the shadow
   * of a sprite. It draws the same, and code that has them all gives back the whole TextDraw when it is read again.
   */
  ALL: "all",
} as const;

export type TSetterPolicy = (typeof ESetterPolicy)[keyof typeof ESetterPolicy];
