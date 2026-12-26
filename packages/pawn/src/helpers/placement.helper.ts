import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { TPawnIssueCode } from "../enums/index.ts";
import type { IPawnHandleParts, IPawnHome, IPawnIssue, IPawnPlacement, IPawnPlacements } from "../types/index.ts";

import { EScope } from "@satd/model";
import { RESERVED_WORDS } from "../consts/index.ts";
import { EPawnIssueCode, EPawnTokenKind } from "../enums/index.ts";
import { findPlaceIndex, splitHandle } from "./home.helper.ts";
import { createPawnIssue } from "./issue.helper.ts";
import { isPawnName, withPawnNames } from "./name.helper.ts";
import { tokenize } from "./token.helper.ts";



/**
 * @description
 * The parameter a per-player function takes the player in, in the code that is written
 */
export const PLAYER_PARAMETER = "playerid";

/**
 * @description
 * What stands for the player in what tells one place of a script from another
 */
const PLAYER_INDEX = "*";

/**
 * @description
 * A TextDraw a script keeps, with the handle it has there taken apart
 */
interface IKept {

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * What the script keeps it in
   */
  readonly home: IPawnHome;

  /**
   * @description
   * The handle, taken apart
   */
  readonly parts: IPawnHandleParts;

  /**
   * @description
   * What the player is written as in the calls for it, without spaces, which is none for a global TextDraw
   */
  readonly players: ReadonlyArray<string>;

  /**
   * @description
   * Which index of the handle numbers the TextDraw, or -1 when none does
   */
  readonly at: number;
}

/**
 * @description
 * A TextDraw that gets a variable of its own, before that is named
 */
interface IOwned {

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * The player it is created for, or null for a global TextDraw
   */
  readonly player: TNullable<string>;

  /**
   * @description
   * What is told of it
   */
  readonly code: TPawnIssueCode;

  /**
   * @description
   * How that is told, up to the name of the variable
   */
  readonly said: string;
}

/**
 * @description
 * The place of an array that was free, once a TextDraw has it
 */
interface ITaken {

  /**
   * @description
   * The handle with that place in it
   */
  readonly handle: string;

  /**
   * @description
   * Whether it is the place after the last one that was used, and not one between others
   */
  readonly isNext: boolean;
}

/**
 * @description
 * Write a handle again with other indexes in it, and everything between them as it is
 *
 * @param handle - The handle
 * @param parts - The same, taken apart
 * @param toIndex - What makes an index out of the one the handle has at a place
 * @returns The handle with those indexes
 */
function withIndexes(handle: string, parts: IPawnHandleParts, toIndex: (text: string, at: number) => string): string {
  const pieces = parts.indexes.map(({ end, start, text }, at) => {
    const index = toIndex(text, at);

    return `${handle.slice(parts.indexes[at - 1]?.end ?? 0, start)}${index === text ? handle.slice(start, end) : index}`;
  });

  return `${pieces.join("")}${handle.slice(parts.indexes.at(-1)?.end ?? 0)}`;
}

/**
 * @description
 * Write a handle again for a player that is written another way
 *
 * @param handle - The handle
 * @param player - What the player is written as in it
 * @param instead - What the player is to be written as
 * @returns The handle, with every index that is the player written that way
 */
export function withPlayer(handle: string, player: string, instead: string): string {
  const parts = splitHandle(handle);
  const key = player.replaceAll(/\s/g, "");

  return parts === null ? handle : withIndexes(handle, parts, text => text === key ? instead : text);
}

/**
 * @description
 * List the names in a piece of code: every word of it that is no number, no text, no word of the language and no tag.
 * A tag is a name with a colon right behind it, as the compiler has it.
 *
 * @param source - The code
 * @returns The names, in the order they stand in it
 */
export function listNames(source: string): Array<string> {
  return tokenize(source).tokens.filter(({ end, kind, text }) => kind === EPawnTokenKind.IDENTIFIER && source[end] !== ":" && text !== "_" && !RESERVED_WORDS.includes(text)).map(token => token.text);
}

/**
 * @description
 * Check if a TextDraw is still of the kind its script keeps it as: per-player where the script creates it for a player, and global where it does not
 *
 * @param one - The TextDraw, with what its script keeps it in
 * @returns True if it is, false otherwise
 */
