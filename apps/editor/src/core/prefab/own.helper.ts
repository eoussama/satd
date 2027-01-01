import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, TColorField } from "@satd/model";
import type { IPieceSettling, ISettling } from "@satd/prefab";

import { EColorField, isHolder, listGroupTextDraws, withNamedColor } from "@satd/model";
import { canHold, dropSettings, followPrefab, isAhead, isPiece, layHeld, listCopies, scaleNumbers, settleHeld } from "@satd/prefab";
import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { withMembers } from "../utils/set.ts";
import { readPrefabs } from "./known.helper.ts";
import { followIn } from "./naming.helper.ts";
import { createScaler } from "./scale.helper.ts";
import { readUnlike } from "./unlike.helper.ts";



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
 * Tell what is asked for as a document is brought to the rules of what is made after something, once it was changed
 *
 * @param before - The document before the change
 * @returns What tells of the prefabs its copies follow, and what it has to say to what comes into it
 */
function toHeldSettling(before: IDocument): ISettling {
  return {
    toFollowing: document => followIn(document, createScaler(useGameStore.getState().data, useViewStore.getState().screen)),
    // One of another version can have the same in it all the same, and one of an older one waits for somebody to bring it up to date.
    toPrefab: (copy, id) => {
      const prefab = readPrefabs().get(copy.prefab) ?? null;

      return prefab === null || copy.version === prefab.version || !readUnlike(before, prefab).has(id) ? prefab : null;
    },
    isPart,
  };
}

/**
 * @description
 * Tell what is hidden or locked once parts came into what is ready-made or into a copy of a prefab, as corners do as they are made round. Each is shown and free,
 * whatever had its id before, but in something that is hidden or locked as a whole.
 *
 * @param before - The document before
 * @param after - The document after
 * @param marked - The ids of what was hidden, or of what was locked
 * @returns The ids of what is now, which are the very ones that were given where nothing came in
 */
export function markComing(before: IDocument, after: IDocument, marked: ReadonlySet<string>): ReadonlySet<string> {
  if (marked.size === 0 || before.textdraws === after.textdraws || !after.groups.some(isHolder)) {
    return marked;
  }

  const known = new Set(before.textdraws.map(({ id }) => id));
  const were = new Set(before.groups.filter(isHolder).map(({ id }) => id));
  const added = new Map(after.textdraws.filter(({ id }) => !known.has(id)).map(textdraw => [textdraw.id, textdraw]));

  return added.size === 0
    ? marked
    : after.groups.filter(group => isHolder(group) && were.has(group.id)).reduce((next, group) => {
        // What somebody puts into a copy is no part of it, and is to be seen.
        const coming = listGroupTextDraws(after, [group.id]).filter(id => added.has(id) && (isPiece(group) || added.get(id)?.part !== undefined));

        return coming.length === 0 ? next : withMembers(next, coming, listGroupTextDraws(before, [group.id]).every(textdraw => marked.has(textdraw)));
      }, marked);
}

/**
 * @description
 * Bring the copies of prefabs and what is ready-made in the document being edited to the rules, once the document was changed: what was changed on one is its own
 * from then on, in a prefab that is edited a copy of itself is a plain group, however it came there, and what is ready-made is what it is set to.
 * In a prefab everything that takes a setting of it has the value of that, and no other project has settings.
 *
 * @param before - The document before
 * @param after - The document after
 * @param locked - The ids of the TextDraws that are locked, none unless given
 * @returns The document after with that, which is the very one it was where there is nothing to say
 */
export function settleCopies(before: IDocument, after: IDocument, locked: ReadonlySet<string> = new Set()): IDocument {
  return before === after
    ? after
    : settleHeld(before, useProjectStore.getState().prefab === null ? dropSettings(after) : after, {
        ...toHeldSettling(before),
        isStanding: ({ prefab }) => isPlaceable(prefab),
        isLocked: id => locked.has(id),
      });
}

/**
 * @description
 * Lay out anew what in a document is made after something, once it was changed and nobody changed anything on a copy: one that no store holds, of a tab that is not on
 * or of a prefab nobody has open, and any that went along with a palette. Nothing of it is taken for locked.
 *
 * @param before - The document before
 * @param after - The document after
 * @returns The document after with that, which is the very one it was where there is nothing to lay out
 */
export function layAside(before: IDocument, after: IDocument): IDocument {
  return before === after ? after : layHeld(before, after, toHeldSettling(before));
}

/**
 * @description
 * Have the copies of prefabs in a document that somebody wrote go by what their TextDraws say. One who writes a screen as text, or has a chat do it, gives a copy another text
 * and does not say that it is its own. What is otherwise than in the prefab is taken as changed on the copy, as far as this browser has the prefab in the version the copy is as:
 * it would be lost with the next change of that otherwise. Where things are and how large says nothing of it, since a copy can stand anywhere.
 *
 * @param document - The document
 * @param isMeant - Tells by the id of its group which copies are looked at, which are all unless it is given
 * @returns The document, in which every TextDraw is as it is written, and which is the very one it was where there is no such copy
 */
export function claimCopies(document: IDocument, isMeant: (id: string) => boolean = () => true): IDocument {
  const settling = toHeldSettling(document);
  const prefabs = Array.from(readPrefabs().values()).filter(({ id, version }) => listCopies(document, id).some(({ copy, id: group }) => copy.version === version && isMeant(group)));

  if (prefabs.length === 0) {
    return document;
  }

  const laid = prefabs.reduce((next, prefab) => followPrefab(next, prefab, settling.toFollowing(next), (copy, id) => copy.version === prefab.version && isMeant(id) ? copy : null), document);
  const written = new Map(document.textdraws.map(textdraw => [textdraw.id, textdraw]));

  // A palette of a text can have another id than the one the prefab goes by, and other colors than that has by now. What follows a color of the same name is as in the prefab.
  const textdraws = laid.textdraws.map((textdraw) => {
    const own = written.get(textdraw.id);
    const isSame = (field: TColorField): boolean => own?.[field] === textdraw[field] || (own?.named?.[field] !== undefined && own.named[field].color === textdraw.named?.[field]?.color);

    return own === undefined ? textdraw : Object.values(EColorField).filter(isSame).reduce((next, field) => withNamedColor({ ...next, [field]: own[field] }, field, own.named?.[field]), textdraw);
  });

  return settleHeld({ ...laid, textdraws }, document, settling);
}
