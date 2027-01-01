import type { IKnownPrefab } from "../types/prefab.type.ts";

import { usePrefabStore } from "../../state/prefab.state.ts";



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