function isSameScope(one: IKept): boolean {
  return (one.home.player !== null) === (one.textdraw.scope === EScope.PLAYER);
}

/**
 * @description
 * Tell a place of a script from every other, whatever the player is called where it is used
 *
 * @param one - The TextDraw that is kept there
 * @param without - The index to leave out, for the array the place is in, or -1 for the place itself
 * @returns The variable with its indexes
 */
function toPlaceKey(one: IKept, without: number = -1): string {
  const { parts, players } = one;

  return `${parts.variable}${parts.indexes.map(({ text }, at) => at === without ? "[]" : `[${players.includes(text) ? PLAYER_INDEX : text}]`).join("")}`;
}

/**
 * @description
 * Find the TextDraws of a design that a script keeps, or kept before they were changed
 *
 * @param design - The TextDraws
 * @param homes - What scripts keep them in, by the id of the TextDraw
 * @returns Those with a handle that can be taken apart, by their ids
 */
function findKnown(design: ReadonlyArray<ITextDraw>, homes: Readonly<Record<string, IPawnHome>>): Map<string, IKept> {
  return new Map(design.flatMap((textdraw): Array<readonly [string, IKept]> => {
    const home = Object.hasOwn(homes, textdraw.id) ? homes[textdraw.id] : undefined;
    const parts = home === undefined ? null : splitHandle(home.handle);

    if (home === undefined || parts === null) {
      return [];
    }

    const players = [home.player, home.setter].flatMap(player => player === null ? [] : [player.replaceAll(/\s/g, "")]);

    return [[textdraw.id, { textdraw, home, parts, players, at: findPlaceIndex(parts, players) }]];
  }));
}

/**
 * @description
 * Find the TextDraws that stay where their script has them. Where two would have one place, as after the same script was
 * read twice, it is the first one's, and a copy has it only when the original is gone. So it is where two scripts
 * have one variable and declare it another way.
 *
 * @param known - The TextDraws a script keeps, or kept before they were changed
 * @returns The ones that stay, by their ids
 */
function findKept(known: ReadonlyMap<string, IKept>): Map<string, IKept> {
  const declarations = new Map<string, TNullable<string>>();
  const claimed = new Set<string>();
  const all = [...known].filter(([, one]) => isSameScope(one));

  return new Map([...all.filter(([, { home }]) => !home.isCopy), ...all.filter(([, { home }]) => home.isCopy)].filter(([, one]) => {
    const { home, parts } = one;
    const key = `${toPlaceKey(one)} ${home.turn}`;
    const declared = declarations.get(parts.variable) ?? home.declaration;
    const isFree = !claimed.has(key) && (home.declaration ?? declared) === declared;

    if (isFree) {
      claimed.add(key);
      declarations.set(parts.variable, declared);
    }

    return isFree;
  }));
}

/**
 * @description
 * Declare a variable the code that was read does not declare, the way such a variable usually is: with a place for each
 * player where a handle has the player, and with as many places as the handles take where it has a number
 *
 * @param all - The TextDraws that are kept in the variable
 * @returns The declaration, or null when an index is neither, so that nothing tells how many places there are
 */
function toDeclaration(all: ReadonlyArray<IKept>): TNullable<string> {
  const [first] = all;
  const sizes = (first?.parts.indexes ?? []).map((_, at): TNullable<string> => {
    const indexes = all.map(({ parts, players }) => players.includes(parts.indexes[at]?.text ?? "") ? PLAYER_INDEX : parts.indexes[at]?.text ?? "");

    if (indexes.every(index => index === PLAYER_INDEX)) {
      return "MAX_PLAYERS";
    }

    return indexes.every(index => /^\d{1,5}$/.test(index)) ? String(Math.max(...indexes.map(Number)) + 1) : null;
  });

  return first === undefined || sizes.includes(null) || all.some(({ parts }) => parts.indexes.length !== sizes.length)
    ? null
    : `new ${first.textdraw.scope === EScope.PLAYER ? "PlayerText" : "Text"}:${first.parts.variable}${sizes.map(size => `[${size}]`).join("")}`;
}

