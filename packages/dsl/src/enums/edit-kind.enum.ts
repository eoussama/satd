/**
 * @description
 * What can be done to a TextDraw or to a group on the canvas and written back into a sheet.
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

  /**
   * @description
   * Hold TextDraws and groups together in a new group
   */
  GROUP: "group",

  /**
   * @description
   * Take a group apart
   */
  UNGROUP: "ungroup",

  /**
   * @description
   * Give a group another name, under the same id
   */
  RENAME_GROUP: "rename-group",

  /**
   * @description
   * Have other palettes, or the same ones with other names and colors
   */
  PALETTES: "palettes",
} as const;

export type TSheetEditKind = (typeof ESheetEditKind)[keyof typeof ESheetEditKind];
