import { MAX_NAME_LENGTH, RESERVED_NAMES } from "../consts/index.ts";



/**
 * @description
 * Check if a name is one a Pawn variable can have, which is what a TextDraw's name is exported as.
 * The compiler reads a name from the letters a to z in either case, digits, underscores and at signs,
 * and from no other character: not a space, not a letter with an accent. A name cannot start with a digit.
 * Here it cannot start with an at sign either: the compiler makes a variable public when its name does,
 * and refuses an array that is public, which is what a per-player TextDraw is kept in.
 * An underscore alone is no name to the compiler, which keeps 31 characters of a name and cuts the rest,
 * and a name it has a use for already cannot be declared again.
 * Whether an include of the script has the name is not known here.
 *
 * @param name - The name to check
 * @returns True if a Pawn variable can have the name, false otherwise
 */
export function isVariableName(name: string): boolean {
  return /^[a-z_][\w@]*$/i.test(name)
    && name !== "_"
    && name.length <= MAX_NAME_LENGTH
    && !RESERVED_NAMES.includes(name);
}
