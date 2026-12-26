/**
 * @description
 * The sections of the settings dialog, in the order it lists them
 */
export const ESettingsSection = {

  /**
   * @description
   * The shortcut of every command, which the user changes here
   */
  SHORTCUTS: "shortcuts",

  /**
   * @description
   * How the canvas behaves: the grid, snapping, nudging, the rulers and the wheel
   */
  CANVAS: "canvas",

  /**
   * @description
   * What the editor looks like, what it starts new things with, and what it asks before doing
   */
  EDITOR: "editor",

  /**
   * @description
   * The user's own game: the folder the editor reads the fonts, the sprites and the models from, what it found there and what it keeps
   */
  GAME: "game",

  /**
   * @description
   * What the editor is: its version, its license and where it comes from
   */
  ABOUT: "about",
} as const;

export type TSettingsSection = (typeof ESettingsSection)[keyof typeof ESettingsSection];
