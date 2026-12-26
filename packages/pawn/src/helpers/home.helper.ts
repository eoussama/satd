import type { TNullable } from "@eoussama/core";

import type { IPawnDeclaration, IPawnHandleIndex, IPawnHandleParts, IPawnHome, IPawnToken, TPawnConstants, TPawnKept } from "../types/index.ts";

import { EPawnTokenKind, EPawnValue } from "../enums/index.ts";
import { evaluateExpression } from "./expression.helper.ts";
import { findDirectives, findPartners, findStatementStart, partnerAt, tokenAt } from "./syntax.helper.ts";
import { tokenize } from "./token.helper.ts";



/**
 * @description
 * The words a variable is declared behind
 */
const DECLARATORS: ReadonlyArray<string> = ["new", "static", "stock", "const", "public"];

/**
 * @description
 * The tags of an array that has a TextDraw in every place. The places of any other array hold other things too,
 * as those of an array indexed by an enum do.
 */
const HANDLE_TAGS: ReadonlyArray<string> = ["Text", "PlayerText"];

/**
 * @description
 * A piece of code as it is being read for what it keeps its TextDraws in
 */
interface ICode {

  /**
   * @description
   * The code itself
   */
  readonly source: string;

  /**
   * @description
   * The pieces of the code
   */
  readonly tokens: ReadonlyArray<IPawnToken>;

  /**
   * @description
   * Where the partner of each bracket is
   */
  readonly partners: ReadonlyArray<number>;

  /**
   * @description
   * Which pieces are on a line that gives the compiler an order
   */
  readonly directives: ReadonlyArray<boolean>;
}

/**
 * @description
 * A declaration, with what an export and the places of an array need of it
 */
interface IFoundDeclaration {

  /**
   * @description
   * Where the variable is declared, and how
   */
  readonly declaration: IPawnDeclaration;

  /**
   * @description
   * The declaration as a statement of its own, whatever stands beside it in the code
   */
  readonly statement: string;

  /**
   * @description
   * The pieces between each pair of its square brackets
   */
  readonly sizes: ReadonlyArray<ReadonlyArray<IPawnToken>>;
}

/**
 * @description
 * A place in the code that names an array with indexes
 */
interface IMention {

  /**
   * @description
   * The pieces of each index
   */
  readonly indexes: ReadonlyArray<ReadonlyArray<IPawnToken>>;

  /**
   * @description
   * Whether something a function gives back is put there, as a TextDraw that is created is
   */
  readonly isMade: boolean;
}

/**
 * @description
 * Write pieces without anything between them, which is how two ways of spacing one expression are told to be one
 *
 * @param tokens - The pieces
 * @returns The pieces, joined
 */
function toKey(tokens: ReadonlyArray<IPawnToken>): string {
  return tokens.map(token => token.text).join("");
}

/**
 * @description
 * Write pieces on one line: as the code has them when they stand on one, with nothing but what keeps two words apart otherwise
 *
 * @param source - The code
 * @param tokens - The pieces, at least one
 * @returns The pieces, on one line and without a comment
 */
