/**
 * @description
 * Props of the ModelNote component
 */
export interface IModelNoteProps {

  /**
   * @description
   * The id of the TextDraw whose model preview the note is about
   */
  id: string;

  /**
   * @description
   * The model number the preview asks for, as the game reads it
   */
  model: number;
}
