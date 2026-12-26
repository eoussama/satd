import type { TNullable } from "@eoussama/core";

import type { IPawnUse, TPawnNumberReader } from "../types/index.ts";



/**
 * @description
 * Find which indexes of a handle are the player its call is for. A player that is given by a name is wherever that name stands.
 * One that is given as a number is the first index that is this number, in a handle that has nothing but numbers: in td[playerid][0]
 * the 0 is a place of an array, whoever the call is for.
 *
 * @param indexes - The indexes of the handle, without their spaces
 * @param player - The player the call is for, or null for a call to a global function
 * @param read - What reads the number an index or a player is given as
 * @returns The indexes, counted from 0
 */
export function findPlayerIndexes(indexes: ReadonlyArray<string>, player: TNullable<string>, read: TPawnNumberReader): Array<number> {
  const found = indexes.flatMap((index, at) => index === player ? [at] : []);

  if (found.length === 0 || read(player ?? "") === null) {
    return found;
  }

  return indexes.every(index => read(index) !== null) ? found.slice(0, 1) : [];
}

/**
 * @description
 * Check if two calls can be for one player. Only two that are each for a number, and not for the same one, cannot:
 * a script calls a player whatever it likes from one function to the next, and 0 may be who it means by playerid.
 * A call to a global function is for every player.
 *
 * @param first - What a call names its TextDraw by
 * @param second - What another call does
 * @param read - What reads the number a player is given as
 * @returns True if they can, false otherwise
 */
export function canBeSamePlayer(first: IPawnUse, second: IPawnUse, read: TPawnNumberReader): boolean {
  if (first.player === null || second.player === null || first.player === second.player) {
    return true;
  }

  const [one, other] = [read(first.player), read(second.player)];

  return one === null || other === null || one === other;
}

/**
 * @description
 * Check if two indexes are one: the same words, or the same number however each is given, such as hud[1] and hud[CLOCK]
 *
 * @param first - An index
 * @param second - Another index
 * @param read - What reads the number an index is given as
 * @returns True if they are, false when they are not, or when nothing tells that they are
 */
function isSameIndex(first: string, second: string, read: TPawnNumberReader): boolean {
  const number = first === second ? null : read(first);

  return first === second || (number !== null && number === read(second));
}

/**
 * @description
 * Check if a call names the place a TextDraw is created in, where the two do not say it in the same words. The player is the same one
 * whatever each calls it, and a number is however it is given. Where a script creates for 0 and keeps that under playerid, no index is the player it creates for, and the one
 * the other call has its player in stands for it, unless that is a number of its own.
 *
 * @param created - What the call that creates it names it by
 * @param used - What the other call names its own by
 * @param read - What reads the number an index is given as
 * @returns True if it does, false when they are two places, or when nothing tells that they are one
 */
export function isSamePlace(created: IPawnUse, used: IPawnUse, read: TPawnNumberReader): boolean {
  const canStand = created.player !== used.player && created.player !== null && used.player !== null && (created.players.length === 0 || used.players.length === 0);

  return created.variable === used.variable && created.indexes.length === used.indexes.length && created.indexes.every((index, at) => {
    const other = used.indexes[at] ?? "";
    const [isPlayer, isOtherPlayer] = [created.players.includes(at), used.players.includes(at)];

    return isSameIndex(index, other, read) || (isPlayer && isOtherPlayer) || (canStand && ((isPlayer && read(other) === null) || (isOtherPlayer && read(index) === null)));
  });
}

/**
 * @description
 * Check if a call may name the place a TextDraw is created in, though nothing in the code tells that it does: an index of either is
 * something only the running script knows, as in a loop over an array
 *
 * @param created - What the call that creates the TextDraw names it by
 * @param used - What the other call names its own by
 * @param read - What reads the number an index is given as
 * @returns True if it may, false when the two are certainly not one place
 */
export function mayBeSamePlace(created: IPawnUse, used: IPawnUse, read: TPawnNumberReader): boolean {
  return created.variable === used.variable && created.indexes.length === used.indexes.length && created.indexes.every((index, at) => {
    const other = used.indexes[at] ?? "";

    return isSameIndex(index, other, read) || read(index) === null || read(other) === null;
  });
}
