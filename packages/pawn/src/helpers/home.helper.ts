import type { TNullable } from "@eoussama/core";

import type { IPawnDeclaration, IPawnHandleIndex, IPawnHandleParts, IPawnHome, IPawnKept, IPawnRange, IPawnToken, TPawnConstants } from "../types/index.ts";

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
   * The braces it stands between, outside of which the code has no such variable, or null for one of the whole code
   */
  readonly block: TNullable<IPawnRange>;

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
 * What would be read as something else without the space between them: two words, and two signs such as the ones of 1 - -1
 */
const APART = /\w \w|[-+&|<>=!] [-+&|<>=]/;

/**
 * @description
 * Write pieces on one line: as the code has them when they stand on one, with nothing but what keeps two words or two signs apart otherwise,
 * and where they are spaced with tabs to stand under others
 *
 * @param source - The code
 * @param tokens - The pieces, at least one
 * @returns The pieces, on one line and without a comment
 */
export function toPawnLine(source: string, tokens: ReadonlyArray<IPawnToken>): string {
  const written = source.slice(tokenAt(tokens, 0).start, tokenAt(tokens, tokens.length - 1).end);
  const isLine = !/[\r\n\t]|\/[/*]/.test(written);

  return isLine ? written : tokens.map((token, index) => APART.test(`${tokenAt(tokens, index - 1).text.slice(-1)} ${token.text.slice(0, 1)}`) ? ` ${token.text}` : token.text).join("");
}

/**
 * @description
 * How much of a line before its first piece is looked at for what it is indented with
 */
const INDENT_LENGTH = 100;

/**
 * @description
 * Write pieces on the lines the code has them on, each indented as it is there and written as a line of its own is
 *
 * @param source - The code
 * @param tokens - The pieces, at least one
 * @returns The pieces, with a line feed between two lines and without a comment
 */
function toPawnLines(source: string, tokens: ReadonlyArray<IPawnToken>): string {
  const lines = new Map<number, Array<IPawnToken>>();

  for (const token of tokens) {
    const line = lines.get(token.line) ?? [];

    line.push(token);
    lines.set(token.line, line);
  }

  return [...lines.values()].map((line, index) => {
    const { start } = tokenAt(line, 0);
    const [indent = ""] = index === 0 ? [] : /[ \t]*$/.exec(source.slice(Math.max(0, start - INDENT_LENGTH), start)) ?? [];

    return `${indent}${toPawnLine(source, line)}`;
  }).join("\n");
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
 * @param players - Which of its indexes are the player
 * @returns Which index it is, counted from 0, or -1 when the handle has none
 */
export function findPlaceIndex(parts: IPawnHandleParts, players: ReadonlyArray<number>): number {
  return parts.indexes.findLastIndex((_, at) => !players.includes(at));
}

/**
 * @description
 * Tell for each piece of the code which braces it stands between, of all the ones around it the nearest
 *
 * @param code - The code being read
 * @returns Where those braces are, or null for a piece that stands between none
 */
function findBlocks(code: ICode): Array<TNullable<IPawnRange>> {
  const { directives, partners, tokens } = code;
  const open: Array<IPawnRange> = [];

  return tokens.map((token, index) => {
    const partner = partnerAt(partners, index);

    if (token.text === "}" && partner !== -1 && directives[partner] !== true) {
      open.pop();
    }

    const block = open.at(-1) ?? null;

    if (token.text === "{" && partner !== -1 && directives[index] !== true) {
      open.push({ start: token.start, end: tokenAt(tokens, partner).end });
    }

    return block;
  });
}

/**
 * @description
 * Find what a variable is given where it is declared, which ends at a comma, at a semicolon, or with its line where the code has no semicolons
 *
 * @param code - The code being read
 * @param index - The place behind the variable and its sizes
 * @returns The equals sign and what stands behind it, nothing when the variable is given nothing
 */
function findValue(code: ICode, index: number): ReadonlyArray<IPawnToken> {
  const { partners, tokens } = code;
  const first = index + 1;
  let next = first;

  if (tokenAt(tokens, index).text !== "=") {
    return [];
  }

  while (next < tokens.length && !/^[,;)\]}]$/.test(tokenAt(tokens, next).text)) {
    const before = tokenAt(tokens, next - 1);
    const goesOn = next === first || before.line === tokenAt(tokens, next).line || (before.kind === EPawnTokenKind.PUNCTUATOR && !/^[)\]}]$/.test(before.text));

    if (!goesOn) {
      break;
    }

    next = Math.max(partnerAt(partners, next), next) + 1;
  }

  return tokens.slice(index, next);
}

/**
 * @description
 * Go past the words a variable is declared behind, such as static stock
 *
 * @param tokens - The pieces of the code
 * @param index - The place to start from
 * @param step - Which way to go: 1 to the end of the code, -1 to its start
 * @returns The first place that way that has another piece
 */
