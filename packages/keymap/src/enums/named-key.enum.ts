/**
 * @description
 * The keys a shortcut calls by a name, since they type nothing that could be written in their place.
 * Every other key is written as what it types, a letter, a digit or a symbol, or as f1 to f24.
 * The names are the ones browsers give the keys, in lower case,
 * but for space and plus, which browsers give as the characters they type.
 */
export const ENamedKey = {
  /**
   * @description
   * The space bar
   */
  SPACE: "space",

  /**
   * @description
   * Enter, the numpad's included, which Apple keyboards call Return
   */
  ENTER: "enter",

  /**
   * @description
   * Escape
   */
  ESCAPE: "escape",

  /**
   * @description
   * The key that deletes what is before the cursor, which Apple keyboards call Delete
   */
  BACKSPACE: "backspace",

  /**
   * @description
   * The key that deletes what is after the cursor
   */
  DELETE: "delete",

  /**
   * @description
   * Tab
   */
  TAB: "tab",

  /**
   * @description
   * The up arrow
   */
  ARROW_UP: "arrowup",

  /**
   * @description
   * The down arrow
   */
  ARROW_DOWN: "arrowdown",

  /**
   * @description
   * The left arrow
   */
  ARROW_LEFT: "arrowleft",

  /**
   * @description
   * The right arrow
   */
  ARROW_RIGHT: "arrowright",

  /**
   * @description
   * Home
   */
  HOME: "home",

  /**
   * @description
   * End
   */
  END: "end",

  /**
   * @description
   * Page Up
   */
  PAGE_UP: "pageup",

  /**
   * @description
   * Page Down
   */
  PAGE_DOWN: "pagedown",

  /**
   * @description
   * The key that types +, the numpad's included.
   * It is the one symbol with a name, since + is what joins the parts of a shortcut written as text.
   */
  PLUS: "plus",
} as const;

export type TNamedKey = (typeof ENamedKey)[keyof typeof ENamedKey];
