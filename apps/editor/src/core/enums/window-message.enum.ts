/**
 * @description
 * What one window of the editor tells the others
 */
export const EWindowMessage = {

  /**
   * @description
   * It is about to take a project over, and asks the window that has it to keep what it has yet to keep
   */
  ASK: "ask",

  /**
   * @description
   * What the window that has the project answers: whether everything of it was kept
   */
  ANSWER: "answer",

  /**
   * @description
   * The browser kept a project, as it is listed from now on
   */
  KEPT: "kept",

  /**
   * @description
   * A project is gone from the browser
   */
  GONE: "gone",

  /**
   * @description
   * The game's files the browser keeps are others now, or are gone
   */
  GAME: "game",
} as const;

export type TWindowMessage = (typeof EWindowMessage)[keyof typeof EWindowMessage];
