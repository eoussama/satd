/**
 * @description
 * The pages of the setup, in the order they come in
 */
export const ESetupPage = {

  /**
   * @description
   * What the code is for, how the editor looks, and what lies behind and over the screen
   */
  CHOICES: "choices",

  /**
   * @description
   * The game's files
   */
  GAME: "game",
} as const;

export type TSetupPage = (typeof ESetupPage)[keyof typeof ESetupPage];
