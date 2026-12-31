/**
 * @description
 * The dialogs work goes out of the editor and comes into it through. One is open at a time.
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
} as const;

export type TDialog = (typeof EDialog)[keyof typeof EDialog];
