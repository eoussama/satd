import { useAppStore } from "./app.state.ts";
import { useDialogStore } from "./dialog.state.ts";
import { useDocumentStore } from "./document.state.ts";
import { useGameStore } from "./game.state.ts";
import { useSettingsStore } from "./settings.state.ts";
import { useViewStore } from "./view.state.ts";



/**
 * @description
 * Listen for a change of any store a command reads: the document, the settings, the view, what shows over the editor
 * and what is known of the user's game.
 * It is for what reads more than one of them, as a command does to tell whether it is available.
 * The store of the cursor is left out, which changes with every move of the pointer and decides nothing.
 * The store of the editor as an app is among them: a command can depend on what the browser offers.
 *
 * @param listener - Called after each change of a store
 * @returns Stops the listening
 */
export function subscribeToStores(listener: () => void): () => void {
  const unsubscribes = [
    useAppStore.subscribe(listener),
    useDocumentStore.subscribe(listener),
    useSettingsStore.subscribe(listener),
    useViewStore.subscribe(listener),
    useDialogStore.subscribe(listener),
    useGameStore.subscribe(listener),
  ];

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}
