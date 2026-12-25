/**
 * @description
 * Whether the browser keeps the project as it is now
 */
export const ESaveStatus = {

  /**
   * @description
   * What the browser keeps of the project is the project as it is now
   */
  SAVED: "saved",

  /**
   * @description
   * The project changed since it was kept, and is about to be kept or is being kept
   */
  SAVING: "saving",

  /**
   * @description
   * The project could not be kept, and is safe nowhere but in the window
   */
  FAILED: "failed",
} as const;

export type TSaveStatus = (typeof ESaveStatus)[keyof typeof ESaveStatus];
