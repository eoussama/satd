/**
 * @description
 * Props of the DocumentName component
 */
export interface IDocumentNameProps {

  /**
   * @description
   * The name the document has, which the field starts with
   */
  name: string;

  /**
   * @description
   * Called with what was typed when the user is done: on Enter, and when the field loses the focus
   *
   * @param name - The name as it was typed
   * @param left - Whether the field was left for something else, which has the focus now, rather than closed with Enter
   */
  onCommit: (name: string, left: boolean) => void;

  /**
   * @description
   * Called when the user gives up on renaming, with Escape
   */
  onCancel: () => void;
}
