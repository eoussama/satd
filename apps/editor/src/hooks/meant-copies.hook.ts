import type { IMeantCopy } from "../core/types/prefab.type.ts";

import { useMemo } from "react";
import { readCopies } from "../core/prefab/copies.helper.ts";
import { useGameStore } from "../state/game.state.ts";
import { usePrefabStore } from "../state/prefab.state.ts";
import { readSettledDocument } from "../state/stores.helper.ts";
import { useViewStore } from "../state/view.state.ts";
import { useSettledDocument } from "./settled-document.hook.ts";



/**
 * @description
 * Read the copies of prefabs that are meant by what is selected, and keep them up to date with the document and with the prefabs there are.
 * They hold still while something is dragged on the canvas. Whether one is as its prefab is asked again on another target screen
 * and with other game files, which one that is larger or smaller is laid out by.
 *
 * @returns The copies, none while nothing of one is selected
 */
export function useMeantCopies(): ReadonlyArray<IMeantCopy> {
  const state = useSettledDocument(readSettledDocument);
  const prefabs = usePrefabStore(store => store.prefabs);
  const screen = useViewStore(store => store.screen);
  const data = useGameStore(store => store.data);

  return useMemo(() => prefabs.length === 0 ? [] : readCopies(state, { data, screen }), [state, prefabs, data, screen]);
}
