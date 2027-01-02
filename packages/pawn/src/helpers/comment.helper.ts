import type { TNullable } from "@eoussama/core";
import type { IGroup } from "@satd/model";

import type { TAccentStyle } from "../enums/index.ts";
import type { IPawnExportOptions, IPawnHeading, IPawnPart } from "../types/index.ts";
import type { TWrittenAs } from "./piece.helper.ts";

import { listGroupsAround, readHolders } from "@satd/model";
import { MAX_COMMENT_LENGTH } from "../consts/index.ts";
import { EAccentStyle } from "../enums/index.ts";
import { toCp1252Byte } from "./encoding.helper.ts";
import { describePiece } from "./piece.helper.ts";



/**
 * @description
 * What of the options of an export says how what stands over a group is written
 */
type THeadingOptions = Pick<IPawnExportOptions, "accents" | "comments" | "groups"> & TWrittenAs;

/**
 * @description
 * Write a text as a comment of one line, whatever is in the text.
 *
 * - Whatever ends a line, and whatever has no look of its own and could turn around what is read, is a space there.
 * - A backslash at the end is left out: the compiler takes the next line with a line that ends in one, in a comment as well,
 *   and what stood in that line would be gone.
 * - A text that is longer than a comment is to be is cut.
 * - Where accented letters are written as they are, the file is one of Windows-1252, and a character it does not have is a question mark:
 *   the letters of the texts could not be written for it otherwise.
 *
 * @param text - The text
 * @param accents - How the code writes accented letters
 * @returns The comment, or null when nothing of the text is left to write
 */
export function writeComment(text: string, accents: TAccentStyle): TNullable<string> {
  const characters = Array.from(text.replaceAll(/[\p{Cc}\p{Cf}\p{Cs}\p{Z}]+/gu, " ").trim());
  const cut = characters.length > MAX_COMMENT_LENGTH ? [...characters.slice(0, MAX_COMMENT_LENGTH - 3), ".", ".", "."] : characters;
  const written = accents === EAccentStyle.RAW ? cut.map(character => toCp1252Byte(character) === null ? "?" : character) : cut;
  const line = written.join("").replace(/[\\ ]+$/, "");

  return line === "" ? null : `// ${line}`;
}

/**
 * @description
 * Write what stands over the TextDraws of a group: its name, and of what is ready-made what a script has to know of it
 *
 * @param group - The group
 * @param parts - What of the group is written, as the code has it
 * @param options - How comments, numbers and colors are written
 * @returns The lines, none for a group without a name that says nothing more
 */
function writeHeading(group: IGroup, parts: ReadonlyArray<IPawnPart>, options: THeadingOptions): ReadonlyArray<string> {
  const { accents } = options;
  const { id, name, piece } = group;
  const line = writeComment(name, accents);
  // What a script calls something by can go on over several lines, and a comment cannot.
  const [lead, lines] = (piece === undefined ? null : describePiece({ id, piece }, parts.map(part => ({ ...part, handle: part.handle.replaceAll(/\s*[\r\n]\s*/g, " ") })), options)) ?? [null, []];
  const first = lead === null ? line : line === null ? `// ${lead}` : `${line}, ${lead}`;

  return [...first === null ? [] : [first], ...lines.map(said => `// ${said}`)];
}

/**
 * @description
 * Make what tells which comments stand over a TextDraw: the names of the groups it is in. What a group has is the very same
 * for each TextDraw in it, by which the first of them is told from the others.
 *
 * @param options - Whether there are comments, the groups, and how accented letters, numbers and colors are written
 * @param parts - The TextDraws that are written, as the code has them
 * @returns What gives the comments over a TextDraw by its group, from the group farthest out to the one it is right in
 */
export function createHeadings(options: THeadingOptions, parts: ReadonlyArray<IPawnPart> = []): (group: TNullable<string>) => ReadonlyArray<IPawnHeading> {
  const { comments, groups } = options;
  const known = new Map<string, ReadonlyArray<IPawnHeading>>();
  const holders = groups.some(({ piece }) => piece !== undefined) ? readHolders(groups) : new Map<string, string>();

  const headings = new Map((comments ? groups : []).flatMap((group) => {
    const lines = writeHeading(group, group.piece === undefined ? [] : parts.filter(({ textdraw }) => textdraw.part !== undefined && holders.get(textdraw.group ?? "") === group.id), options);

    return lines.length === 0 ? [] : [[group.id, { lines }] as const];
  }));

  return (group) => {
    if (group === null || headings.size === 0) {
      return [];
    }

    const found = known.get(group) ?? listGroupsAround({ groups }, group).flatMap(id => headings.get(id) ?? []);

    known.set(group, found);

    return found;
  };
}
