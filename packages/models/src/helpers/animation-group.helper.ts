import type { TNullable } from "@eoussama/core";

import type { IAnimationGroup, IAnimationGroups, ILineProblem } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { MAX_LINE_LENGTH, PLAYER_ANIMATION_GROUP } from "../consts/index.ts";
import { cleanLine, readLines, scanLine, scanValues } from "./line.helper.ts";



/**
 * @description
 * The word that ends the list of a group, alone on its line
 */
const LIST_END = "end";

/**
 * @description
 * What a line starts with when it is a comment
 */
const COMMENT = "#";

/**
 * @description
 * A group while its list is being read
 */
interface IOpenGroup {

  /**
   * @description
   * The line the group starts on
   */
  readonly line: number;

  /**
   * @description
   * The first line of the group: its name, the name of its file, a word the game has no use for,
   * and how many animations it has. It is null when the line does not hold them all.
   */
  readonly head: TNullable<readonly [name: string, fileName: string, type: string, count: number]>;

  /**
   * @description
   * The names read so far
   */
  readonly names: Array<string>;
}

/**
 * @description
 * Make a group of what was read of it, and say what is wrong with it if anything is
 *
 * @param open - What was read of the group
 * @returns The group, unless its first line did not give one, and what is wrong with it
 */
function closeGroup(open: IOpenGroup): IAnimationGroups {
  const { line, head, names } = open;

  if (isNil(head)) {
    return { groups: [], problems: [{ line, message: "The first line of a group holds a name, the name of a file, a word and a number, and this one does not" }] };
  }

  const [name, fileName, , count] = head;
  const problems: ReadonlyArray<ILineProblem> = names.length === count
    ? []
    : [{ line, message: `The group ${name} says it has ${count} animations and lists ${names.length}` }];

  return { groups: [{ name, fileName, animations: names.slice(0, Math.max(count, 0)) }], problems };
}

/**
 * @description
 * Read the game's list of animation groups, data/animgrp.dat, the way the game reads it: line by line, with commas
 * for spaces. An empty line and a comment are skipped. A group starts with a line of four values, and the names
 * of its animations follow, one to a line, up to a line that says end and no more.
 * The game has room for as many names as the first line of a group counts, so the ones beyond that are left out.
 * The last group of a file counts without its end.
 * See "Which animation" in docs/models.md.
 *
 * @param bytes - The bytes of the file
 * @returns The groups in order, and what is wrong with lines of the file
 */
export function parseAnimationGroups(bytes: Uint8Array): IAnimationGroups {
  const closed: Array<IAnimationGroups> = [];
  let open: TNullable<IOpenGroup> = null;

  for (const { number, text } of readLines(bytes, MAX_LINE_LENGTH)) {
    const line = cleanLine(text);
    const [word] = scanValues(line, "s");

    if (isNil(word) || line.startsWith(COMMENT)) {
      continue;
    }

    if (isNil(open)) {
      open = { line: number, head: scanLine(line, "sssd"), names: [] };
    }
    else if (word === LIST_END) {
      closed.push(closeGroup(open));
      open = null;
    }
    else {
      open.names.push(String(word));
    }
  }

  if (!isNil(open)) {
    closed.push(closeGroup(open));
  }

  return { groups: closed.flatMap(({ groups }) => groups), problems: closed.flatMap(({ problems }) => problems) };
}

/**
 * @description
 * Find the animation group a skin is defined with, the way the game does: the first group of the name, with regard
 * to case. The group of the player comes first, since the game has it built in.
 *
 * @param list - The game's list of animation groups
 * @param name - The name of the group, which the definition of the skin gives
 * @returns The group, or null when neither the game nor its list has one of the name
 */
export function findAnimationGroup(list: IAnimationGroups, name: string): TNullable<IAnimationGroup> {
  return [PLAYER_ANIMATION_GROUP, ...list.groups].find(group => group.name === name) ?? null;
}
