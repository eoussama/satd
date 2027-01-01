import type { IDocument, TColorField } from "@satd/model";

import { EColorField, withNamedColor } from "@satd/model";
import { followPrefab, listCopies, settleHeld } from "@satd/prefab";
import { readPrefabs } from "./known.helper.ts";
import { toHeldSettling } from "./own.helper.ts";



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
