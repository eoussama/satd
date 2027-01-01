import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { TPawnIssueCode } from "../enums/index.ts";
import type { IPawnHandleParts, IPawnHome, IPawnIssue, IPawnPlacement, IPawnPlacements } from "../types/index.ts";

import { t } from "@satd/language";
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
 * @param players - Which of its indexes are the player
 * @param toPlayer - What writes the player, given what the handle has for it
 * @returns The handle, with those indexes written that way
 */
export function withPlayer(handle: string, players: ReadonlyArray<number>, toPlayer: (player: string) => string): string {
  const parts = players.length === 0 ? null : splitHandle(handle);

  return parts === null ? handle : withIndexes(handle, parts, (text, at) => players.includes(at) ? toPlayer(text) : text);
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
  const { home: { players }, parts } = one;

  return `${parts.variable}${parts.indexes.map(({ text }, at) => at === without ? "[]" : `[${players.includes(at) ? PLAYER_INDEX : text}]`).join("")}`;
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

    return home === undefined || parts === null ? [] : [[textdraw.id, { textdraw, home, parts, at: findPlaceIndex(parts, home.players) }]];
  }));
}

/**
 * @description
 * Leave out of a declaration what it gives its variable to start with
 *
 * @param declaration - The declaration, such as new Text:td = Text:INVALID_TEXT_DRAW
 * @returns What stands before that, such as new Text:td
 */
function toBare(declaration: string): string {
  return declaration.replace(/\s*=[\s\S]*$/, "");
}

/**
 * @description
 * Tell how many places a declaration gives its variable, which is all that code that names one of them has to agree with
 *
 * @param declaration - The declaration
 * @returns The sizes with their brackets and without their spaces, an empty text for a plain variable
 */
