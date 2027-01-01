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

  /**
   * @description
   * Opens the settings of a prefab, which each copy of it can have its own of
   */
  SETTINGS: "@settings",
} as const;

export type TSheetAtWord = (typeof ESheetAtWord)[keyof typeof ESheetAtWord];
