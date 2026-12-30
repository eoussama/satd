import type { TNullable } from "@eoussama/core";
import type { IDocument, IMemberKey } from "@satd/model";

import { EMemberKind } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { getSelectedUnits, isSameUnit, toGroupUnit, toTextDrawUnit, toUnitText } from "./unit.helper.ts";



/*
 * What a click on the canvas takes, of the groups around the TextDraw it is on.
 *
 * A click takes the outermost group, as one. Whoever has gone into a group takes what is right in it from then on: another group there as one,
 * or a TextDraw. A group was gone into when something in it is selected, so nothing has to be remembered: selecting something outside of it goes out again.
 */

/**
 * @description
 * Tells what a click on a TextDraw takes
 *
 * @param id - The id of the TextDraw
 * @returns The TextDraw itself, or the group that is taken as one
 */
export type TReach = (id: string) => IMemberKey;

/**
 * @description
 * Tell which group each group of a document and each TextDraw of it is right in
 *
 * @param document - The document
 * @returns The group each is in, by its id, for the groups and for the TextDraws
 */
function readParents(document: Pick<IDocument, "groups" | "textdraws">): Readonly<Record<"groups" | "textdraws", ReadonlyMap<string, TNullable<string>>>> {
  return {
    groups: new Map(document.groups.map(({ group, id }) => [id, group])),
    textdraws: new Map(document.textdraws.map(({ group, id }) => [id, group])),
  };
}

/**
 * @description
 * Make what tells what a click takes, for as long as the same is selected
 *
 * @param document - The document
 * @param units - What is selected, by which the groups are told that were gone into
 * @param isDeep - Whether a TextDraw itself is taken whatever group it is in, as with Control or Command held
 * @returns What tells it
 */
export function createReach(document: Pick<IDocument, "groups" | "textdraws">, units: ReadonlyArray<IMemberKey>, isDeep: boolean): TReach {
  if (isDeep || document.groups.length === 0) {
    return toTextDrawUnit;
  }

  const parents = readParents(document);
  const entered = new Set<string>();

  for (const { id, kind } of units) {
    let around = parents[kind === EMemberKind.GROUP ? "groups" : "textdraws"].get(id) ?? null;

    while (around !== null && !entered.has(around)) {
      entered.add(around);
      around = parents.groups.get(around) ?? null;
    }
  }

  return (id) => {
    let taken: TNullable<string> = null;

    for (let around = parents.textdraws.get(id) ?? null; around !== null; around = parents.groups.get(around) ?? null) {
      taken = entered.has(around) ? taken : around;
    }

    return taken === null ? toTextDrawUnit(id) : toGroupUnit(taken);
  };
}

/**
 * @description
 * Make what tells what a click takes as things are now
 *
 * @param isDeep - Whether Control or Command is held
 * @returns What tells it
 */
export function readReach(isDeep: boolean): TReach {
  return createReach(useDocumentStore.getState().history.present.state, getSelectedUnits(), isDeep);
}

/**
 * @description
 * Part some TextDraws by what a click on each takes
 *
 * @param ids - The ids of the TextDraws
 * @param reach - Tells what a click takes
 * @returns Each thing with the TextDraws of it that are among them, in their order
 */
export function partByReach(ids: ReadonlyArray<string>, reach: TReach): ReadonlyArray<readonly [thing: IMemberKey, ids: ReadonlyArray<string>]> {
  const parts = new Map<string, readonly [thing: IMemberKey, ids: Array<string>]>();

  for (const id of ids) {
    const thing = reach(id);
    const part = parts.get(toUnitText(thing)) ?? [thing, []];

    part[1].push(id);
    parts.set(toUnitText(thing), part);
  }

  return [...parts.values()];
}

/**
 * @description
 * Tell what is found under a pointer by what a click takes: each thing once, the one on top first
 *
 * @param stack - The ids of the TextDraws there, from the one on top down
 * @param isDeep - Whether Control or Command is held
 * @returns The things, each as one text
 */
export function toThings(stack: ReadonlyArray<string>, isDeep: boolean): Array<string> {
  return [...new Set(stack.map(readReach(isDeep)).map(toUnitText))];
}

/**
 * @description
 * Find what is right in a group on the way to a TextDraw in it
 *
 * @param document - The document
 * @param group - The id of the group
 * @param stack - The ids of the TextDraws to look among, from the one on top down
 * @returns The group or the TextDraw under the first of them that is in the group, or null when none is
 */
export function findInside(document: Pick<IDocument, "groups" | "textdraws">, group: string, stack: ReadonlyArray<string>): TNullable<IMemberKey> {
  const parents = readParents(document);

  for (const id of stack) {
    let inner = toTextDrawUnit(id);

    for (let around = parents.textdraws.get(id) ?? null; around !== null; around = parents.groups.get(around) ?? null) {
      if (around === group) {
        return inner;
      }

      inner = toGroupUnit(around);
    }
  }

  return null;
}

/**
 * @description
 * Take what a press adds to what is selected: a group that holds it is let go of as one, since something in it is what is meant,
 * and what is in a group that is added goes with that
 *
 * @param document - The document
 * @param units - What is selected with it
 * @param added - What was added
 * @returns What is selected
 */
export function withAdded(document: Pick<IDocument, "groups" | "textdraws">, units: ReadonlyArray<IMemberKey>, added: IMemberKey): Array<IMemberKey> {
  const parents = readParents(document);
  const around = (unit: IMemberKey): Array<string> => {
    const groups: Array<string> = [];

    for (let group = parents[unit.kind === EMemberKind.GROUP ? "groups" : "textdraws"].get(unit.id) ?? null; group !== null; group = parents.groups.get(group) ?? null) {
      groups.push(group);
    }

    return groups;
  };
  const holders = new Set(around(added));

  return units.filter(unit => isSameUnit(unit, added) || (!(unit.kind === EMemberKind.GROUP && holders.has(unit.id)) && !(added.kind === EMemberKind.GROUP && around(unit).includes(added.id))));
}
