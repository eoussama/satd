import type { IPawnDefine, IPawnIssue, IPawnNamed } from "../types/index.ts";

import { RESERVED_WORDS } from "../consts/index.ts";
import { EPawnIssueCode } from "../enums/index.ts";
import { createPawnIssue } from "./issue.helper.ts";



/*
 * How a color is written by its name.
 *
 * A #define puts its value in the place of every word of the script that is called so. One in small letters, such as gold, breaks each script that has
 * a variable of that name, so what is defined here is in capitals and starts with COLOR_. The compiler keeps the whole of such a name, however long it is:
 * the 31 characters of a variable do not go for it. See "Colors by their names" in docs/scripting.md.
 */

/**
 * @description
 * What the name of a #define line starts with, unless the name of the color does already
 */
const START = "COLOR_";

/**
 * @description
 * The name of a color that starts as the ones in scripts do, in either spelling
 */
const STARTED = /^colou?r_/i;

/**
 * @description
 * What stands for something colors belong to whose name has no letter and no digit
 */
const NAMELESS = "PALETTE";

/**
 * @description
 * The names colors were given in the code
 */
export interface IPawnDefined {

  /**
   * @description
   * The name of each color that is written, by its key
   */
  readonly names: ReadonlyMap<string, string>;

  /**
   * @description
   * What is to be told of the ones that could not have the name they are to have
   */
  readonly issues: ReadonlyArray<IPawnIssue>;
}

/**
 * @description
 * Write a name the way a #define line has it: in capitals, without accents, and with an underscore for whatever is no letter, digit or underscore
 *
 * @param name - The name
 * @returns The name in capitals
 */
function toCapitals(name: string): string {
  return name.normalize("NFD").replaceAll(/\p{M}/gu, "").trim().replaceAll(/\W+/g, "_").toUpperCase();
}

/**
 * @description
 * Check if a name is one a script defines as it is: in capitals, with a letter among them, and none the compiler has a use for
 *
 * @param name - The name
 * @returns True if it is, false otherwise
 */
function isDefineName(name: string): boolean {
  return /^[A-Z_][A-Z\d_]*$/.test(name) && /[A-Z]/.test(name) && !RESERVED_WORDS.includes(name);
}

/**
 * @description
 * Give the name the #define line of a color has: COLOR_ and the name in capitals. One in capitals already is a script's own and stays as it is,
 * and one that starts with color_ gets no second one.
 *
 * @param name - What the color is called
 * @param heading - What it belongs to, whose name is then part of it, or nothing for the name alone
 * @returns The name, such as COLOR_GOLD or COLOR_SHOP_GOLD
 */
export function toDefineName(name: string, heading?: string): string {
  const capitals = toCapitals(name);
  const word = heading === undefined ? "" : toCapitals(heading).replaceAll(/^_+|_+$/g, "");
  const front = heading === undefined ? "" : `${word === "" ? NAMELESS : word}_`;

  if (isDefineName(name)) {
    return /^\d/.test(front) ? `_${front}${name}` : `${front}${name}`;
  }

  const start = STARTED.exec(capitals)?.[0] ?? "";

  return `${start === "" ? START : start}${front}${capitals.slice(start.length)}`;
}

/**
 * @description
 * Name the #define lines of the colors that are written. Where colors that belong to two things would be called the same, each has the name of what it belongs to
 * in its own. A name the code has for something else gives way: the color gets the first number that makes it one of its own, which is told.
 *
 * @param defines - The colors that are written
 * @param taken - The names the code around them has
 * @returns The name of each, and what is to be told
 */
export function nameDefines(defines: ReadonlyArray<IPawnDefine>, taken: Iterable<string>): IPawnDefined {
  const known = new Set([...RESERVED_WORDS, ...taken]);
  const headings = new Map<string, Set<string>>();
  const names = new Map<string, string>();
  const issues: Array<IPawnIssue> = [];

  for (const { heading, name } of defines) {
    const wished = toDefineName(name);

    headings.set(wished, (headings.get(wished) ?? new Set()).add(heading));
  }

  for (const { heading, key, name } of defines) {
    const isShared = (headings.get(toDefineName(name))?.size ?? 0) > 1;
    const wished = toDefineName(name, isShared ? heading : undefined);
    let free = wished;

    for (let count = 2; known.has(free); count++) {
      free = `${wished}_${count}`;
    }

    known.add(free);
    names.set(key, free);

    if (free !== wished) {
      issues.push(createPawnIssue(EPawnIssueCode.NAME_CHANGED, `${name}${heading.trim() === "" ? "" : ` of ${heading}`} is written as ${free}, since the code has the name ${wished} already.`));
    }
  }

  return { names, issues };
}

/**
 * @description
 * Write what an argument passes for a color by its name. An alpha of its own is put into the color where the code runs,
 * so that another value in the #define line is another color there too.
 *
 * @param name - The name the color has in the code
 * @param named - What the argument is written with
 * @returns The argument, such as COLOR_GOLD or (COLOR_GOLD & 0xFFFFFF00) | 0x80
 */
export function writeDefined(name: string, named: IPawnNamed): string {
  const { alpha } = named;

  return alpha === undefined ? name : `(${name} & 0xFFFFFF00) | 0x${(alpha & 0xFF).toString(16).toUpperCase().padStart(2, "0")}`;
}
