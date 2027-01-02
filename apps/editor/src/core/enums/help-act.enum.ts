/**
 * @description
 * What a button of the help does
 */
export const EHelpAct = {

  /**
   * @description
   * Open the settings where the folder of the game is given
   */
  GAME_FILES: "game-files",

  /**
   * @description
   * Go to the start page, where the templates are
   */
  TEMPLATES: "templates",

  /**
   * @description
   * Copy the guide for AI chats
   */
  COPY_GUIDE: "copy-guide",

  /**
   * @description
   * Open the reference of the text format, which is in English
   */
  REFERENCE: "reference",

  /**
   * @description
   * Open the page of the server that gives an AI app the tools of the editor, which is in English
   */
  AI_TOOLS: "ai-tools",
} as const;

/**
 * @description
 * Something a button of the help does
 */
export type THelpAct = (typeof EHelpAct)[keyof typeof EHelpAct];