/**
 * @description
 * Tell how the variables of a script are declared: as the script does, and as usual where the code that was read does not
 *
 * @param kept - The TextDraws that stay where their script has them
 * @returns The declaration of each variable by its name, or null for one that nothing tells it of, and the names of those the code does not declare
 */
function findDeclarations(kept: ReadonlyMap<string, IKept>): readonly [declarations: Map<string, TNullable<string>>, undeclared: Array<string>] {
  const variables = new Map<string, Array<IKept>>();

  for (const one of kept.values()) {
    const all = variables.get(one.parts.variable) ?? [];

    all.push(one);
    variables.set(one.parts.variable, all);
  }

  const declared = [...variables].map(([variable, all]) => ({ variable, all, declaration: all.find(({ home }) => home.declaration !== null)?.home.declaration ?? null }));

  return [
    new Map(declared.map(({ all, declaration, variable }) => [variable, declaration ?? toDeclaration(all)])),
    declared.filter(({ declaration }) => declaration === null).map(({ variable }) => variable),
  ];
}

/**
 * @description
 * Keep the books of the arrays of a script: which of their places are free
 *
 * @param kept - The TextDraws that stay where their script has them
 * @returns What gives a TextDraw a free place in the array another one is in: the place after the last one that is used,
 * or failing that the first that is free, or nothing when the array has none
 */
function createArrays(kept: ReadonlyMap<string, IKept>): (near: IKept) => TNullable<ITaken> {
  const arrays = new Map<string, Set<number>>();

  /**
   * @description
   * Find which places of the array a TextDraw is in are used
   *
   * @param one - The TextDraw
   * @returns The places, which are added to
   */
  const findUsed = (one: IKept): Set<number> => {
    const key = toPlaceKey(one, one.at);
    const used = arrays.get(key) ?? new Set();

    arrays.set(key, used);

    return used;
  };

  for (const one of kept.values()) {
    const { array } = one.home;

    [...array === null ? [] : [array.place], ...array?.taken ?? []].forEach(place => findUsed(one).add(place));
  }

  return (near) => {
    const used = findUsed(near);
    const size = near.home.array?.size ?? 0;
    const next = Math.max(-1, ...used) + 1;
    const place = next < size ? next : Array.from({ length: size }, (_, at) => at).find(at => !used.has(at));

    if (place === undefined) {
      return null;
    }

    used.add(place);

    return { handle: withIndexes(near.home.handle, near.parts, (text, at) => at === near.at ? String(place) : text), isNext: place === next };
  };
}

/**
 * @description
 * Find for each TextDraw of a design the one that is nearest among some of the same scope: the last one before it, or the first one after it
 *
 * @param design - The TextDraws, in the order of the design
 * @param among - The ones to look among
 * @returns The nearest one, by the id of the TextDraw it is near to, for each that has one
 */
function findNearest(design: ReadonlyArray<ITextDraw>, among: ReadonlyMap<string, IKept>): Map<string, IKept> {
  const nearest = new Map<string, IKept>();

  for (const scope of Object.values(EScope)) {
    const scoped = design.filter(textdraw => textdraw.scope === scope);
    let last = scoped.map(({ id }) => among.get(id)).find(one => one !== undefined);

    for (const { id } of scoped) {
      last = among.get(id) ?? last;

      if (last !== undefined) {
        nearest.set(id, last);
      }
    }
  }

  return nearest;
}

/**
 * @description
 * Say why a TextDraw is not kept where a script has it
 *
 * @param one - The TextDraw with what its script keeps it in, if a script does
 * @returns The reason, as a sentence
 */
function explain(one: IKept | undefined): string {
  if (one === undefined || one.home.isCopy) {
    return "It is not in the script.";
  }

  const { handle, player } = one.home;

  return isSameScope(one)
    ? `Another TextDraw is kept in ${handle} already.`
    : `The script keeps it in ${handle} as a ${player === null ? "global" : "per-player"} TextDraw, and it is ${player === null ? "per-player" : "global"} now.`;
}

