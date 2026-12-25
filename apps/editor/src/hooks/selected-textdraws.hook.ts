import type { ITextDraw } from "@satd/model";

import { getSelectedTextDraws } from "../core/document/selection.helper.ts";
import { useSettledDocument } from "./settled-document.hook.ts";



/**
 * @description
 * Read the selected TextDraws, and keep them up to date. They come in the order of the document,
 * and hold still while something is dragged on the canvas. The list stays the very same list for as long
 * as neither the TextDraws of the document nor the selection change.
 *
 * @returns The selected TextDraws, none when nothing is selected
 */
export function useSelectedTextDraws(): ReadonlyArray<ITextDraw> {
  return useSettledDocument(getSelectedTextDraws);
}
