/**
 * @description
 * How many characters of a name the compiler keeps.
 * It cuts a longer name down to them with a warning, so two names that start with the same 31 are one symbol.
 */
export const MAX_NAME_LENGTH = 31;

/**
 * @description
 * The words the compiler keeps for itself, which no variable can be named
 */
export const RESERVED_WORDS: ReadonlyArray<string> = [
  "__addressof",
  "__emit",
  "assert",
  "break",
  "case",
  "char",
  "const",
  "continue",
  "default",
  "defined",
  "do",
  "else",
  "enum",
  "exit",
  "for",
  "forward",
  "goto",
  "if",
  "native",
  "new",
  "operator",
  "public",
  "return",
  "sizeof",
  "sleep",
  "state",
  "static",
  "stock",
  "switch",
  "tagof",
  "while",
];

/**
 * @description
 * The name given to what has none, or none that a Pawn symbol can be made of
 */
export const FALLBACK_NAME = "TextDraw";
