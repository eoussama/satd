import type { TNullable } from "@eoussama/core";
import type { IGroup } from "@satd/model";

import type { TAccentStyle } from "../enums/index.ts";
import type { IPawnExportOptions, IPawnHeading } from "../types/index.ts";

import { listGroupsAround } from "@satd/model";
import { MAX_COMMENT_LENGTH } from "../consts/index.ts";
import { EAccentStyle } from "../enums/index.ts";
import { toCp1252Byte } from "./encoding.helper.ts";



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
 * Make what tells which comments stand over a TextDraw: the names of the groups it is in. What a group has is the very same
 * for each TextDraw in it, by which the first of them is told from the others.
 *
 * @param options - How the TextDraws are written, with their groups
 * @returns What gives the comments for the group a TextDraw is in, that of the outermost group first. A group nobody named has none.
 */
export function createHeadings(options: Pick<IPawnExportOptions, "accents" | "comments" | "groups">): (group: TNullable<string>) => ReadonlyArray<IPawnHeading> {
  const { accents, comments, groups } = options;
  const known = new Map<string, ReadonlyArray<IPawnHeading>>();
  const headings = new Map((comments ? groups : []).flatMap(({ id, name }: IGroup) => {
    const line = writeComment(name, accents);

    return line === null ? [] : [[id, { line }] as const];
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
