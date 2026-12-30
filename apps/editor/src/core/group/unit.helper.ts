import type { TNullable } from "@eoussama/core";
import type { IDocument, IGroup, IMemberKey, IPicked, ITextDraw } from "@satd/model";

import type { ISelected } from "../types/selected.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";

import { EMemberKind } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";



/*
 * What is selected, thing by thing: a group that is selected as one is one thing with all that is in it, and so is a TextDraw that is in no such group.
 *
 * The store holds the ids of all the TextDraws that are selected, and beside them the groups that count as one (state/document.state.ts).
 * What is done to each TextDraw alike, as moving them, goes by the first alone. What tells one thing from another, as aligning them
 * or a click on one, goes by what is here. A thing is named by its kind and its id, since a group can have the id of a TextDraw.
 */

/**
 * @description
 * Check if two things are the same one
 *
 * @param first - A group or a TextDraw
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
export function isSameUnit(first: TNullable<IMemberKey>, second: TNullable<IMemberKey>): boolean {
  return first === second || (first !== null && second !== null && first.kind === second.kind && first.id === second.id);
}

/**
 * @description
 * Name a TextDraw as a thing that can be selected
 *
 * @param id - Its id
 * @returns The thing
 */
export function toTextDrawUnit(id: string): IMemberKey {
  return { kind: EMemberKind.TEXTDRAW, id };
}

/**
 * @description
 * Name a group as a thing that can be selected
 *
 * @param id - Its id
 * @returns The thing
 */
export function toGroupUnit(id: string): IMemberKey {
  return { kind: EMemberKind.GROUP, id };
}

/**
 * @description
 * Write a thing as one text, for lists and sets of things to be gone through as those of ids are
 *
 * @param unit - The thing
 * @returns The text, which no other thing has
 */
export function toUnitText(unit: IMemberKey): string {
  return `${unit.kind} ${unit.id}`;
}

/**
 * @description
 * Read a thing from the text toUnitText makes of it
 *
 * @param text - The text
 * @returns The thing
 */
export function readUnitText(text: string): IMemberKey {
  const id = text.slice(text.indexOf(" ") + 1);

  return text.startsWith(EMemberKind.GROUP) ? toGroupUnit(id) : toTextDrawUnit(id);
}

/**
 * @description
 * Find which of some groups something is held by
 *
 * @param holders - The one of them that holds each group, by the id of the group
 * @param group - The id of the group it is in, which can be empty, or null when it is in none
 * @returns The id of the one that holds it, or null when none does
 */
function findHolder(holders: ReadonlyMap<string, string>, group: TNullable<string>): TNullable<string> {
  return group === null ? null : holders.get(group) ?? null;
}

/**
 * @description
 * Tell which of some groups each TextDraw of a document is held by, at any depth
 *
 * @param document - The document
 * @param groups - The ids of the groups, none of them in another
 * @returns The id of the one that holds each TextDraw, by the id of that. One that is in none of them is not in there.
 */
export function findHeld(document: Pick<IDocument, "groups" | "textdraws">, groups: ReadonlyArray<string>): ReadonlyMap<string, string> {
  const holders = findHolders(document, groups);

  return new Map(holders.size === 0
    ? []
    : document.textdraws.flatMap(({ group, id }) => {
        const holder = findHolder(holders, group);

        return holder === null ? [] : [[id, holder] as const];
      }));
}

/**
 * @description
 * Tell for each group of a document which of some groups holds it, itself included
 *
 * @param document - The document
 * @param groups - The ids of the groups, none of them in another
 * @returns The id of the one that holds it, by its own id. One that is in none of them is not in there.
 */
function findHolders(document: Pick<IDocument, "groups">, groups: ReadonlyArray<string>): ReadonlyMap<string, string> {
  const listed = new Set(groups);
  const holders = new Map<string, string>();

  // A group comes after the one it is in.
  for (const { group, id } of listed.size === 0 ? [] : document.groups) {
    const holder = listed.has(id) ? id : findHolder(holders, group);

    if (holder !== null) {
      holders.set(id, holder);
    }
  }

  return holders;
}

/**
 * @description
 * Take what is selected thing by thing, in the order it was selected
 *
 * @param document - The document it is selected in
 * @param selected - The TextDraws, and the groups that count as one
 * @returns The groups and the TextDraws that are in none of them
 */
export function toUnits(document: Pick<IDocument, "groups" | "textdraws">, selected: ISelected): ReadonlyArray<IMemberKey> {
  const { selectedGroups, selection } = selected;

  if (selectedGroups.length === 0) {
    return selection.map(toTextDrawUnit);
  }

  const held = findHeld(document, selectedGroups);
  const listed = new Set<string>();

  return selection.flatMap((id) => {
    const holder = held.get(id);

    if (holder === undefined) {
      return [toTextDrawUnit(id)];
    }

    if (listed.has(holder)) {
      return [];
    }

    listed.add(holder);

    return [toGroupUnit(holder)];
  });
}

/**
 * @description
 * Tell some things apart into groups and TextDraws, for whatever is done to them in the document
 *
 * @param units - The groups and the TextDraws
 * @returns The ids of the groups and those of the TextDraws, each in their order
 */
export function toPicked(units: ReadonlyArray<IMemberKey>): IPicked {
  const list = (kind: IMemberKey["kind"]): Array<string> => units.filter(unit => unit.kind === kind).map(({ id }) => id);

  return { groups: list(EMemberKind.GROUP), textdraws: list(EMemberKind.TEXTDRAW) };
}

/**
 * @description
 * Take some things as what is to be selected, in their order
 *
 * @param document - The document
 * @param units - The groups and the TextDraws
 * @returns The TextDraws, those in the groups where the groups stand, and the groups
 */
