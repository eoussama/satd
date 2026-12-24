/**
 * @description
 * A text as the bytes the game draws it from
 */
export interface IEncodedText {

  /**
   * @description
   * One byte for each character of the text, a question mark for a character the game has no byte for
   */
  readonly bytes: ReadonlyArray<number>;

  /**
   * @description
   * The characters the game has no byte for, each once and in the order they come in the text
   */
  readonly rejected: ReadonlyArray<string>;
}

/**
 * @description
 * The text a run of the game's bytes stands for
 */
export interface IDecodedText {

  /**
   * @description
   * One character for each byte, a question mark for a byte that stands for no character
   */
  readonly text: string;

  /**
   * @description
   * The bytes that stand for no character, each once and in the order they come
   */
  readonly rejected: ReadonlyArray<number>;
}
