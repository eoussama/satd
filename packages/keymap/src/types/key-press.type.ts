/**
 * @description
 * A key press, as far as a shortcut is read from it: the part of a browser's keyboard event that tells
 * which key went down and what was held. A keyboard event is one, so it is given as it is.
 */
export interface IKeyPress {

  /**
   * @description
   * What the key types on the layout in use, such as "a" or "?", or what it is called when it types nothing, such as "Enter"
   */
  readonly key: string;

  /**
   * @description
   * The place of the key on the keyboard, called after what a US keyboard has there, such as "KeyA", "Digit1" or "Slash".
   * It is the same whatever the layout types with the key.
   */
  readonly code: string;

  /**
   * @description
   * Whether Control is held
   */
  readonly ctrlKey: boolean;

  /**
   * @description
   * Whether Command is held on an Apple keyboard, or the Windows key on another
   */
  readonly metaKey: boolean;

  /**
   * @description
   * Whether Shift is held
   */
  readonly shiftKey: boolean;

  /**
   * @description
   * Whether Alt is held, which Apple keyboards call Option
   */
  readonly altKey: boolean;
}
