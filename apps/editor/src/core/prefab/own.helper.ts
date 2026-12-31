import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument } from "@satd/model";
import type { IPieceSettling } from "@satd/prefab";

import type { IKnownPrefab } from "../types/prefab.type.ts";

import { listGroupTextDraws } from "@satd/model";
import { canHold, dropCopies, isAhead, isCopy, isPiece, scaleNumbers, settlePieces, trackCopies } from "@satd/prefab";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { withMembers } from "../utils/set.ts";
import { followIn } from "./naming.helper.ts";



/**
 * @description
 * The prefabs of the store by their ids, by the list they were found in: every change of a document asks for them
 */
const known = new WeakMap<ReadonlyArray<IKnownPrefab>, ReadonlyMap<string, IKnownPrefab>>();

/**
 * @description
 * Read the prefabs of this browser by their ids
 *
 * @returns The prefabs
 */
export function readPrefabs(): ReadonlyMap<string, IKnownPrefab> {
  const { prefabs } = usePrefabStore.getState();
  const found = known.get(prefabs) ?? new Map(prefabs.map(prefab => [prefab.id, prefab]));

  known.set(prefabs, found);

  return found;
}

/**
 * @description
 * Check if a copy of a prefab can stand in the project that is on. In a prefab that is edited none can that is of it or of one it is in.
 *
 * @param prefab - The id of the prefab the copy is of
 * @returns True if it can, false otherwise
 */
export function isPlaceable(prefab: string): boolean {
  const { id, prefab: mark } = useProjectStore.getState();

  return mark === null || canHold(readPrefabs(), id, prefab);
}

/**
 * @description
 * Tell why no copy of a prefab can stand in the project that is on
 *
 * @param prefab - The id of the prefab the copy is of
 * @returns The reason, in a few words that go after its name, or null when one can
 */
export function explainUnplaceable(prefab: string): TNullable<string> {
  if (isPlaceable(prefab)) {
    return null;
  }

  return prefab === useProjectStore.getState().id ? "Cannot be in itself" : "Holds this prefab";
}

/**
 * @description
 * Check if the prefab of a copy has a part. One that is typed over in the text goes by many names on the way, none of which is missing from the copy after.
 *
 * @param copy - What the copy says of itself
 * @param part - What the copy says something in it is
 * @returns True if it has, or this browser cannot know, since it does not have the prefab or an older version of it alone. False otherwise.
 */
function isPart(copy: ICopy, part: string): boolean {
  const prefab = readPrefabs().get(copy.prefab);

  return prefab === undefined || isAhead(copy, prefab) || prefab.document.textdraws.some(({ id }) => id === part);
}

/**
 * @description
 * Tell what is asked for as what is ready-made in a document is laid out anew
 *
 * @param document - The document
 * @param locked - The ids of the TextDraws that stay as they are, none unless given
 * @returns What gives a part that comes in a free name, once one does, and what tells of a TextDraw whether it stays
 */
export function toSettling(document: IDocument, locked: ReadonlySet<string> = new Set()): IPieceSettling {
  return { toNames: () => followIn(document, scaleNumbers), isLocked: id => locked.has(id) };
}

/**
 * @description
 * Tell what is hidden or locked once parts came into what is ready-made, as its corners do as they are made round. Each is shown and free,
 * whatever had its id before, but in something that is hidden or locked as a whole.
 *
 * @param before - The document before
 * @param after - The document after
 * @param marked - The ids of what was hidden, or of what was locked
 * @returns The ids of what is now, which are the very ones that were given where nothing came in
 */
export function markComing(before: IDocument, after: IDocument, marked: ReadonlySet<string>): ReadonlySet<string> {
  if (marked.size === 0 || before.textdraws === after.textdraws || !after.groups.some(isPiece)) {
    return marked;
  }

  const known = new Set(before.textdraws.map(({ id }) => id));
  const were = new Set(before.groups.filter(isPiece).map(({ id }) => id));

  return after.groups.filter(group => isPiece(group) && were.has(group.id)).reduce((next, { id }) => {
    const added = listGroupTextDraws(after, [id]).filter(textdraw => !known.has(textdraw));

    return added.length === 0 ? next : withMembers(next, added, listGroupTextDraws(before, [id]).every(textdraw => marked.has(textdraw)));
  }, marked);
}

/**
 * @description
 * Bring the copies of prefabs and what is ready-made in the document being edited to the rules, once the document was changed: what was changed on one is its own
 * from then on, in a prefab that is edited a copy of itself is a plain group, however it came there, and what is ready-made is what it is set to.
 *
 * @param before - The document before
 * @param after - The document after
 * @param locked - The ids of the TextDraws that are locked, none unless given
 * @returns The document after with that, which is the very one it was where there is nothing to say
 */
export function settleCopies(before: IDocument, after: IDocument, locked?: ReadonlySet<string>): IDocument {
  const tracked = before === after || !after.groups.some(isCopy) ? after : dropCopies(trackCopies(before, after, isPart), ({ prefab }) => !isPlaceable(prefab));

  return settlePieces(before, tracked, toSettling(tracked, locked));
}
