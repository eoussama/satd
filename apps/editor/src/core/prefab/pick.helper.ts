import type { TNullable } from "@eoussama/core";
import type { IKnownPrefab, TPut } from "../types/prefab.type.ts";

import { getLanguage } from "@satd/language";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { PIECE_TITLES } from "../consts/piece.const.ts";
import { readPrefabs } from "./known.helper.ts";
import { isPlaceable } from "./own.helper.ts";



/**
 * @description
 * What names are put in order by: as a person would, whatever their capitals, and 2 before 10
 */
const NAMES = new Intl.Collator(getLanguage(), { numeric: true, sensitivity: "base" });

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
 * Tell which prefab the tool of the toolbox puts on the canvas where nothing ready-made was picked after it: the one that was picked last, for as long as it is there, or else the one that was changed last.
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

/**
 * @description
 * Tell what the tool for prefabs puts on the canvas: what was picked last, be it ready-made or a prefab. Where nothing was picked yet it is a prefab.
 *
 * @returns What it puts there, or null while nothing was picked and there is no prefab
 */
export function readPut(): TNullable<TPut> {
  return useToolStore.getState().picked.piece ?? readPickedPrefab();
}

/**
 * @description
 * Tell what something is called that the tool for prefabs puts on the canvas
 *
 * @param put - What it puts there
 * @returns The name
 */
export function getPutName(put: TPut): string {
  return typeof put === "string" ? PIECE_TITLES[put] : put.document.name;
}
