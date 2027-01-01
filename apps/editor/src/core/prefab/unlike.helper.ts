import type { IDocument } from "@satd/model";

import type { IKnownPrefab, ILaidBy } from "../types/prefab.type.ts";

import { createUnlikeList } from "@satd/prefab";
import { useGameStore } from "../../state/game.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { isSameSize } from "../view/screen.helper.ts";
import { toWithin } from "./naming.helper.ts";
import { createScaler } from "./scale.helper.ts";



/**
 * @description
 * What lists the copies that are not as a prefab is, with what it lays them out by
 */
interface ICompared extends ILaidBy {

  /**
   * @description
   * Lists those of a document, and remembers what it found
   */
  readonly list: (document: IDocument) => ReadonlySet<string>;
}

/**
 * @description
 * What each prefab was compared with last. All that tells of copies asks for it, some of that with every move of the camera, and a prefab is never changed in place.
 */
const compared = new WeakMap<IKnownPrefab, ICompared>();

/**
 * @description
 * List the copies of a document that are not as a prefab is, but for what is their own, whatever the versions of the two say.
 * After a change of the document only the copies that changed are looked at again, until it is shown on another screen or with other game files.
 *
 * @param document - The document
 * @param prefab - The prefab
 * @param ground - What the copies are laid out by, as they are in the project that is on unless given
 * @returns The ids of their groups
 */
export function readUnlike(document: IDocument, prefab: IKnownPrefab, ground: ILaidBy = { data: useGameStore.getState().data, screen: useViewStore.getState().screen }): ReadonlySet<string> {
  const { data, screen } = ground;
  const known = compared.get(prefab);

  if (known !== undefined && known.data === data && isSameSize(known.screen, screen)) {
    return known.list(document);
  }

  const list = createUnlikeList(prefab, toWithin(createScaler(data, screen)));

  compared.set(prefab, { data, screen, list });

  return list(document);
}
