import type { IMemberKey } from "@satd/model";

import { getSelectedUnits } from "../core/group/unit.helper.ts";
import { useSettledDocument } from "./settled-document.hook.ts";



/**
 * @description
 * Read what is selected thing by thing, and keep it up to date: a group that is selected as one is one thing, and so is a TextDraw that is in no such group.
 * It holds still while something is dragged on the canvas, and stays the very same list for as long as the same is selected.
 *
 * @returns The groups and the TextDraws, in the order they were selected
 */
export function useSelectedUnits(): ReadonlyArray<IMemberKey> {
  return useSettledDocument(getSelectedUnits);
}
