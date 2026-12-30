import { useDocumentStore } from "../../state/document.state.ts";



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