export function toPawnLine(source: string, tokens: ReadonlyArray<IPawnToken>): string {
  const written = source.slice(tokenAt(tokens, 0).start, tokenAt(tokens, tokens.length - 1).end);
  const isLine = !/[\r\n]|\/[/*]/.test(written);

  return isLine ? written : tokens.map((token, index) => /\w$/.test(tokenAt(tokens, index - 1).text) && /^\w/.test(token.text) ? ` ${token.text}` : token.text).join("");
}

/**
 * @description
 * Write what the player of a call is without its spaces, as the index of a handle is told by
 *
 * @param players - What the player is written as, in the calls that are for one TextDraw
 * @returns The same without spaces, for each call that has a player
 */
function toPlayerKeys(players: ReadonlyArray<TNullable<string>>): Array<string> {
  return players.flatMap(player => player === null ? [] : [player.replaceAll(/\s/g, "")]);
}

/**
 * @description
 * Go over the indexes that stand behind a variable, each between square brackets of its own
 *
 * @param tokens - The pieces of the code
 * @param partners - Where the partner of each bracket is
 * @param index - The place of the variable
 * @returns The pieces of each index, and the place after the last one
 */
function readIndexes(tokens: ReadonlyArray<IPawnToken>, partners: ReadonlyArray<number>, index: number): readonly [indexes: Array<ReadonlyArray<IPawnToken>>, end: number] {
  const indexes: Array<ReadonlyArray<IPawnToken>> = [];
  let next = index + 1;

  while (tokenAt(tokens, next).text === "[" && partnerAt(partners, next) !== -1) {
    indexes.push(tokens.slice(next + 1, partnerAt(partners, next)));
    next = partnerAt(partners, next) + 1;
  }

  return [indexes, next];
}

/**
 * @description
 * Take a handle apart: a variable, and behind it any number of indexes between square brackets
 *
 * @param handle - The handle, such as hud[playerid][3]
 * @returns Its parts, or null if it is anything else
 */
export function splitHandle(handle: string): TNullable<IPawnHandleParts> {
  const { tokens } = tokenize(handle);
  const [variable] = tokens;
  const [indexes, end] = readIndexes(tokens, findPartners(tokens), 0);

  return variable?.kind !== EPawnTokenKind.IDENTIFIER || end !== tokens.length
    ? null
    : {
        variable: variable.text,
        indexes: indexes.map((inner): IPawnHandleIndex => ({ text: toKey(inner), start: tokenAt(inner, 0).start, end: tokenAt(inner, inner.length - 1).end })),
      };
}

/**
 * @description
 * Find the index of a handle that numbers its TextDraw, which is the last one that is not the player
 *
 * @param parts - The handle, taken apart
 * @param players - What the player is written as, in the calls that are for the TextDraw
 * @returns Which index it is, counted from 0, or -1 when the handle has none
 */
export function findPlaceIndex(parts: IPawnHandleParts, players: ReadonlyArray<TNullable<string>>): number {
  const names = toPlayerKeys(players);

  return parts.indexes.findLastIndex(({ text }) => !names.includes(text));
}

/**
 * @description
 * Find where variables are declared: the first place the name of each stands behind new, static, stock or
 * const, with or without a tag, or behind a comma in a statement that starts with one of them
 *
 * @param code - The code being read
 * @param variables - The names of the variables to find
 * @returns The declaration of each variable the code declares, by its name
 */
function findDeclarations(code: ICode, variables: ReadonlySet<string>): Map<string, IFoundDeclaration> {
  const { directives, partners, source, tokens } = code;
  const declarations = new Map<string, IFoundDeclaration>();

  tokens.forEach((token, index) => {
    if (token.kind !== EPawnTokenKind.IDENTIFIER || !variables.has(token.text) || declarations.has(token.text) || directives[index] === true) {
      return;
    }

    const isTagged = tokenAt(tokens, index - 1).text === ":" && tokenAt(tokens, index - 2).kind === EPawnTokenKind.IDENTIFIER;
    const first = index - (isTagged ? 2 : 0);
    const before = tokenAt(tokens, first - 1).text;
    const start = findStatementStart(tokens, partners, directives, index);
    const isFirst = DECLARATORS.includes(before);
    const isNext = before === "," && DECLARATORS.includes(tokenAt(tokens, start).text);

    if (isFirst || isNext) {
      const [sizes, end] = readIndexes(tokens, partners, index);
      const pieces = tokens.slice(isFirst ? start : first, end);
      const words = tokens.slice(start, tokens.findIndex((word, at) => at >= start && !DECLARATORS.includes(word.text)));

      declarations.set(token.text, {
        declaration: {
          text: source.slice(tokenAt(pieces, 0).start, tokenAt(pieces, pieces.length - 1).end),
          tag: isTagged ? tokenAt(tokens, index - 2).text : null,
          range: { start: tokenAt(pieces, 0).start, end: tokenAt(pieces, pieces.length - 1).end },
        },
        statement: `${words.map(word => word.text).join(" ")} ${toPawnLine(source, tokens.slice(first, end))}`,
        sizes,
      });
    }
  });

  return declarations;
}

/**
 * @description
 * Check if what a call gives back is put in what stands before a place in the code
 *
 * @param tokens - The pieces of the code
 * @param index - The place after the variable and its indexes
 * @returns True if an equals sign stands there and a call behind it, false otherwise
 */
function takesResult(tokens: ReadonlyArray<IPawnToken>, index: number): boolean {
  let next = index + 1;

  if (tokenAt(tokens, index).text !== "=") {
    return false;
  }

  while (next < tokens.length && tokenAt(tokens, next).text !== ";" && tokenAt(tokens, next).text !== "(") {
    next += 1;
  }

  return tokenAt(tokens, next).text === "(";
}

/**
 * @description
 * Find every place that names one of some arrays with its indexes, but for the one that declares it
 *
 * @param code - The code being read
 * @param declarations - The declarations of the arrays, by their names
 * @returns The places, by the name of the array
 */
function findMentions(code: ICode, declarations: ReadonlyMap<string, IFoundDeclaration>): Map<string, Array<IMention>> {
  const { directives, partners, tokens } = code;
  const mentions = new Map([...declarations.keys()].map((variable): readonly [string, Array<IMention>] => [variable, []]));

  tokens.forEach((token, index) => {
    const declared = token.kind === EPawnTokenKind.IDENTIFIER ? declarations.get(token.text)?.declaration.range : undefined;

    if (declared === undefined || directives[index] === true || (token.start >= declared.start && token.end <= declared.end)) {
      return;
    }

    const [indexes, end] = readIndexes(tokens, partners, index);

    mentions.get(token.text)?.push({ indexes, isMade: takesResult(tokens, end) });
  });

  return mentions;
}

/**
 * @description
 * Work out a whole number the code gives a place or a size as
 *
 * @param code - The code being read
 * @param tokens - The pieces of the expression
 * @param constants - The names the code gives values to
 * @returns The number, or null if the code does not tell it, or it is no place of an array
 */
function readCount(code: ICode, tokens: ReadonlyArray<IPawnToken>, constants: TPawnConstants): TNullable<number> {
  const value = evaluateExpression(tokens, code.source, constants);

  return value?.kind === EPawnValue.CELL && value.value >= 0 ? value.value : null;
}

/**
 * @description
 * An array of TextDraws one of them is kept in
 */
interface IFoundArray {

  /**
   * @description
   * What tells the array from every other: its variable and its indexes, without the one that numbers the TextDraw
   */
  readonly key: string;

  /**
   * @description
   * Which index numbers the TextDraw, counted from 0
   */
  readonly at: number;

  /**
   * @description
   * The place of the TextDraw
   */
  readonly place: number;

  /**
   * @description
   * How many places the array is declared with
   */
  readonly size: number;
}

/**
 * @description
 * Find what the code keeps its TextDraws in, so that an export can write each back under the name it has there:
 * its handle, how the variable is declared, and which places of its array the code has a use for
 *
 * @param source - The code
 * @param tokens - The pieces of the code
 * @param constants - The names the code gives values to
 * @param kept - The handle of each TextDraw, with the players its calls are for
 * @returns What each TextDraw is kept in, in the same order, and the declaration of each variable the code declares, by its name
 */
export function readHomes(source: string, tokens: ReadonlyArray<IPawnToken>, constants: TPawnConstants, kept: ReadonlyArray<TPawnKept>): readonly [homes: Array<IPawnHome>, declarations: Map<string, IPawnDeclaration>] {
  const code: ICode = { source, tokens, partners: findPartners(tokens), directives: findDirectives(tokens) };
  const found = kept.map(one => ({ ...one, parts: splitHandle(one.handle), players: toPlayerKeys([one.player, one.setter]) }));
  const declarations = findDeclarations(code, new Set(found.flatMap(({ parts }) => parts === null ? [] : [parts.variable])));
  const mentions = findMentions(code, declarations);
  const read = new Map<string, Set<number>>();
  const taken = new Map<string, TNullable<ReadonlyArray<number>>>();

  /**
   * @description
   * Find the array a handle numbers its TextDraw in
   *
   * @param parts - The handle, taken apart
   * @param players - The players the calls of the TextDraw are for
   * @returns The array, or null when it is no array of TextDraws by number
   */
  const findArray = (parts: IPawnHandleParts, players: ReadonlyArray<string>): TNullable<IFoundArray> => {
    const at = findPlaceIndex(parts, players);
    const declared = declarations.get(parts.variable);
    const isArray = declared?.sizes.length === parts.indexes.length && HANDLE_TAGS.includes(declared.declaration.tag ?? "");
    const place = isArray ? readCount(code, tokenize(parts.indexes[at]?.text ?? "").tokens, constants) : null;
    const size = place === null ? null : readCount(code, declared?.sizes[at] ?? [], constants);
    const key = `${parts.variable}${parts.indexes.map(({ text }, index) => index === at ? "[]" : `[${players.includes(text) ? "*" : text}]`).join("")}`;

    return place === null || size === null ? null : { key, at, place, size };
  };

  /**
   * @description
   * Find the places of an array the code names for something else than the TextDraws that were read of it
   *
   * @param array - The array
   * @param parts - A handle of the array, taken apart
   * @param players - The players the calls of its TextDraw are for
   * @returns The places, or null when the code fills it at a place it only knows while it runs, so that none is known to be free
   */
  const findTaken = (array: IFoundArray, parts: IPawnHandleParts, players: ReadonlyArray<string>): TNullable<ReadonlyArray<number>> => {
    const isSame = ({ indexes }: IMention): boolean => indexes.length === parts.indexes.length
      && parts.indexes.every(({ text }, index) => index === array.at || players.includes(text) || text === toKey(indexes[index] ?? []));
    const named = (mentions.get(parts.variable) ?? []).filter(isSame).map(({ indexes, isMade }) => ({ place: readCount(code, indexes[array.at] ?? [], constants), isMade }));
    const others = named.flatMap(({ place }) => place === null || read.get(array.key)?.has(place) === true ? [] : [place]);

    return named.some(({ place, isMade }) => place === null && isMade) ? null : [...new Set(others)].sort((left, right) => left - right);
  };

  const arrays = found.map(({ parts, players }) => parts === null ? null : findArray(parts, players));

  for (const array of arrays) {
    if (array !== null) {
      read.set(array.key, (read.get(array.key) ?? new Set()).add(array.place));
    }
  }

  const homes = found.map(({ handle, parts, player, players, setter, turn }, index): IPawnHome => {
    const array = arrays[index] ?? null;

    if (array !== null && parts !== null && !taken.has(array.key)) {
      taken.set(array.key, findTaken(array, parts, players));
    }

    const others = taken.get(array?.key ?? "") ?? null;

    return {
      handle,
      player,
      setter,
      declaration: declarations.get(parts?.variable ?? "")?.statement ?? null,
      turn,
      isCopy: false,
      array: array === null || others === null ? null : { place: array.place, size: array.size, taken: others },
    };
  });

  return [homes, new Map([...declarations].map(([variable, { declaration }]) => [variable, declaration]))];
}
