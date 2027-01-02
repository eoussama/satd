import type { LANGUAGES } from "../consts/language.const.ts";
import type help from "../help/en.json";
import type english from "../texts/en.json";



/**
 * @description
 * What a text is asked for by. The English file has all of them, and every other language has the same.
 */
export type TTextKey = keyof typeof english;

/**
 * @description
 * Everything the editor says in one language
 */
export type TTexts = Readonly<Record<TTextKey, string>>;

/**
 * @description
 * What a text of the help is asked for by. The English file has all of them, and every other language has the same.
 */
export type THelpKey = keyof typeof help;

/**
 * @description
 * Everything the help says in one language
 */
export type THelpTexts = Readonly<Record<THelpKey, string>>;

/**
 * @description
 * A language the editor speaks, by the tag it goes by everywhere
 */
export type TLanguage = typeof LANGUAGES[number]["id"];

/**
 * @description
 * What is put into the gaps of a text, each by the name of its gap
 */
export type TTextValues = Readonly<Record<string, string | number>>;

/**
 * @description
 * A language with everything that is said in it
 */
export interface ISpoken {

  /**
   * @description
   * The language
   */
  readonly language: TLanguage;

  /**
   * @description
   * Everything that is said in it
   */
  readonly texts: TTexts;
}
