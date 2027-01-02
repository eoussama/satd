/**
 * @description
 * A line that opens or closes a block of code in the answer of a chat, and nothing in the text of a document, in JSON or in Pawn
 */
const FENCE = /^[ \t>]*`{3,}/;

/**
 * @description
 * What a line of prose does not have, and a line of code often has: a brace, or a semicolon at its end
 */
const CODE = /[{}]|;\s*$/;

/**
 * @description
 * Take the code out of the answer of a chat that was copied whole, with what the chat says around it:
 * what stands between lines of three backticks, in one piece when there are several, and to the end when the last is not closed.
 * Where there is code outside of those lines too, they are not a chat's, as in a comment of a script, and nothing is left out.
 *
 * @param source - What was pasted or read
 * @returns The code alone, or everything as it is when no code is marked in it
 */
export function toUnfenced(source: string): string {
  const lines = source.split(/\r\n?|\n/);
  const blocks: Array<Array<string>> = [];
  let isInside = false;

  if (!lines.some(line => FENCE.test(line))) {
    return source;
  }

  for (const line of lines) {
    if (FENCE.test(line)) {
      isInside = !isInside;

      if (isInside) {
        blocks.push([]);
      }
    }
    else if (isInside) {
      blocks.at(-1)?.push(line);
    }
    else if (CODE.test(line)) {
      return source;
    }
  }

  const code = blocks.map(block => block.join("\n")).filter(block => block.trim() !== "").join("\n\n");

  return code === "" ? source : `${code}\n`;
}
