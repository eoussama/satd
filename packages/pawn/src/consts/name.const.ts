import { MAX_NAME_LENGTH as MAX_VARIABLE_NAME_LENGTH, RESERVED_NAMES } from "@satd/model";



/**
 * @description
 * How many characters of a name the compiler keeps.
 * It cuts a longer name down to them with a warning, so two names that start with the same 31 are one symbol.
 * It is the model's limit on the name of a TextDraw, which is the variable it is exported as.
 */
export const MAX_NAME_LENGTH = MAX_VARIABLE_NAME_LENGTH;

/**
 * @description
 * The names the compiler has a use for before a script declares anything, which no variable can be named:
 * the words it keeps for itself, and the constants it declares itself, such as true and cellmax.
 * They are the model's, which refuses them as the name of a TextDraw.
 */
export const RESERVED_WORDS: ReadonlyArray<string> = RESERVED_NAMES;

/**
 * @description
 * The name given to what has none, or none that a Pawn symbol can be made of
 */
export const FALLBACK_NAME = "TextDraw";
