/**
 * @description
 * What a key pressed while a shortcut is recorded does to the recording
 */
export const ERecording = {

  /**
   * @description
   * The press makes a shortcut, which is taken as the one recorded
   */
  TAKE: "take",

  /**
   * @description
   * The press makes no shortcut yet, as a modifier pressed alone does, and the recording goes on
   */
  WAIT: "wait",

  /**
   * @description
   * The press gives the recording up, which Escape does
   */
  CANCEL: "cancel",

  /**
   * @description
   * The press is left to the browser, which moves the focus on with Tab, so that the keyboard is never caught in a recording
   */
  LEAVE: "leave",
} as const;

export type TRecording = (typeof ERecording)[keyof typeof ERecording];
