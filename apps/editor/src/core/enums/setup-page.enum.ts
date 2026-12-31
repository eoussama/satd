/**
 * @description
 * The steps of the setup, in the order they come in
 */
export const ESetupPage = {

  /**
   * @description
   * How the editor looks and works
   */
  EDITOR: "editor",

  /**
   * @description
   * What the code is for, and what lies behind and over the screen
   */
  GAME: "game",

  /**
   * @description
   * The game's files
   */
  ASSETS: "assets",
} as const;

export type TSetupPage = (typeof ESetupPage)[keyof typeof ESetupPage];
