import { getIndentUnit } from "@satd/dsl";



/**
 * @description
 * What is looked at to tell what a text indents by: a comment and a text, which are passed over, and the blanks a line starts with
 */
const PIECES = /\/\*[\s\S]*?(?:\*\/|(?![\s\S]))|\/\/.*|"(?:\\.|[^"\\\n])*"?|^[ \t]+(?=[^\s/])/gm;

/**
 * @description
 * How much of a text is looked at, in characters. A text that has indented nothing by then is taken for one that does not.
 */
const REACH = 20_000;

/**
 * @description
 * Tell what a text indents by. The package goes by the first line that is indented, which can be the second line of a comment
 * and tells nothing of the rules: here the comments are left out before it is asked.
 *
 * @param source - The text
 * @returns The blanks, or two spaces for a text that indents nothing
 */
export function readIndentUnit(source: string): string {
  for (const [piece] of source.slice(0, REACH).matchAll(PIECES)) {
    if (/^[ \t]/.test(piece)) {
      return piece;
    }
  }

  return getIndentUnit("");
}
