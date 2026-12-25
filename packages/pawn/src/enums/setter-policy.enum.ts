/**
 * @description
 * Which setters are written for a TextDraw
 */
export const ESetterPolicy = {
  /**
   * @description
   * The setters of what its kind reads, and of those only the ones whose value differs from the engine's default.
   * A setter is never left out because its value is 0 or false.
   * For SA-MP the ones its server's defaults are not known for are written too, unless they are asked not to be.
   */
  CHANGED: "changed",

  /**
   * @description
   * Every setter of what its kind reads, whatever the value
   */
  ALL: "all",
} as const;

export type TSetterPolicy = (typeof ESetterPolicy)[keyof typeof ESetterPolicy];
