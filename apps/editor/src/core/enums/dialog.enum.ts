/**
 * @description
 * The dialogs work goes out of the editor and comes into it through, and the one the editor is set up in. One is open at a time.
 */
export const EDialog = {

  /**
   * @description
   * The one that writes the project as Pawn code
   */
  EXPORT_PAWN: "export-pawn",

  /**
   * @description
   * The one that reads TextDraws from Pawn code
   */
  IMPORT_PAWN: "import-pawn",

  /**
   * @description
   * The one that paints the game's screen as a picture
   */
  EXPORT_PICTURE: "export-picture",

  /**
   * @description
   * The one that asks how the editor is to start, on the very first use and whenever it is asked for
   */
  SETUP: "setup",

  /**
   * @description
   * The one that shows a template before a project begins with it
   */
  TEMPLATE: "template",

  /**
   * @description
   * The one that asks for the password a link is to have
   */
  LOCK_LINK: "lock-link",

  /**
   * @description
   * The one that asks for the password a link has
   */
  OPEN_LINK: "open-link",
} as const;

export type TDialog = (typeof EDialog)[keyof typeof EDialog];
