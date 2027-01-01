import type { IDocument, TColorField } from "@satd/model";

import { EColorField, withNamedColor } from "@satd/model";
import { followPrefab, isBehind, isCopy, listCopies, settleHeld } from "@satd/prefab";
import { readPrefabs } from "./known.helper.ts";
import { toHeldSettling } from "./own.helper.ts";
import { readUnlike } from "./unlike.helper.ts";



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

    // What is in no copy is the very one it was: as another one it would count as changed, and what is ready-made would be laid out anew.
    return own === undefined || own === textdraw ? textdraw : Object.values(EColorField).filter(isSame).reduce((next, field) => withNamedColor({ ...next, [field]: own[field] }, field, own.named?.[field]), textdraw);
  });

  return settleHeld({ ...laid, textdraws }, document, settling);
}

/**
 * @description
 * Have copies of prefabs say that they are of another version
 *
 * @param document - The document
 * @param versions - The versions, by the ids of their groups
 * @returns The document with that, which is the very one it was where there are none
 */
function withVersions(document: IDocument, versions: ReadonlyMap<string, number>): IDocument {
  return versions.size === 0
    ? document
    : {
        ...document,
        groups: document.groups.map((group) => {
          const version = versions.get(group.id);

          return version === undefined || !isCopy(group) ? group : { ...group, copy: { ...group.copy, version } };
        }),
      };
}

/**
 * @description
 * Have the copies of a document that are as their prefab is now say so. A prefab that is changed in nothing a copy has of it, as where it is given a setting, leaves that
 * in the version it was. It is no other for that here, but once a chat changed something in it `claimCopies` could not tell that from what the prefab had before.
 *
 * @param document - The document of the project that is on
 * @returns The document as it is handed out, which is the very one it was where no copy is of an older version and as the prefab all the same
 */
export function withNewestVersions(document: IDocument): IDocument {
  const versions = new Map<string, number>();

  for (const prefab of readPrefabs().values()) {
    const behind = listCopies(document, prefab.id).filter(({ copy }) => isBehind(copy, prefab));
    const unlike = behind.length === 0 ? null : readUnlike(document, prefab);

    behind.filter(({ id }) => unlike?.has(id) === false).forEach(({ id }) => versions.set(id, prefab.version));
  }

  return withVersions(document, versions);
}

/**
 * @description
 * Have the copies of a document that came back after it was handed out be of the version they are in here: what was changed on a copy is only looked for where that is the same
 *
 * @param before - The document as it is here
 * @param after - The document as it came back
 * @param groups - The ids of the groups there, by those of the same groups here
 * @returns The document as it came back with that, which is the very one it was where no version is another one for having been handed out
 */
export function withVersionsOf(before: IDocument, after: IDocument, groups: ReadonlyMap<string, string>): IDocument {
  const here = new Map(listCopies(before).map(({ copy, id }) => [groups.get(id), copy]));
  const later = listCopies(after).flatMap(({ copy, id }) => {
    const known = here.get(id);

    return known !== undefined && known.prefab === copy.prefab && known.version < copy.version ? [{ id, known: known.version, version: copy.version }] : [];
  });

  if (later.length === 0) {
    return after;
  }

  const newest = new Map(listCopies(withNewestVersions(before)).map(({ copy, id }) => [groups.get(id), copy.version]));

  return withVersions(after, new Map(later.filter(({ id, version }) => version <= (newest.get(id) ?? 0)).map(({ id, known }) => [id, known])));
}
