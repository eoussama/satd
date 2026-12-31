/**
 * @description
 * The at-words a sheet has
 */
export const ESheetAtWord = {
  /**
   * @description
   * Opens a group
   */
  GROUP: "@group",

  /**
   * @description
   * Names the document
   */
  NAME: "@name",

  /**
   * @description
   * Opens a palette, which holds named colors
   */
  PALETTE: "@palette",
} as const;

export type TSheetAtWord = (typeof ESheetAtWord)[keyof typeof ESheetAtWord];
