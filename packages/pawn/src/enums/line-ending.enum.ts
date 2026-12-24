/**
 * @description
 * The ways a line of code ends
 */
export const ELineEnding = {
  /**
   * @description
   * A line feed
   */
  LF: "\n",

  /**
   * @description
   * A carriage return and a line feed, which is what the in-game editors write
   */
  CRLF: "\r\n",
} as const;

export type TLineEnding = (typeof ELineEnding)[keyof typeof ELineEnding];
