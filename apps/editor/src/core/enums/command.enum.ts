/**
 * @description
 * The ids of the commands of the editor, each its group and what it does.
 * The user's own shortcuts are kept under these ids, so an id never changes once a build has shipped with it.
 */
export const ECommand = {

  /**
   * @description
   * Undo the last step of the document
   */
  UNDO: "edit.undo",
  /**
   * @description
   * Redo the step that was undone last
   */
  REDO: "edit.redo",
} as const;

export type TCommand = (typeof ECommand)[keyof typeof ECommand];
