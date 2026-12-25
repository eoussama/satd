import type { ITextDraw } from "@satd/model";

import { useMemo } from "react";
import { useDocumentStore } from "../state/document.state.ts";



/**
 * @description
 * Read the selected TextDraws, and keep them up to date. They come in the order of the document,
 * and the list stays the very same list for as long as neither the TextDraws of the document nor the selection change.
 *
 * @returns The selected TextDraws, none when nothing is selected
 */
export function useSelectedTextDraws(): ReadonlyArray<ITextDraw> {
  const textdraws = useDocumentStore(state => state.history.present.state.textdraws);
  const selection = useDocumentStore(state => state.selection);

  return useMemo(() => {
    const selected = new Set(selection);

    return selected.size === 0 ? [] : textdraws.filter(textdraw => selected.has(textdraw.id));
  }, [textdraws, selection]);
}
