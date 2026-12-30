import type { TNullable } from "@eoussama/core";
import type { IKnownPrefab } from "../types/prefab.type.ts";

import { usePrefabStore } from "../../state/prefab.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { isPlaceable, readPrefabs } from "./own.helper.ts";



/**
 * @description
 * What names are put in order by: as a person would, whatever their capitals, and 2 before 10
 */
const NAMES = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/**
 * @description
 * List the prefabs of this browser by their names
 *
 * @param prefabs - The prefabs, those of the store unless given
 * @returns The prefabs, in the order of their names
 */
export function listPrefabs(prefabs: ReadonlyArray<IKnownPrefab> = usePrefabStore.getState().prefabs): ReadonlyArray<IKnownPrefab> {
  return prefabs.toSorted((first, second) => NAMES.compare(first.document.name, second.document.name));
}

/**
 * @description
 * Tell which prefab the tool of the toolbox puts on the canvas: the one that was picked last, for as long as it is there, or else the one that was changed last.
 * One that cannot be put into the project that is on, as a prefab into itself, is passed over where another can.
 *
 * @returns The prefab, or null while there is none
 */
export function readPickedPrefab(): TNullable<IKnownPrefab> {
  const picked = readPrefabs().get(useToolStore.getState().picked.prefab ?? "");
  const newest = usePrefabStore.getState().prefabs.toSorted((first, second) => second.version - first.version);
  const order = picked === undefined ? newest : [picked, ...newest];

  return order.find(({ id }) => isPlaceable(id)) ?? order[0] ?? null;
}
