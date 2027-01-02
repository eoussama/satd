import { toPlainScript, toPlainSheet } from "./code.helper.ts";
import { toUnfenced } from "./fence.helper.ts";



/**
 * @description
 * Write every end of a line the one way
 *
 * @param text - The text
 * @returns The text, each line of which ends with a line feed
 */
function toLines(text: string): string {
  return text.replaceAll(/\r\n?/g, "\n");
}

/**
 * @description
 * Tell what is meant by the text of a document that comes from elsewhere, as from a file or a chat
 *
 * @param text - The text, as it was read
 * @returns The text that is meant, each line of which ends with a line feed
 */
export function toMeantSheet(text: string): string {
  return toLines(toPlainSheet(toUnfenced(text)));
}

/**
 * @description
 * Tell what is meant by Pawn code that comes from elsewhere, as from a file or a chat
 *
 * @param source - The code, as it was read
 * @returns The code that is meant, each line of which ends with a line feed
 */
export function toMeantScript(source: string): string {
  return toLines(toPlainScript(toUnfenced(source)));
}