function passDeclarators(tokens: ReadonlyArray<IPawnToken>, index: number, step: -1 | 1): number {
  let next = index;

  while (DECLARATORS.includes(tokenAt(tokens, next).text)) {
    next += step;
  }

  return next;
}

/**
 * @description
 * Find where variables are declared: every place the name of one stands behind new, static, stock or
 * const, with or without a tag, or behind a comma in a statement that starts with one of them.
 * What a variable that lasts is given there goes with it, such as Text:INVALID_TEXT_DRAW: the code goes by it until a TextDraw is made.
 * One that a function has anew each time is given its TextDraw most of the time, and needs nothing else but where that tells how many places there are.
 *
 * @param code - The code being read
 * @param variables - The names of the variables to find
 * @returns The declarations of each variable the code declares, by its name, in the order of the code
 */
function findDeclarations(code: ICode, variables: ReadonlySet<string>): Map<string, Array<IFoundDeclaration>> {
  const { directives, partners, source, tokens } = code;
  const declarations = new Map<string, Array<IFoundDeclaration>>();
  const blocks = findBlocks(code);

  tokens.forEach((token, index) => {
    // The tag of a variable can be called what a variable is, as in new Text:Text.
    if (token.kind !== EPawnTokenKind.IDENTIFIER || !variables.has(token.text) || directives[index] === true || tokenAt(tokens, index + 1).text === ":") {
      return;
    }

    const isTagged = tokenAt(tokens, index - 1).text === ":" && tokenAt(tokens, index - 2).kind === EPawnTokenKind.IDENTIFIER;
    const first = index - (isTagged ? 2 : 0);
    const before = tokenAt(tokens, first - 1).text;
    const isFirst = DECLARATORS.includes(before);
    const isNext = before === "," && DECLARATORS.includes(tokenAt(tokens, findStatementStart(tokens, partners, directives, index)).text);

    if (isFirst || isNext) {
      const start = isFirst ? passDeclarators(tokens, first - 1, -1) + 1 : findStatementStart(tokens, partners, directives, index);
      const [sizes, end] = readIndexes(tokens, partners, index);
      const pieces = tokens.slice(isFirst ? start : first, end);
      const words = tokens.slice(start, passDeclarators(tokens, start, 1));
      const block = blocks[index] ?? null;
      const value = findValue(code, end);
      const isMade = value.some(({ kind }, at) => kind === EPawnTokenKind.IDENTIFIER && tokenAt(value, at + 1).text === "(");
      const isKept = block === null || words.some(word => word.text === "static");
      const isGiven = sizes.some(size => size.length === 0) || (isKept && !isMade);

      declarations.set(token.text, [...declarations.get(token.text) ?? [], {
        declaration: {
          text: source.slice(tokenAt(pieces, 0).start, tokenAt(pieces, pieces.length - 1).end),
          tag: isTagged ? tokenAt(tokens, index - 2).text : null,
          range: { start: tokenAt(pieces, 0).start, end: tokenAt(pieces, pieces.length - 1).end },
        },
        block,
        statement: `${words.map(word => word.text).join(" ")} ${toPawnLine(source, tokens.slice(first, end))}${isGiven && value.length > 0 ? ` ${toPawnLines(source, value)}` : ""}`,
        sizes,
      }]);
    }
  });

  return declarations;
}

/**
 * @description
 * Find the declaration a variable has where a TextDraw is created in it: the one of the nearest braces around that place, or the one of the whole code.
 * Of several there, as in the two halves of an #if, it is the first that has as many sizes as the handle has indexes.
 *
 * @param all - The declarations of the variable
 * @param parts - The handle, taken apart
 * @param start - Where the handle stands in the code
 * @returns The declaration, or null when the code declares no such variable there
 */
