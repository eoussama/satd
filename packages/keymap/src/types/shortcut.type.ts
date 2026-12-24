/**
 * @description
 * A keyboard shortcut: the modifiers held, and the one key pressed with them.
 * It says nothing of a platform, so one set of defaults and one saved file serve them all.
 */
export interface IShortcut {

  /**
   * @description
   * Whether the main modifier of the platform is held: Command on Apple's, Control on the others
   */
  readonly mod: boolean;

  /**
   * @description
   * Whether Alt is held, which Apple keyboards call Option
   */
  readonly alt: boolean;

  /**
   * @description
   * Whether Shift is held.
   * It never is with a symbol: Shift is part of what types one,
   * so "?" is one shortcut on a keyboard that needs Shift for it and on one that does not.
   */
  readonly shift: boolean;

  /**
   * @description
   * The key: a letter from a to z in lower case, a digit, f1 to f24, one of the named keys,
   * or one of the symbols ASCII has, written as itself
   */
  readonly key: string;
}
