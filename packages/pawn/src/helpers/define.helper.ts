import type { TNullable } from "@eoussama/core";

import type { IPawnDefine, IPawnIssue, IPawnNamed, IPawnToken, TPawnConstants } from "../types/index.ts";

import { t } from "@satd/language";
import { findFreeColorName, isColorName, toColorName } from "@satd/model";
import { MAX_NAME_LENGTH, RESERVED_WORDS } from "../consts/index.ts";
import { EPawnIssueCode, EPawnTokenKind, EPawnValue } from "../enums/index.ts";
import { evaluateExpression } from "./expression.helper.ts";
import { createPawnIssue } from "./issue.helper.ts";
import { findPartners, partnerAt, tokenAt } from "./syntax.helper.ts";
import { isSymbol } from "./trust.helper.ts";



/*
 * How a color is written by its name.
 *
 * A #define puts its value in the place of every word of the script that is called so. One in small letters, such as gold, breaks each script that has
 * a variable of that name, so what is defined here is in capitals. It starts with TD_COLOR_ and not with COLOR_ alone, since nearly every script has a COLOR_RED
 * and a COLOR_WHITE of its own, which a later line of the name would give another value all through the script. The compiler keeps the whole of such a name,
 * however long it is: the 31 characters of a variable do not go for it. What a script defines is read the other way around, so that it goes out as it came in.
 * See "Colors by their names" in docs/scripting.md.
 */

/**
 * @description
 * What takes the alpha out of a color, as the signed number a cell holds
 */
const COLOR_MASK = 0xFFFFFF00 | 0;

/**
 * @description
 * What tells the name of a #define line that is made here from the ones scripts have for their own colors
 */
const FRONT = "TD_";

/**
 * @description
 * What such a name says a color by, unless the name of the color does already
 */
const WORD = "COLOR_";

/**
 * @description
 * A name in capitals that says already that it is a color, in either spelling
 */
const STARTED = /^(?:TD_)?(COLOU?R_)/;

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
 * Give the name the #define line of a color has: TD_COLOR_ and the name in capitals. One in capitals already is a script's own and stays as it is,
 * and one that starts with color_ gets no second one.
 *
 * @param name - What the color is called
 * @param heading - What it belongs to, whose name is then part of it, or nothing for the name alone
 * @returns The name, such as TD_COLOR_GOLD or TD_COLOR_SHOP_GOLD
 */
export function toDefineName(name: string, heading?: string): string {
  const capitals = toCapitals(name);
  const word = heading === undefined ? "" : toCapitals(heading).replaceAll(/^_+|_+$/g, "");
  const front = heading === undefined ? "" : `${word === "" ? NAMELESS : word}_`;

  if (isDefineName(name)) {
    return /^\d/.test(front) ? `_${front}${name}` : `${front}${name}`;
  }

  const [start = "", said = WORD] = STARTED.exec(capitals) ?? [];

  return `${FRONT}${said}${front}${capitals.slice(start.length)}`;
}

/**
 * @description
 * Check if a color has the name it got from the one a script defines it by, where that does not tell it alone: as much of it as the name of a color holds,
 * with a number where another has the same, or gold for COLOR_GOLD, as names were read once and projects have them
 *
 * @param name - What the color is called
 * @param origin - The name in the script
 * @returns True if it does, false for any other name, as one it was given since
 */
function isNamedAfter(name: string, origin: string): boolean {
  return isDefineName(name)
    ? name.length === MAX_NAME_LENGTH && origin.length > MAX_NAME_LENGTH && isSymbol(origin) && origin.startsWith(name.replace(/_\d+$/, ""))
    : toDefineName(name) === `${FRONT}${origin}`;
}

/**
 * @description
 * Tell what the #define line of a color is to be called by the color alone, which is what its script calls it for as long as it has the name it got from there
 *
 * @param define - The color
 * @returns The name
 */
function toOwnName(define: IPawnDefine): string {
  const { name, origin } = define;

  return origin !== undefined && isNamedAfter(name, origin) ? origin : toDefineName(name);
}

/**
 * @description
 * Name the #define lines of the colors that are written. Where colors that belong to two things would be called the same, each has the name of what it belongs to
 * in its own. A name the code has for something else gives way: the color gets the first number that makes it one of its own, which is told.
 * One a color was read by from a script is no other thing where only that script goes by it.
 *
 * @param defines - The colors that are written
 * @param taken - The names the code around them has
 * @param script - The names in what is written as the script has it that the TextDraws were read from. None are unless given.
 * @returns The name of each, and what is to be told
 */
