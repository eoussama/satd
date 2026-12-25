import type { IDocumentState } from "../core/types/state/document-state.type.ts";

import { useSyncExternalStore } from "react";
import { readSettledDocument, subscribeToSettledDocument } from "../state/stores.helper.ts";



/**
 * @description
 * Read something of the document being edited or of what is selected in it, and keep it up to date, as the panels do:
 * while something is dragged on the canvas it stays as it was when the drag began, and it follows once the drag ends.
 * What uses it renders again only when what it reads changes.
 *
 * @param select - Reads it from the state of the document. It gives the very same thing for the same state.
 * @returns What was read
 */
export function useSettledDocument<T>(select: (state: IDocumentState) => T): T {
  return useSyncExternalStore(subscribeToSettledDocument, () => select(readSettledDocument()));
}
