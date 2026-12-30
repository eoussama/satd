import type { IPickMode } from "../types/layer.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { listLayers } from "./rows.helper.ts";
import { pickInList } from "./selection.helper.ts";



/**
 * @description
 * Pick a TextDraw where it shows outside the list of layers, the very way a click on its row does: alone, with Shift as the end of a range
 * from the one picked before, and with Control or Command beside what is selected. The next pick counts from it, there and in the list.
 * It is the TextDraw itself that is picked, in whatever groups it is.
 *
 * @param id - The id of the TextDraw
 * @param mode - What the keys held with the pick ask for
 */
export function pickTextDraw(id: string, mode: IPickMode): void {
  const { history, select, selection } = useDocumentStore.getState();
  const { active, anchor, roamed, track } = useLayersStore.getState();
  const next = pickInList(listLayers(history.present.state), { selection, anchor, active, roamed }, id, mode);

  select(next.selection);
  track(next.anchor, next.active);
}
