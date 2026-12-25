/**
 * @description
 * The state of the properties panel that is no setting: what was asked of it from elsewhere, such as from the canvas
 */
export interface IPropertiesState {

  /**
   * @description
   * Whether the field of the text was asked to take the caret, and has not yet
   */
  typing: boolean;

  /**
   * @description
   * Ask the field of the text to take the caret. It does as soon as it shows, also when the panel has yet to open.
   */
  askText: () => void;

  /**
   * @description
   * Take note that the field has the caret
   */
  answer: () => void;
}
