/**
 * @description
 * What a key does to a level of the command menu that waits for a shortcut to be pressed
 */
export const EMenuPress = {

  /**
   * @description
   * Nothing yet, as a modifier alone does: the level goes on waiting
   */
  WAIT: "wait",

  /**
   * @description
   * It is, or completes, the shortcut that was waited for: the level is done
   */
  DONE: "done",

  /**
   * @description
   * It gives up on the shortcut: the level is left
   */
  LEAVE: "leave",
} as const;

export type TMenuPress = (typeof EMenuPress)[keyof typeof EMenuPress];
