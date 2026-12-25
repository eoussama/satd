/**
 * @description
 * A text as the client keeps it, once it has checked it
 */
export interface ICheckedText {

  /**
   * @description
   * The bytes the client keeps: those of the text, those of an error message it puts in its place,
   * or none when it does not take the text at all
   */
  readonly bytes: ReadonlyArray<number>;

  /**
   * @description
   * Whether the client found a token that starts with the letter k, small or capital.
   * It then has the game put the names of keys in place of the key tokens before the text is printed.
   */
  readonly hasKeyToken: boolean;
}