function toSizes(declaration: string): string {
  return toBare(declaration).replace(/^[^[]*/, "").replaceAll(/\s/g, "");
}

/**
 * @description
 * Check if a TextDraw can be kept in a variable that is declared some way, whatever its script declares for it
 *
 * @param one - The TextDraw, with what its script keeps it in
 * @param declaration - How the variable is declared, or null for one that nothing declares
 * @returns True if its handle names a place of that variable, false otherwise
 */
function fitsDeclaration(one: IKept, declaration: TNullable<string>): boolean {
  const own = one.home.declaration;

  return own === null || declaration === null || toSizes(own) === toSizes(declaration);
}

/**
 * @description
 * Find the TextDraws that stay where their script has them. Where two would have one place, as after the same script was
 * read twice, it is the first one's, and a copy has it only when the original is gone. So it is where one variable is declared
 * with other places, as in two scripts or in two functions of one: the code can declare it only once.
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
    const isFree = !claimed.has(key) && fitsDeclaration(one, declared);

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
    const indexes = all.map(({ home, parts }) => home.players.includes(at) ? PLAYER_INDEX : parts.indexes[at]?.text ?? "");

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
    let place = next < size ? next : 0;

    while (used.has(place)) {
      place += 1;
    }

    if (place >= size) {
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
 * @param declaration - How the variable it would be kept in is declared, or null for one that is not
 * @returns The reason, as a sentence
 */
function explain(one: IKept | undefined, declaration: TNullable<string>): string {
  if (one === undefined || one.home.isCopy) {
    return t("pawn.itIsNotInTheScript");
  }

  const { handle, player } = one.home;

  if (isSameScope(one)) {
    return fitsDeclaration(one, declaration)
      ? t("pawn.anotherTextdrawIsKeptInHandleAlready", { handle })
      : t("pawn.theScriptHasAnotherVariableAndOnly", { variable: one.parts.variable });
  }

  return t(player === null ? "pawn.itIsGlobalInTheScriptAndPlayer" : "pawn.itIsPerPlayerInTheScriptAndGlobal", { handle });
}

/**
 * @description
 * Tell of a TextDraw that stays where its script has it, and shares that with another one in the code though it need not in the script
 *
 * @param one - The TextDraw, with what its script keeps it in
 * @param isTaken - Whether the code creates another TextDraw there before it
 * @param declaration - How the code declares the variable, or null when it does not
 * @returns What there is to tell, or null when there is nothing
 */
function tellShared(one: IKept, isTaken: boolean, declaration: TNullable<string>): TNullable<IPawnIssue> {
  const { home, parts: { variable }, textdraw: { id } } = one;

  const [own, written] = [toBare(home.declaration ?? ""), toBare(declaration ?? "")];

  if (own !== "" && written !== "" && own !== written) {
    return createPawnIssue(EPawnIssueCode.SHARED_VARIABLE, t("pawn.inTheScriptItIsInAnother", { variable, own, written }), id);
  }

  return isTaken ? createPawnIssue(EPawnIssueCode.SHARED_VARIABLE, t("pawn.theScriptCreatesAnotherTextdrawInHandle", { handle: home.handle }), id) : null;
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
      const player = home.setter ?? home.player ?? "";
      const place = `${toPlaceKey(one)} ${/^\d/.test(player) ? player : PLAYER_INDEX}`;
      const declaration = declarations.get(variable) ?? null;
      const shared = tellShared(one, created.has(place), declaration);

      if (shared !== null) {
        issues.set(id, shared);
      }

      created.add(place);
      placements.set(id, { textdrawId: id, variable, handle: home.handle, player: home.player, setter: home.setter, players: home.players, declaration });

      continue;
    }

    // A copy goes beside what it is a copy of, wherever it lies in the design, and in no array where that is in none.
    // So does one that another has the place of, unless the array they are both for is declared with other places than its own.
    const declaration = declarations.get(one?.parts.variable ?? "") ?? null;
    const own = one !== undefined && isSameScope(one) ? one : undefined;
    const near = own === undefined ? numbered.get(id) : [own].find(({ home }) => home.array !== null && fitsDeclaration(own, declaration));
    const taken = near === undefined ? null : takePlace(near);

    if (near !== undefined && taken !== null) {
      const { home: { player, players, setter }, parts: { variable } } = near;

      placements.set(id, { textdrawId: id, variable, handle: taken.handle, player, setter, players, declaration: declarations.get(variable) ?? null });
      issues.set(id, createPawnIssue(EPawnIssueCode.ADDED_TEXTDRAW, `${explain(one, declaration)} ${t(taken.isNext ? "pawn.itIsKeptInTheNextPlace" : "pawn.itIsKeptInAFreePlace", { handle: taken.handle })}`, id));

      continue;
    }

    const player = (own ?? nearest.get(id))?.home.player ?? PLAYER_PARAMETER;

    owned.push({
      textdraw,
      player: scope === EScope.PLAYER ? isPawnName(player) ? player : PLAYER_PARAMETER : null,
      code: near === undefined ? EPawnIssueCode.ADDED_TEXTDRAW : EPawnIssueCode.ARRAY_FULL,
      said: near === undefined
        ? t("pawn.oneItHasAVariableOfIts", { one: explain(one, declaration) })
        : t("pawn.allPlacesOfVariableAreTaken", { count: near.home.array?.size ?? 0, variable: near.parts.variable }),
    });
  }

  // What a TextDraw was kept in before it was changed is still a variable of the script.
  const written = new Set([...known.values()].flatMap(({ home }) => [home.handle, home.player, home.setter, home.declaration]));
  const names = [...written].flatMap(source => source === null ? [] : listNames(source)).flatMap(name => [name, name.replaceAll("::", "_")]);

  for (const [{ code, player, said, textdraw: { id } }, variable] of withPawnNames(owned, ({ textdraw }) => textdraw.name, [...reserved, ...names])) {
    placements.set(id, {
      textdrawId: id,
      variable,
      handle: player === null ? variable : `${variable}[${player}]`,
      player,
      setter: null,
      players: player === null ? [] : [0],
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
