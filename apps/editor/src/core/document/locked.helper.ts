import type { TNullable } from "@eoussama/core";
import type { IMemberKey, IPicked } from "@satd/model";

import { useDocumentStore } from "../../state/document.state.ts";
import { listInside } from "../group/inside.helper.ts";
import { filterUnits, getSelectedUnits, toPicked } from "../group/unit.helper.ts";



/*
 * What a lock keeps. This is the one place it is decided, for every tool and every command that acts on what is selected.
 *
 * - A locked TextDraw stays as it is and where it is. It is not moved, nudged, resized, aligned, spread or mirrored, not put elsewhere
 *   in the order, not given the other scope, not cut and not deleted. What else is selected goes on without it,
 *   and where nothing else is, the command is not available.
 * - What only reads it takes it like any other: it is copied, duplicated and zoomed to. A copy is not locked.
 * - A click and a rectangle on the canvas pass through it, and Select all leaves it out, as it does what is hidden.
 *   It is selected by its row in the list of layers, or where it is locked while it is selected.
 * - What is done to one TextDraw by its own name is done: its row in the list of layers can be renamed and dragged,
 *   and the fields of the properties change what they show.
 * - A group is locked where everything in it is. One with some that are not goes on without the locked ones as any selection does,
 *   but for its place in the order: what is in a group stands together, so the group goes elsewhere whole.
 * - A copy of a prefab follows the original with what is locked in it too: a lock keeps a hand from it, and not the prefab.
 *   What was changed on a locked one is put back by its own row in the properties, and stays where all of the copy is put back.
 * - What is ready-made is laid out around a part of it that is locked, which stays as it is, by hand from then on. With all of it locked what it is set to is off,
 *   and its numbers in the properties change it whole.
 * - Which TextDraws are held together is nothing of what they are. Whatever is selected is grouped, and any group is taken apart.
 *
 * A hidden TextDraw that is selected was picked in the list of layers too, and is not kept from anything:
 * only what goes by where something is seen, as aligning does, leaves it out.
 */

/**
 * @description
 * List the selected TextDraws that can be changed: those that are not locked
 *
 * @returns Their ids, in the order they were selected
 */
export function readUnlocked(): ReadonlyArray<string> {
  const { selection, locked } = useDocumentStore.getState();

  return locked.size === 0 ? selection : selection.filter(id => !locked.has(id));
}

/**
 * @description
 * List the TextDraws of the document that everything is selected with: those that are neither hidden nor locked
 *
 * @returns Their ids, in the order of the document
 */
export function readSelectable(): ReadonlyArray<string> {
  const { history, hidden, locked } = useDocumentStore.getState();

  return history.present.state.textdraws.filter(({ id }) => !hidden.has(id) && !locked.has(id)).map(({ id }) => id);
}

/**
 * @description
 * List what everything right in a group is selected with, or everything outside of every group: the TextDraws that are neither hidden nor locked,
 * and the groups that have one in them that is not, each as one
 *
 * @param group - The id of the group, or null for what is in none, which it is unless given
 * @returns The groups and the TextDraws, in the order they are drawn
 */
export function readSelectableUnits(group: TNullable<string> = null): ReadonlyArray<IMemberKey> {
  const { history } = useDocumentStore.getState();
  const document = history.present.state;
  const selectable = new Set(readSelectable());

  return filterUnits(document, listInside(document, group === null ? null : [group]), id => selectable.has(id));
}

/**
 * @description
 * Tell what of the selection can be put elsewhere in the order: each TextDraw that is not locked, and each group that is selected as one
 * and has one in it that is not
 *
 * @returns The groups and the TextDraws
 */
export function readUnlockedPicked(): IPicked {
  const { history, locked } = useDocumentStore.getState();
  const units = getSelectedUnits();

  return toPicked(locked.size === 0 ? units : filterUnits(history.present.state, units, id => !locked.has(id)));
}