/**
 * @description
 * Find what the TextDraws of a design are kept in, in code that is written under the names of the script they were read from.
 * Each that a script keeps stays where the script has it, whatever it is called in the design. Every other TextDraw is kept
 * in the array the nearest one before it is in, or else the nearest after it, for as long as the array has a free place.
 * Otherwise it has a variable of its own, under the name it has in the design. What is not as in the script is told.
 *
 * @param design - The TextDraws, in the order of the design
 * @param homes - What scripts keep them in, by the id of the TextDraw
 * @param reserved - The names no variable may take
 * @returns What each TextDraw is kept in, and what is to be told of it
 */
export function placeTextDraws(design: ReadonlyArray<ITextDraw>, homes: Readonly<Record<string, IPawnHome>>, reserved: ReadonlyArray<string>): IPawnPlacements {
  const known = findKnown(design, homes);
  const kept = findKept(known);
  const [declarations, undeclared] = findDeclarations(kept);
  const takePlace = createArrays(kept);
  const nearest = findNearest(design, kept);
  const numbered = findNearest(design, new Map([...kept].filter(([, { home }]) => home.array !== null)));
  const placements = new Map<string, IPawnPlacement>();
  const issues = new Map<string, IPawnIssue>();
  const owned: Array<IOwned> = [];
  const created = new Set<string>();

  for (const textdraw of design) {
    const { id, scope } = textdraw;
    const one = known.get(id);

    if (one !== undefined && kept.has(id)) {
      const { home, parts: { variable } } = one;
      const handle = `${home.player} ${home.handle.replaceAll(/\s/g, "")}`;

      if (created.has(handle)) {
        issues.set(id, createPawnIssue(EPawnIssueCode.SHARED_VARIABLE, `The script creates another TextDraw in ${home.handle} before this one, which takes its place there.`, id));
      }

      created.add(handle);
      placements.set(id, { textdrawId: id, variable, handle: home.handle, player: home.player, setter: home.setter, declaration: declarations.get(variable) ?? null });

      continue;
    }

    // A copy goes beside what it is a copy of, wherever it lies in the design.
    const isBeside = one !== undefined && one.home.array !== null && isSameScope(one) && declarations.get(one.parts.variable) === one.home.declaration;
    const near = isBeside ? one : numbered.get(id);
    const taken = near === undefined ? null : takePlace(near);

    if (near !== undefined && taken !== null) {
      const { home: { player, setter }, parts: { variable } } = near;

      placements.set(id, { textdrawId: id, variable, handle: taken.handle, player, setter, declaration: declarations.get(variable) ?? null });
      issues.set(id, createPawnIssue(EPawnIssueCode.ADDED_TEXTDRAW, `${explain(one)} It is kept in ${taken.handle}, ${taken.isNext ? "the next" : "a"} free place of the array.`, id));

      continue;
    }

    const player = nearest.get(id)?.home.player ?? PLAYER_PARAMETER;

    owned.push({
      textdraw,
      player: scope === EScope.PLAYER ? isPawnName(player) ? player : PLAYER_PARAMETER : null,
      code: near === undefined ? EPawnIssueCode.ADDED_TEXTDRAW : EPawnIssueCode.ARRAY_FULL,
      said: `${explain(one)} ${near === undefined ? "It has a variable of its own" : `All ${near.home.array?.size ?? 0} places of ${near.parts.variable} are taken, so it has a variable of its own`}`,
    });
  }

  const names = [...kept.values()].flatMap(({ home }) => listNames([home.handle, home.player, home.setter, home.declaration].join(" ")));

  for (const [{ code, player, said, textdraw: { id } }, variable] of withPawnNames(owned, ({ textdraw }) => textdraw.name, [...reserved, ...names])) {
    placements.set(id, {
      textdrawId: id,
      variable,
      handle: player === null ? variable : `${variable}[${player}]`,
      player,
      setter: null,
      declaration: player === null ? `new Text:${variable}` : `new PlayerText:${variable}[MAX_PLAYERS]`,
    });
    issues.set(id, createPawnIssue(code, `${said}, ${variable}.`, id));
  }

  return {
    placements,
    issues: design.flatMap(({ id }) => [issues.get(id)].filter(issue => issue !== undefined)),
    undeclared,
  };
}
