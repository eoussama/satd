/**
 * @description
 * What the editor asks before doing, each of which the user turns on or off
 */
export const EConfirmation = {

  /**
   * @description
   * Deleting a project. Without the question a deleted project can still be brought back for a moment.
   */
  DELETE_PROJECT: "deleteProject",

  /**
   * @description
   * Leaving a project whose file does not have its last changes: by opening or creating another, or by closing the window
   */
  LEAVE_FILE: "leaveFile",

  /**
   * @description
   * Putting the settings, or all the shortcuts, back to their defaults
   */
  RESET_SETTINGS: "resetSettings",
} as const;

export type TConfirmation = (typeof EConfirmation)[keyof typeof EConfirmation];