function findVisible(all: ReadonlyArray<IFoundDeclaration>, parts: IPawnHandleParts, start: number): TNullable<IFoundDeclaration> {
  const isAround = ({ block, declaration }: IFoundDeclaration): boolean => block === null || (block.start < start && start < block.end && declaration.range.start <= start);
  const toDepth = ({ block }: IFoundDeclaration): number => block?.start ?? -1;
  const around = all.filter(isAround);
  const deepest = Math.max(...around.map(toDepth));
  const nearest = around.filter(one => toDepth(one) === deepest);

  return nearest.find(({ sizes }) => sizes.length === parts.indexes.length) ?? nearest[0] ?? null;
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
 * Find every place that names one of some arrays with its indexes, but for the ones that declare it
 *
 * @param code - The code being read
 * @param declarations - The declarations of the arrays, by their names
 * @returns The places, by the name of the array
 */
function findMentions(code: ICode, declarations: ReadonlyMap<string, ReadonlyArray<IFoundDeclaration>>): Map<string, Array<IMention>> {
  const { directives, partners, tokens } = code;
  const mentions = new Map([...declarations.keys()].map((variable): readonly [string, Array<IMention>] => [variable, []]));

  tokens.forEach((token, index) => {
    const declared = token.kind === EPawnTokenKind.IDENTIFIER ? declarations.get(token.text) : undefined;

    if (declared === undefined || directives[index] === true || declared.some(({ declaration: { range } }) => token.start >= range.start && token.end <= range.end)) {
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
 * @returns What each TextDraw is kept in and the declaration of its variable, or null where the code has none, in the same order
 */
export function readHomes(source: string, tokens: ReadonlyArray<IPawnToken>, constants: TPawnConstants, kept: ReadonlyArray<IPawnKept>): Array<readonly [home: IPawnHome, declaration: TNullable<IPawnDeclaration>]> {
  const code: ICode = { source, tokens, partners: findPartners(tokens), directives: findDirectives(tokens) };
  const split = kept.map(one => ({ ...one, parts: splitHandle(one.handle) }));
  const declarations = findDeclarations(code, new Set(split.flatMap(({ parts }) => parts === null ? [] : [parts.variable])));
  const found = split.map(one => ({ ...one, declared: one.parts === null ? null : findVisible(declarations.get(one.parts.variable) ?? [], one.parts, one.start) }));
  const mentions = findMentions(code, declarations);
  const read = new Map<string, Set<number>>();
  const taken = new Map<string, TNullable<ReadonlyArray<number>>>();

  /**
   * @description
   * Find the array a handle numbers its TextDraw in
   *
   * @param parts - The handle, taken apart
   * @param players - Which of its indexes are the player
   * @param declared - The declaration of its variable
   * @returns The array, or null when it is no array of TextDraws by number
   */
  const findArray = (parts: IPawnHandleParts, players: ReadonlyArray<number>, declared: TNullable<IFoundDeclaration>): TNullable<IFoundArray> => {
    const at = findPlaceIndex(parts, players);
    const isArray = declared?.sizes.length === parts.indexes.length && HANDLE_TAGS.includes(declared.declaration.tag ?? "");
    const place = isArray ? readCount(code, tokenize(parts.indexes[at]?.text ?? "").tokens, constants) : null;
    const size = place === null ? null : readCount(code, declared?.sizes[at] ?? [], constants);
    const key = `${parts.variable}${parts.indexes.map(({ text }, index) => index === at ? "[]" : `[${players.includes(index) ? "*" : text}]`).join("")}`;

    return place === null || size === null ? null : { key, at, place, size };
  };

  /**
   * @description
   * Find the places of an array the code names for something else than the TextDraws that were read of it
   *
   * @param array - The array
   * @param parts - A handle of the array, taken apart
   * @param players - Which of its indexes are the player
   * @returns The places, or null when the code fills it at a place it only knows while it runs, so that none is known to be free
   */
  const findTaken = (array: IFoundArray, parts: IPawnHandleParts, players: ReadonlyArray<number>): TNullable<ReadonlyArray<number>> => {
    const isSame = ({ indexes }: IMention): boolean => indexes.length === parts.indexes.length
      && parts.indexes.every(({ text }, index) => index === array.at || players.includes(index) || text === toKey(indexes[index] ?? []));
    const named = (mentions.get(parts.variable) ?? []).filter(isSame).map(({ indexes, isMade }) => ({ place: readCount(code, indexes[array.at] ?? [], constants), isMade }));
    const others = named.flatMap(({ place }) => place === null || read.get(array.key)?.has(place) === true ? [] : [place]);

    return named.some(({ place, isMade }) => place === null && isMade) ? null : [...new Set(others)].sort((left, right) => left - right);
  };

  const arrays = found.map(({ declared, parts, players }) => parts === null ? null : findArray(parts, players, declared));

  for (const array of arrays) {
    if (array !== null) {
      read.set(array.key, (read.get(array.key) ?? new Set()).add(array.place));
    }
  }

  return found.map(({ declared, handle, parts, player, players, setter, turn }, index) => {
    const array = arrays[index] ?? null;

    if (array !== null && parts !== null && !taken.has(array.key)) {
      taken.set(array.key, findTaken(array, parts, players));
    }

    const others = taken.get(array?.key ?? "") ?? null;
    const home: IPawnHome = {
      handle,
      player,
      setter,
      players,
      declaration: declared?.statement ?? null,
      turn,
      isCopy: false,
      array: array === null || others === null ? null : { place: array.place, size: array.size, taken: others },
    };

    return [home, declared?.declaration ?? null];
  });
}
