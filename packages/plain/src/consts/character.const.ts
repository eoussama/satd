/*
 * The characters keyboards, systems, pages and files bring that look like a plain one and are another, or that do not show at all,
 * and what is meant by each. Nobody can tell them from the plain ones by looking, and neither Pawn, nor the text of a document,
 * nor the game knows them.
 *
 * | What comes in                          | From where                                                                                   | What is meant       |
 * | -------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------- |
 * | A space of another kind                | macOS with Option held, Linux with AltGr held (U+00A0, U+202F on French layouts), pages, PDF | A space             |
 * | A tab, in a field                      | Code that is copied                                                                          | A space             |
 * | Curly quotes and guillemets            | macOS and iOS in place of straight ones, chats, Word                                         | A straight quote    |
 * | Long dashes, the minus sign            | macOS and iOS in place of two hyphens, Word, calculators                                     | Hyphens             |
 * | An ellipsis                            | macOS and iOS in place of three points                                                       | Three points        |
 * | Full width letters, digits and signs   | Input methods of Chinese, Japanese and Korean                                                | The ones of ASCII   |
 * | Two letters in one, such as ﬁ          | PDF                                                                                          | The letters         |
 * | Marks of direction, zero width spaces  | Pages, chats, languages written from right to left                                           | Nothing             |
 * | A soft hyphen, control characters      | Pages, PDF, terminals                                                                        | Nothing             |
 * | U+FEFF                                 | The start of files of Windows, copied along                                                  | Nothing             |
 * | U+2028, U+2029, a lone CR, CR LF       | Pages, older files of a Mac, Windows                                                         | The end of a line   |
 * | A letter and its accent in two pieces  | macOS, in names of files above all, and some keyboards                                       | The letter in one   |
 *
 * Which of them count where is for the helpers of this package to say. A character that is written as an escape is meant, and stays.
 */

/**
 * @description
 * List the characters from one to another, both included
 *
 * @param first - The number of the first
 * @param last - The number of the last
 * @returns The characters
 */
function list(first: number, last: number): Array<string> {
  return Array.from({ length: last - first + 1 }, (_, index) => String.fromCharCode(first + index));
}

/**
 * @description
 * Pair characters with what is meant by all of them
 *
 * @param characters - The characters
 * @param plain - What is meant
 * @returns The pairs
 */
function toPairs(characters: Iterable<string>, plain: string): Array<readonly [character: string, plain: string]> {
  return Array.from(characters, character => [character, plain] as const);
}

/**
 * @description
 * How far the full width form of a sign is from the sign of ASCII it is a form of
 */
const FULL_WIDTH_OFFSET = 0xFEE0;

/**
 * @description
 * The spaces that are not the one of ASCII. They show as one, most of them of the same width.
 */
export const ODD_SPACES: ReadonlyArray<string> = ["\u00A0", "\u1680", ...list(0x2000, 0x200A), "\u202F", "\u205F", "\u3000"];

/**
 * @description
 * The characters that join the letters and the pictures around them, or choose how one looks. They mean nothing to the game or to Pawn,
 * and are part of how some languages and pictures are written: a name that is free to be anything keeps them.
 */
export const JOINERS: ReadonlyArray<string> = ["\u200C", "\u200D", "\u034F", ...list(0xFE00, 0xFE0F)];

/**
 * @description
 * The characters that do not show and mean nothing anywhere: control characters, the soft hyphen, zero width spaces,
 * marks of direction, and what stands where a picture was. The tab and the ends of lines are none of them.
 */
export const SILENT_CHARACTERS: ReadonlyArray<string> = [
  ...list(0x00, 0x08),
  ...list(0x0E, 0x1F),
  ...list(0x7F, 0x9F),
  "\u00AD",
  "\u061C",
  "\u180E",
  "\u200B",
  "\u200E",
  "\u200F",
  ...list(0x202A, 0x202E),
  ...list(0x2060, 0x206F),
  "\uFEFF",
  "\uFFFC",
];

/**
 * @description
 * The dashes that stand for a minus where a number is written, whichever a system or a page puts there
 */
export const DASHES = "\u2010\u2011\u2012\u2013\u2014\u2015\u2043\u2212\uFE63\uFF0D";

/**
 * @description
 * The quotes that are not the double one of ASCII, with the ones of French and German among them
 */
export const DOUBLE_QUOTES = "\u201C\u201D\u201E\u201F\u2033\u00AB\u00BB\u301D\u301E\u301F\uFF02";

/**
 * @description
 * The quotes that are not the single one of ASCII, with the accent that is typed for one
 */
export const SINGLE_QUOTES = "\u2018\u2019\u201A\u201B\u2032\u02BC\u00B4\uFF07";

/**
 * @description
 * What is meant by each character that is not what it looks like, in a field and in code: something of ASCII, the end of a line, or nothing.
 * A character that is not among them means itself.
 */
export const PLAIN_CHARACTERS: ReadonlyMap<string, string> = new Map([
  ...Array.from(list(0xFF01, 0xFF5E), full => [full, String.fromCharCode(full.charCodeAt(0) - FULL_WIDTH_OFFSET)] as const),
  ...toPairs(ODD_SPACES, " "),
  ...toPairs("\t\v\f", " "),
  ...toPairs("\u2028\u2029", "\n"),
  ...toPairs([...SILENT_CHARACTERS, ...JOINERS], ""),
  ...toPairs(DOUBLE_QUOTES, "\""),
  ...toPairs(SINGLE_QUOTES, "'"),
  ...toPairs(DASHES, "-"),
  // A system writes the long ones in place of two hyphens.
  ...toPairs("\u2014\u2015", "--"),
  ...toPairs("\u2026", "..."),
  ...toPairs("\u2044\u2215", "/"),
  ...toPairs("\u2217", "*"),
  ...toPairs("\u2236", ":"),
  ...toPairs("\u02DC\u223C", "~"),
  ...toPairs("\u2039", "<"),
  ...toPairs("\u203A", ">"),
  ...toPairs("\u3001", ","),
  ...toPairs("\u3002", "."),
  ...Array.from(list(0xFB00, 0xFB06), letters => [letters, letters.normalize("NFKC")] as const),
]);

/**
 * @description
 * What comes nearest to a letter or a sign the game does not have and nothing else tells: the letters that are no letter with an accent,
 * and the arrows, which are pictures of a button to the game. A letter with an accent is nearest to the letter.
 */
export const NEAREST_CHARACTERS: Readonly<Record<string, string>> = {
  "\u0141": "L",
  "\u0142": "l",
  "\u00D8": "O",
  "\u00F8": "o",
  "\u0110": "D",
  "\u0111": "d",
  "\u00D0": "D",
  "\u00F0": "d",
  "\u00DE": "Th",
  "\u00FE": "th",
  "\u0126": "H",
  "\u0127": "h",
  "\u0131": "i",
  "\u0152": "OE",
  "\u0153": "oe",
  "\u1E9E": "\u00DF",
  "\u00D7": "x",
  "\u00B7": ".",
  "\u2022": "-",
  "\u00BA": "o",
  "\u00AA": "a",
  "\u2190": "~<~",
  "\u2192": "~>~",
  "\u2191": "~u~",
  "\u2193": "~d~",
};
