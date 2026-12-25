import type { IScreenLayout } from "../core/types/layout.type.ts";

import { useSyncExternalStore } from "react";
import { readScreenLayout } from "../core/layout/screen.helper.ts";
import { subscribeToStores } from "../state/stores.helper.ts";



/**
 * @description
 * Read the layout of the document being edited on the target screen, and keep it up to date.
 * It is the layout the stage draws from, worked out once for each change however many read it,
 * so what uses it renders again only when the document is laid out anew.
 *
 * @returns The layout of the document as it is now
 */
export function useScreenLayout(): IScreenLayout {
  return useSyncExternalStore(subscribeToStores, readScreenLayout);
}
