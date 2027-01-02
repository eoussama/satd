/**
 * @description
 * The ways a byte above 127, where the game has its accented letters, is written in a string
 */
export const EAccentStyle = {
  /**
   * @description
   * As an escape, such as \xAE; with its semicolon.
   * It reaches the game as the same byte whatever encoding the file is saved in.
   */
  ESCAPED: "escaped",

  /**
   * @description
   * As the character Windows-1252 has at that byte, which is what older tools write.
   * It is right only in a file saved as Windows-1252. The five bytes that have no character there are still written as escapes,
   * and so are 0x97 and 0xA5, which become a backslash where code is copied on a computer with Japanese letters.
   */
  RAW: "raw",
} as const;

export type TAccentStyle = (typeof EAccentStyle)[keyof typeof EAccentStyle];
