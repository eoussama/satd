/**
 * @description
 * What can be done to a TextDraw on the canvas and written back into a sheet.
 * See "Writing a change back" in docs/dsl.md.
 */
export const ESheetEditKind = {
  /**
   * @description
   * Give some fields of a TextDraw other values
   */
  SET: "set",

  /**
   * @description
   * Put a new TextDraw into the order
   */
  ADD: "add",

  /**
   * @description
   * Take a TextDraw out
   */
  REMOVE: "remove",

  /**
   * @description
   * Give a TextDraw another name, under the same id
   */
  RENAME: "rename",

  /**
   * @description
   * Put a TextDraw at another place in the order
   */
  MOVE: "move",
} as const;

export type TSheetEditKind = (typeof ESheetEditKind)[keyof typeof ESheetEditKind];
