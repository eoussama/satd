/**
 * @description
 * The tabs of the panel that shows the document as text
 */
export const ESheetTab = {

  /**
   * @description
   * The text of the document, which is typed in
   */
  TEXT: "text",

  /**
   * @description
   * The Pawn code the document is exported as, which is read
   */
  PAWN: "pawn",
} as const;

export type TSheetTab = (typeof ESheetTab)[keyof typeof ESheetTab];