export function nameDefines(defines: ReadonlyArray<IPawnDefine>, taken: Iterable<string>, script: Iterable<string> = []): IPawnDefined {
  const known = new Set([...RESERVED_WORDS, ...taken]);
  const foreign = new Set(script);
  const headings = new Map<string, Set<string>>();
  const names = new Map<string, string>();
  const issues: Array<IPawnIssue> = [];

  for (const define of defines) {
    const own = toOwnName(define);

    headings.set(own, (headings.get(own) ?? new Set()).add(define.heading));
  }

  for (const define of defines) {
    const { heading, key, name, origin } = define;
    const own = toOwnName(define);
    const wished = (headings.get(own)?.size ?? 0) > 1 ? toDefineName(name, heading) : own;
    let free = wished;

    for (let count = 2; known.has(free) || (foreign.has(free) && free !== origin); count++) {
      free = `${wished}_${count}`;
    }

    known.add(free);
    names.set(key, free);

    if (free !== wished) {
      issues.push(createPawnIssue(EPawnIssueCode.NAME_CHANGED, heading.trim() === ""
        ? t("pawn.nameIsWrittenAsFree", { name, free, wished })
        : t("pawn.nameOfHeadingIsWrittenAsFree", { name, heading, free, wished })));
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
 * @returns The argument, such as TD_COLOR_GOLD or (TD_COLOR_GOLD & 0xFFFFFF00) | 0x80
 */
export function writeDefined(name: string, named: IPawnNamed): string {
  const { alpha } = named;

  return alpha === undefined ? name : `(${name} & 0xFFFFFF00) | 0x${(alpha & 0xFF).toString(16).toUpperCase().padStart(2, "0")}`;
}

/**
 * @description
 * Take the parentheses off that stand around all of an expression
 *
 * @param tokens - The pieces of the expression
 * @returns The pieces inside
 */
function takeBare(tokens: ReadonlyArray<IPawnToken>): ReadonlyArray<IPawnToken> {
  let bare = tokens;

  while (bare.length > 2 && tokenAt(bare, 0).text === "(" && partnerAt(findPartners(bare), 0) === bare.length - 1) {
    bare = bare.slice(1, -1);
  }

  return bare;
}

/**
 * @description
 * Take an expression apart at an operator that stands in it once, outside of every bracket
 *
 * @param tokens - The pieces of the expression
 * @param operator - The operator
 * @returns What stands before it and what stands behind it, or null where it does not stand there once
 */
function splitAtOperator(tokens: ReadonlyArray<IPawnToken>, operator: string): TNullable<readonly [before: ReadonlyArray<IPawnToken>, after: ReadonlyArray<IPawnToken>]> {
  const bare = takeBare(tokens);
  const partners = findPartners(bare);
  const places: Array<number> = [];

  for (let index = 0; index < bare.length; index = Math.max(partnerAt(partners, index), index) + 1) {
    if (tokenAt(bare, index).text === operator) {
      places.push(index);
    }
  }

  const [place = -1] = places;

  return places.length === 1 ? [bare.slice(0, place), bare.slice(place + 1)] : null;
}

/**
 * @description
 * Tell by which name of a script an argument is given its color, and whether it has an alpha of its own: COLOR_GOLD alone,
 * or (COLOR_GOLD & 0xFFFFFF00) | 0x80 in whichever order and with whatever spaces and parentheses.
 *
 * @param tokens - The pieces of the argument
 * @param source - The code
 * @param constants - The names the code gives values to
 * @returns The name and the alpha, or null where the argument is anything else, such as a number, or a name the code does not define or defines twice
 */
export function readDefined(tokens: ReadonlyArray<IPawnToken>, source: string, constants: TPawnConstants): TNullable<IPawnNamed> {
  const read = (part: ReadonlyArray<IPawnToken>): TNullable<number> => {
    const result = evaluateExpression(part, source, constants);

    return result?.kind === EPawnValue.CELL ? result.value : null;
  };

  const readName = (part: ReadonlyArray<IPawnToken>): TNullable<string> => {
    const [name, ...rest] = takeBare(part);

    return name?.kind === EPawnTokenKind.IDENTIFIER && rest.length === 0 && constants.has(name.text) && read([name]) !== null ? name.text : null;
  };

  const alone = readName(tokens);

  if (alone !== null) {
    return { define: alone };
  }

  const [one, other] = splitAtOperator(tokens, "|") ?? [[], []];

  for (const [color, alpha] of [[one, read(other)], [other, read(one)]] as const) {
    const [first, second] = splitAtOperator(color, "&") ?? [[], []];
    const name = read(second) === COLOR_MASK ? readName(first) : read(first) === COLOR_MASK ? readName(second) : null;

    if (name !== null && alpha !== null && alpha >= 0 && alpha <= 0xFF) {
      return { define: name, alpha };
    }
  }

  return null;
}

/**
 * @description
 * Take what is before the name of a color off the name a script defines it by, where the name that is left goes out as the one that came in
 *
 * @param define - The name in the script
 * @returns The name of the color, such as gold for TD_COLOR_GOLD, or the name of the script
 */
function toShortName(define: string): string {
  const short = define.slice(FRONT.length + WORD.length).toLowerCase();

  return isColorName(short) && toDefineName(short) === define ? short : define;
}

/**
 * @description
 * Name colors after the names a script defines them by: TD_COLOR_GOLD is gold, which is written as TD_COLOR_GOLD again. Any other name, COLOR_GOLD too, stays as it is,
 * and so does one that would be called as another of them is. No two are called the same, in capitals or not: one that goes out under another name anyway gives way.
 *
 * @param defines - The names in the script, no two of them the same
 * @returns What each color is called, in the same order
 */
export function toColorNames(defines: ReadonlyArray<string>): Array<string> {
  const short = defines.map(toShortName);
  const counts = new Map<string, number>();

  short.forEach(name => counts.set(name.toLowerCase(), (counts.get(name.toLowerCase()) ?? 0) + 1));

  const wishes = defines.map((define, index) => {
    const name = short[index] ?? define;
    const wished = (counts.get(name.toLowerCase()) ?? 0) > 1 ? define : name;

    return { wished, isKept: isColorName(wished) && toDefineName(wished) === define };
  });

  const taken = wishes.filter(({ isKept }) => isKept).map(({ wished }) => wished);

  return wishes.map(({ isKept, wished }) => {
    if (isKept) {
      return wished;
    }

    const free = findFreeColorName(toColorName(wished), taken);

    taken.push(free);

    return free;
  });
}
