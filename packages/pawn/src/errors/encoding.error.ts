import { t } from "@satd/language";



/**
 * @description
 * Error returned when a text holds a character that Windows-1252 has no byte for
 */
export class EncodingError extends Error {
  override name = "EncodingError";

  /**
   * @description
   * The first character that has no byte
   */
  readonly character: string;

  /**
   * @description
   * Where that character is in the text, counted in UTF-16 code units from 0
   */
  readonly index: number;

  /**
   * @description
   * Create the error, with a message that tells the character and where it is
   *
   * @param character - The first character that has no byte
   * @param index - Where that character is in the text
   */
  constructor(character: string, index: number) {
    super(t("pawn.theTextCannotBeSavedAsWindows", { character, index }));

    this.character = character;
    this.index = index;
  }
}
