import { DASHES, ODD_SPACES, PLAIN_CHARACTERS, SILENT_CHARACTERS } from "../consts/character.const.ts";



/*
 * What is meant by a text that comes in from a keyboard, a paste or a file, by the kind of place it comes into.
 * The characters themselves are listed once, in core/consts/character.const.ts.
 */

/**
 * @description
 * Whatever is not an ordinary character of ASCII or the end of a line. A text without it is what it says, and nearly every text is.
 */
const UNUSUAL = /[^\n\x20-\x7E]/;

/**
 * @description
 * Each unusual character of a text
 */
const EACH_UNUSUAL = /[^\n\x20-\x7E]/g;

/**
 * @description
 * What a name that is free to be anything holds that nobody typed on purpose: each such character, with what is meant by it
 */
const ODD_IN_NAMES: ReadonlyMap<string, string> = new Map([
  ...Array.from("\t\v\f\n\r\u2028\u2029", character => [character, " "] as const),
  ...ODD_SPACES.map(character => [character, " "] as const),
  ...SILENT_CHARACTERS.map(character => [character, ""] as const),
]);

/**
 * @description
 * Any dash that stands for a minus
 */
const EACH_DASH = new RegExp(`[${DASHES}]`, "g");

/**
 * @description
 * Tell what is meant by the dashes that stand where numbers are written, and no words: each is a minus, however long it is
 *
 * @param text - The text, as it came in
 * @returns The text with a minus in place of each
 */
export function toMinus(text: string): string {
  return text.replace(EACH_DASH, "-");
}

/**
 * @description
 * Tell what is meant by a character, in a field of the game's things and in code
 *
 * @param character - The character
 * @returns What is meant: the character itself, others, or nothing
 */
export function toPlainCharacter(character: string): string {
  return PLAIN_CHARACTERS.get(character) ?? character;
}

/**
 * @description
 * Tell what is meant by a text that is typed or pasted where something of the game or of Pawn is written: the text and the name
 * of a TextDraw, a color, a search. What only looks like a character of ASCII is that character, what does not show and means nothing
 * is left out, a letter that comes in pieces is one letter, and a line ends with a line feed. Everything else stays, letters
 * the game does not have among them: those are for whoever reads the text to tell of.
 *
 * @param text - The text, as it came in
 * @returns The text that is meant, which gives itself again
 */
export function toPlainText(text: string): string {
  return UNUSUAL.test(text) ? text.normalize("NFC").replace(/\r\n?/g, "\n").replace(EACH_UNUSUAL, toPlainCharacter) : text;
}

/**
 * @description
 * Tell what is meant by a name that is free to be anything, as that of a project is: only spaces are made plain, and what does not show
 * is left out. Quotes, dashes and the letters of every language are what they are.
 *
 * @param text - The name, as it came in
 * @returns The name that is meant, on one line
 */
export function toPlainName(text: string): string {
  return text.normalize("NFC").replace(/\r\n/g, "\n").replace(/./gsu, character => ODD_IN_NAMES.get(character) ?? character);
}

/**
 * @description
 * Tell what is meant by a text that is typed or pasted where a number is written: any dash is a minus, the digits of Arabic
 * and of Persian are digits, and a space between groups of three digits only parts them. Whether a comma is the decimal point
 * is for what reads the number to say.
 *
 * @param text - The text, as it came in
 * @returns The text that is meant
 */
export function toPlainNumber(text: string): string {
  return toPlainText(toMinus(text))
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, digit => String(digit.charCodeAt(0) & 0xF))
    .replace(/\u066B/g, ".")
    .replace(/\u066C/g, "")
    .replace(/(\d) (?=\d{3}(?:\D|$))/g, "$1");
}
