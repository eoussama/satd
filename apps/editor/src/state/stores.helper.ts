import { useDocumentStore } from "./document.state.ts";
import { useSettingsStore } from "./settings.state.ts";



/**
 * @description
 * Listen for a change of any store of the editor.
 * It is for what reads more than one of them, as a command does to tell whether it is available.
 *
 * @param listener - Called after each change of a store
 * @returns Stops the listening
 */
export function subscribeToStores(listener: () => void): () => void {
  const unsubscribes = [useDocumentStore.subscribe(listener), useSettingsStore.subscribe(listener)];

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}