export function toSelected(document: Pick<IDocument, "groups" | "textdraws">, units: ReadonlyArray<IMemberKey>): ISelected {
  const { groups, textdraws } = toPicked(units);

  if (groups.length === 0) {
    return { selection: textdraws, selectedGroups: groups };
  }

  const held = new Map<string, Array<string>>(groups.map(id => [id, []]));

  for (const [id, holder] of findHeld(document, groups)) {
    held.get(holder)?.push(id);
  }

  return { selection: units.flatMap(({ id, kind }) => kind === EMemberKind.GROUP ? held.get(id) ?? [] : [id]), selectedGroups: groups };
}

/**
 * @description
 * Leave out the things that have none of some TextDraws
 *
 * @param document - The document
 * @param units - The groups and the TextDraws
 * @param isMeant - Tells by its id whether a TextDraw is one of those
 * @returns The TextDraws among the things that are, and the groups that have one in them that is
 */
export function filterUnits(document: Pick<IDocument, "groups" | "textdraws">, units: ReadonlyArray<IMemberKey>, isMeant: (id: string) => boolean): ReadonlyArray<IMemberKey> {
  const { groups } = toPicked(units);
  const meant = new Set(Array.from(findHeld(document, groups)).filter(([id]) => isMeant(id)).map(([, holder]) => holder));

  return units.filter(({ id, kind }) => kind === EMemberKind.GROUP ? meant.has(id) : isMeant(id));
}

/**
 * @description
 * What was found selected in each document last, thing by thing, with what it was found from: many ask for the same, and a document can hold thousands
 */
const found = new WeakMap<IDocument, ISelected & { readonly units: ReadonlyArray<IMemberKey> }>();

/**
 * @description
 * What was found last of all. The same things in another document are that very list, for whoever goes by which one it is.
 */
let last: ReadonlyArray<IMemberKey> = [];

/**
 * @description
 * Take what is selected in a state of the document thing by thing. It is found once for each state, however many ask.
 *
 * @param state - The state of the document, that of the store unless given
 * @returns The groups that are selected as one and the TextDraws that are in none of them, in the order they were selected
 */
export function getSelectedUnits(state: Pick<IDocumentState, "history" | "selectedGroups" | "selection"> = useDocumentStore.getState()): ReadonlyArray<IMemberKey> {
  const { selectedGroups, selection } = state;
  const document = state.history.present.state;
  const known = found.get(document);

  if (known !== undefined && known.selection === selection && known.selectedGroups === selectedGroups) {
    return known.units;
  }

  const units = toUnits(document, { selection, selectedGroups });

  last = units.length === last.length && units.every((unit, index) => isSameUnit(unit, last[index] ?? null)) ? last : units;
  found.set(document, { selection, selectedGroups, units: last });

  return last;
}

/**
 * @description
 * Find the group that is selected as one, and alone
 *
 * @param state - The state of the document, that of the store unless given
 * @returns The group, or null when none, several or something beside it are selected
 */
export function getSelectedGroup(state: Pick<IDocumentState, "history" | "selectedGroups" | "selection"> = useDocumentStore.getState()): TNullable<IGroup> {
  const [id] = state.selectedGroups;

  return id === undefined || getSelectedUnits(state).length > 1 ? null : state.history.present.state.groups.find(group => group.id === id) ?? null;
}

/**
 * @description
 * Select some things in place of what was selected
 *
 * @param units - The groups, each as one, and the TextDraws
 */
export function selectUnits(units: ReadonlyArray<IMemberKey>): void {
  const { history, select } = useDocumentStore.getState();
  const { selectedGroups, selection } = toSelected(history.present.state, units);

  select(selection, selectedGroups);
}

/**
 * @description
 * Part some TextDraws by the thing each goes with
 *
 * @param textdraws - The TextDraws
 * @param toUnit - Tells the thing a TextDraw goes with: a group, or itself
 * @returns The TextDraws of each thing, none of them empty, in the order the first of each is given in
 */
export function partTextDraws(textdraws: ReadonlyArray<ITextDraw>, toUnit: (textdraw: ITextDraw) => IMemberKey): ReadonlyArray<ReadonlyArray<ITextDraw>> {
  const parts = new Map<string, Array<ITextDraw>>();

  for (const textdraw of textdraws) {
    const key = toUnitText(toUnit(textdraw));
    const part = parts.get(key);

    if (part === undefined) {
      parts.set(key, [textdraw]);
    }
    else {
      part.push(textdraw);
    }
  }

  return [...parts.values()];
}

/**
 * @description
 * Which TextDraws the selected groups of each document were found to hold last. Every button that arranges what is selected asks for it.
 */
const heldIn = new WeakMap<IDocument, { readonly groups: ReadonlyArray<string>; readonly held: ReadonlyMap<string, string> }>();

/**
 * @description
 * Part some TextDraws by the thing each is selected with: those of a group that is selected as one together, and any other alone
 *
 * @param textdraws - The TextDraws, all of them selected
 * @param state - The state of the document, that of the store unless given
 * @returns The TextDraws of each thing, none of them empty, in the order the first of each is given in
 */
export function partByUnit(textdraws: ReadonlyArray<ITextDraw>, state: Pick<IDocumentState, "history" | "selectedGroups"> = useDocumentStore.getState()): ReadonlyArray<ReadonlyArray<ITextDraw>> {
  const document = state.history.present.state;
  const known = heldIn.get(document);
  const held = known?.groups === state.selectedGroups ? known.held : findHeld(document, state.selectedGroups);

  heldIn.set(document, { groups: state.selectedGroups, held });

  return partTextDraws(textdraws, ({ id }) => {
    const holder = held.get(id);

    return holder === undefined ? toTextDrawUnit(id) : toGroupUnit(holder);
  });
}
