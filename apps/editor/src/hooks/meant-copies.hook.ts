import type { IMeantCopy } from "../core/types/prefab.type.ts";

import { useMemo } from "react";
import { readCopies } from "../core/prefab/copies.helper.ts";
import { usePrefabStore } from "../state/prefab.state.ts";
import { readSettledDocument } from "../state/stores.helper.ts";
import { useSettledDocument } from "./settled-document.hook.ts";



/**
 * @description
 * Read the copies of prefabs that are meant by what is selected, and keep them up to date with the document and with the prefabs there are.
 * They hold still while something is dragged on the canvas.
 *
 * @returns The copies, none while nothing of one is selected
 */
export function useMeantCopies(): ReadonlyArray<IMeantCopy> {
  const state = useSettledDocument(readSettledDocument);
  const prefabs = usePrefabStore(store => store.prefabs);

  return useMemo(() => prefabs.length === 0 ? [] : readCopies(state), [state, prefabs]);
}
