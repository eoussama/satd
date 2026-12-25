/**
 * @description
 * How far a value the browser keeps at once reaches
 */
export const EStorageArea = {

  /**
   * @description
   * Every window of the editor, on later visits too
   */
  BROWSER: "browser",

  /**
   * @description
   * This window alone, through a reload and until it is closed
   */
  WINDOW: "window",
} as const;

export type TStorageArea = (typeof EStorageArea)[keyof typeof EStorageArea];
