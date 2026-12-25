/**
 * @description
 * How long the browser keeps what the editor stores in it
 */
export const EPersistence = {

  /**
   * @description
   * The browser does not say
   */
  UNKNOWN: "unknown",

  /**
   * @description
   * Until it runs short of room, when it may clear the sites it was not asked to keep, or did not agree to
   */
  LOOSE: "loose",

  /**
   * @description
   * Until the user clears it
   */
  KEPT: "kept",
} as const;

export type TPersistence = (typeof EPersistence)[keyof typeof EPersistence];
