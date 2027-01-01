import type { IDocument } from "@satd/model";
import type { IFollowing, TScaler } from "@satd/prefab";

import { toDerivedId } from "@satd/dsl";
import { usePaletteStore } from "../../state/palette.state.ts";
import { listIds } from "../document/id.helper.ts";
import { findFreeGroupName } from "../group/name.helper.ts";
import { findFreeName } from "../textdraw/name.helper.ts";
import { readPrefabs } from "./known.helper.ts";



/**
 * @description
 * Tell what the prefabs of this browser have to say as copies of them are laid out that are given something or are not as large
 *
 * @param scale - Scales the TextDraws of a prefab
 * @returns What gives names in the document of a prefab, as in any other, and what finds one that is in another
 */
export function toWithin(scale: TScaler): Pick<IFollowing, "nameWithin" | "scale" | "toPrefab"> {
  return { scale, nameWithin: document => followIn(document, scale), toPrefab: id => readPrefabs().get(id) };
}

/**
 * @description
 * Tell what a document has to say to what comes into it from a prefab: a name that is free there, which is the one it has in the prefab where that is,
 * the id the name gives, and the palettes of this browser, which go before those of the prefab
 *
 * @param document - The document
 * @param scale - Scales what comes into a copy that is larger or smaller than the prefab
 * @returns What it has to say, which takes note of each name it gives
 */
export function followIn(document: IDocument, scale: TScaler): IFollowing {
  const names = new Set(document.textdraws.map(textdraw => textdraw.name));
  const ids = listIds(document);
  const groupNames = new Set(document.groups.map(group => group.name));
  const groupIds = new Set(document.groups.map(group => group.id));
  const give = (name: string, taken: readonly [names: Set<string>, ids: Set<string>]): { readonly id: string; readonly name: string } => {
    const id = toDerivedId(name, taken[1]);

    taken[0].add(name);
    taken[1].add(id);

    return { id, name };
  };

  return {
    nameTextDraw: name => give(names.has(name) ? findFreeName(names, name) : name, [names, ids]),
    nameGroup: name => give(groupNames.has(name) ? findFreeGroupName(groupNames, name) : name, [groupNames, groupIds]),
    ...toWithin(scale),
    palettes: usePaletteStore.getState().palettes,
  };
}
