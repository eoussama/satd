import type { TNullable } from "@eoussama/core";

import type { IDocument } from "../../src/types/document.type.ts";
import type { IGroup } from "../../src/types/group.type.ts";
import type { IPicked } from "../../src/types/picked.type.ts";

import { MAX_GROUP_DEPTH } from "../../src/consts/group.const.ts";
import { EScope } from "../../src/enums/scope.enum.ts";
import { createDocument } from "../../src/helpers/document.helper.ts";
import { createTextDraw } from "../../src/helpers/textdraw.helper.ts";



/**
 * @description
 * Make a document from a line that says what stands in what, such as "a (panel b +c) d": a word is a global TextDraw, one after a plus sign
 * a per-player one, and parentheses hold a group, whose name is the word they open with
 *
 * @param written - The line
 * @returns The document, whose TextDraws and groups go by their names
 */
export function toDocument(written: string): IDocument {
  const textdraws: Array<IDocument["textdraws"][number]> = [];
  const groups: Array<IGroup> = [];
  let around: ReadonlyArray<string> = [];

  for (const [, opens, closes, plus, word = ""] of written.matchAll(/\((\w+)|(\))|(\+?)(\w+)/g)) {
    const group: TNullable<string> = around.at(-1) ?? null;

    if (opens !== undefined) {
      groups.push({ id: opens, name: opens, group });
      around = [...around, opens];
    }
    else if (closes !== undefined) {
      around = around.slice(0, -1);
    }
    else {
      textdraws.push(createTextDraw({ id: word, name: word, group, scope: plus === "+" ? EScope.PLAYER : EScope.GLOBAL }));
    }
  }

  return createDocument({ name: "", textdraws, groups });
}

/**
 * @description
 * Write what stands in what in a document as the line toDocument makes it from
 *
 * @param document - The document
 * @returns The line
 */
export function toLine(document: IDocument): string {
  const around: Array<string> = [];
  const parts: Array<string> = [];
  const chain = (id: TNullable<string>): Array<string> => {
    const group = document.groups.find(candidate => candidate.id === id);

    return group === undefined ? [] : [...chain(group.group), group.id];
  };

  for (const { group, id, scope } of document.textdraws) {
    const next = chain(group);

    while (around.some((outer, depth) => outer !== next[depth])) {
      around.pop();
      parts.push(")");
    }

    for (const inner of next.slice(around.length)) {
      around.push(inner);
      parts.push(`(${inner}`);
    }

    parts.push(`${scope === EScope.PLAYER ? "+" : ""}${id}`);
  }

  return [...parts, ...around.map(() => ")")].join(" ").replaceAll(" )", ")");
}

/**
 * @description
 * List what the groups of a document break of the rules they keep
 *
 * @param document - The document
 * @returns What is wrong, in words, none when they keep all of them
 */
export function findBroken(document: IDocument): Array<string> {
  const { groups, textdraws } = document;
  const known = new Map(groups.map(group => [group.id, group]));
  const broken: Array<string> = [];
  const chains = textdraws.map(({ group }) => {
    const chain: Array<string> = [];

    for (let current = group; current !== null && chain.length <= groups.length; current = known.get(current)?.group ?? null) {
      if (!known.has(current)) {
        broken.push(`there is no group ${current}`);
      }

      chain.unshift(current);
    }

    return chain;
  });
  const order = [...new Set(chains.flat())];

  if (known.size !== groups.length) {
    broken.push("two groups have one id");
  }

  if (chains.some(chain => new Set(chain).size !== chain.length)) {
    broken.push("a group is in itself");
  }

  if (chains.some(chain => chain.length > MAX_GROUP_DEPTH)) {
    broken.push("a group is too deep");
  }

  if (groups.map(group => group.id).join(" ") !== order.join(" ")) {
    broken.push(`the groups are ${groups.map(group => group.id).join(" ")}, where ${order.join(" ")} is what stands there`);
  }

  for (const { id } of groups) {
    const places = chains.flatMap((chain, index) => chain.includes(id) ? [index] : []);

    if (places.length !== (places.at(-1) ?? 0) - (places[0] ?? 0) + 1) {
      broken.push(`${id} is apart`);
    }
  }

  return broken;
}

/**
 * @description
 * Gives numbers from 0 up to, and without, a limit
 *
 * @param limit - The limit
 * @returns The number
 */
export type TBelow = (limit: number) => number;

/**
 * @description
 * Make a source of numbers that look drawn at random and are the same from one run to the next
 *
 * @param seed - Where the numbers start from
 * @returns The source
 */
export function createBelow(seed: number): TBelow {
  let state = seed >>> 0;

  return (limit) => {
    state = Math.imul(state ^ (state >>> 15), 0x2C1B3C6D) + 0x9E3779B9 >>> 0;

    return Math.floor(((state ^ (state >>> 13)) >>> 0) / 4294967296 * limit);
  };
}

/**
 * @description
 * Draw a document with groups in groups, in which every scope comes anywhere
 *
 * @param below - The source of numbers
 * @param count - How many TextDraws it has at most
 * @returns The document
 */
export function drawDocument(below: TBelow, count: number = 14): IDocument {
  const parts: Array<string> = [];
  let depth = 0;
  let groups = 0;

  for (let index = 0; index < below(count) + 1; index++) {
    while (below(4) === 0) {
      groups++;
      depth++;
      parts.push(`(g${groups}`);
    }

    parts.push(`${below(3) === 0 ? "+" : ""}t${index}`);

    while (depth > 0 && below(3) === 0) {
      depth--;
      parts.push(")");
    }
  }

  return toDocument([...parts, ...Array.from({ length: depth }, () => ")")].join(" "));
}

/**
 * @description
 * Pick some of the groups and the TextDraws of a document
 *
 * @param below - The source of numbers
 * @param document - The document
 * @returns What is picked, nothing at times
 */
export function drawPicked(below: TBelow, document: IDocument): IPicked {
  const often = below(4) + 2;

  return {
    groups: document.groups.filter(() => below(often) === 0).map(group => group.id),
    textdraws: document.textdraws.filter(() => below(often) === 0).map(textdraw => textdraw.id),
  };
}
