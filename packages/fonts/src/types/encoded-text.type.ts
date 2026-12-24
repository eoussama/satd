/**
 * @description
 * A character of a text that the game's set has no byte for
 */
export interface IUnencodable {

  /**
   * @description
   * Where the character starts in the text, counted in UTF-16 code units from 0
   */
  readonly index: number;

  /**
   * @description
   * The character, which is two code units long when it lies outside the basic plane
   */
  readonly character: string;
}

/**
 * @description
 * A text as the game receives it
 */
export interface IEncodedText {

  /**
   * @description
   * The bytes of the text, one for each character the game's set has a byte for
   */
  readonly bytes: ReadonlyArray<number>;

  /**
   * @description
   * The characters the game's set has no byte for, in the order they come in the text.
   * They are left out of the bytes.
   */
  readonly unencodable: ReadonlyArray<IUnencodable>;
}
