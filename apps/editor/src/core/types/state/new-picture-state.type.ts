/**
 * @description
 * The state of the user's own picture that new projects are laid over. The browser keeps the picture, and this tells that it keeps another one,
 * or none, so that whatever shows it reads it again.
 */
export interface INewPictureState {

  /**
   * @description
   * How many times it was changed since the window opened
   */
  turn: number;

  /**
   * @description
   * Take note that the browser keeps another one, or none
   */
  change: () => void;
}
