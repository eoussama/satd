/*
 * What a text is folded into to be searched, by the command menu and by the search of the layers. It is apart from how well one answers to what is typed,
 * which only the menu asks and is not loaded with the editor.
 */

/**
 * @description
 * A text as it is searched: every letter small and with no accent on it, one for one with those of the text,
 * and where each of its words starts
 */
export interface IFoldedText {

  /**
   * @description
   * The text, letter for letter
   */
  readonly letters: string;

  /**
   * @description
   * Where each word starts, in order. A capital after a small letter starts one, and so does a digit after a letter,
   * so that the parts of a name such as SpeedoMeter2 are words.
   */
  readonly starts: ReadonlyArray<number>;

  /**
   * @description
   * The first letter of each word, one after the other
   */
  readonly initials: string;

  /**
   * @description
   * The words with nothing between them, for one that is typed together that is written apart, such as samp for SA-MP
   */
  readonly joined: string;
}

/**
 * @description
 * What a letter or a digit of any writing is
 */
export const LETTER = /[\p{L}\p{N}]/u;

/**
 * @description
 * A text in the letters of English, with digits and signs, each of which stays a single one when it is made small
 */
// eslint-disable-next-line no-control-regex
const PLAIN = /^[\u0000-\u007F]*$/;

/**
 * @description
 * Check if a character of a folded text is a letter or a digit
 *
 * @param character - The character
 * @returns True if it is, false otherwise
 */
export function isLetter(character: string): boolean {
  return (character >= "a" && character <= "z") || (character >= "0" && character <= "9") || (character > "\u007F" && LETTER.test(character));
}

/**
 * @description
 * Bring a letter to the one it is searched as: small, and without an accent
 *
 * @param letter - The letter
 * @returns The letter it is searched as, which is always a single one
 */
function foldLetter(letter: string): string {
  if (letter <= "\u007F") {
    return letter.toLowerCase();
  }

  return letter.normalize("NFD").charAt(0).toLowerCase().charAt(0);
}

/**
 * @description
 * Fold a text into what it is searched as
 *
 * @param text - The text
 * @returns The folded text
 */
export function foldText(text: string): IFoldedText {
  const starts: Array<number> = [];
  const small = text.toLowerCase();
  // Nearly every name is in plain letters, and is folded as a whole. A letter of another writing can be two once it is small.
  const letters = PLAIN.test(text) ? small : Array.from({ length: text.length }, (_, index) => foldLetter(text.charAt(index))).join("");
  let joined = "";
  let isIn = false;
  let wasDigit = false;
  let wasCapital = false;

  for (let index = 0; index < letters.length; index++) {
    const letter = letters.charAt(index);
    const isOne = isLetter(letter);
    const isDigit = letter >= "0" && letter <= "9";
    const isCapital = isOne && !isDigit && text.charAt(index) !== letter && text.charAt(index) === text.charAt(index).toUpperCase();

    if (isOne && (!isIn || isDigit !== wasDigit || (isCapital && !wasCapital))) {
      starts.push(index);
    }

    if (isOne) {
      joined += letter;
    }

    isIn = isOne;
    wasDigit = isDigit;
    wasCapital = isCapital;
  }

  return { letters, starts, initials: starts.map(start => letters.charAt(start)).join(""), joined };
}
