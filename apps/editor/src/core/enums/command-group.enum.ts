/**
 * @description
 * The groups commands are listed in, each named after what its commands act on
 */
export const ECommandGroup = {

  /**
   * @description
   * Commands that open, save and create projects, and the ones that open the settings and install the editor
   */
  FILE: "file",

  /**
   * @description
   * Commands that act on the document as a whole
   */
  DOCUMENT: "document",

  /**
   * @description
   * Commands that change what the document holds or what is selected in it
   */
  EDIT: "edit",

  /**
   * @description
   * Commands that change where the selected TextDraws are: in the order the game draws them, and on the canvas
   */
  ARRANGE: "arrange",

  /**
   * @description
   * Commands that change how the editor is laid out and how the document is looked at, and nothing of the document
   */
  VIEW: "view",

  /**
   * @description
   * Commands that choose what the pointer does on the canvas
   */
  TOOL: "tool",
} as const;

export type TCommandGroup = (typeof ECommandGroup)[keyof typeof ECommandGroup];
