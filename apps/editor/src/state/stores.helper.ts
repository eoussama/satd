import type { IDocumentState } from "../core/types/state/document-state.type.ts";

import { isDrawTool } from "../core/tool/kind.helper.ts";
import { onceChanged } from "../core/utils/at-once.ts";
import { useAppStore } from "./app.state.ts";
import { useDialogStore } from "./dialog.state.ts";
import { useDocumentStore } from "./document.state.ts";
import { useGameStore } from "./game.state.ts";
import { useGuideStore } from "./guide.state.ts";
import { useHalvesStore } from "./halves.state.ts";
import { useHelpStore } from "./help.state.ts";
import { usePaletteStore } from "./palette.state.ts";
import { usePrefabStore } from "./prefab.state.ts";
import { useSettingsStore } from "./settings.state.ts";
import { useTabsStore } from "./tabs.state.ts";
import { useToolStore } from "./tool.state.ts";
import { useViewStore } from "./view.state.ts";



/**
 * @description
 * Read the document being edited and what is selected in it as the panels show them:
 * as they are now, and while something is dragged on the canvas as they were when the drag began
 *
 * @returns The state of the document
 */
export function readSettledDocument(): IDocumentState {
  return useToolStore.getState().held ?? useDocumentStore.getState();
}

/**
 * @description
 * Listen for a change of the document being edited, or of what is selected in it, and hear nothing of the many changes
 * a drag on the canvas makes until it ends. It is for everything around the canvas that renders:
 * a drag among thousands of TextDraws would wait for the panels to keep up with it.
 * As another project is gone to, it is told of once, when all of that is there.
 *
 * @param listener - Called after each change, and once when a drag ends
 * @returns Stops the listening
 */
export function subscribeToSettledDocument(listener: () => void): () => void {
  const told = onceChanged(listener);
  const unsubscribes = [
    useDocumentStore.subscribe(() => useToolStore.getState().held === null && told()),
    useToolStore.subscribe((state, previous) => state.held === null && previous.held !== null && told()),
  ];

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}

/**
 * @description
 * Listen for what a drag on the canvas makes of the document: with every move while it goes on, and once more as it ends,
 * with the document as the drag leaves it or, when it is given up, as it was.
 * It is for the few numbers around the canvas that go along with a drag, which are written where they show without rendering anything.
 * A drag that draws is not told of: what it draws is no TextDraw those numbers are of.
 *
 * @param follow - Called with the state of the document as the drag has it
 * @returns Stops the listening
 */
export function followDrag(follow: (state: IDocumentState) => void): () => void {
  const unsubscribes = [
    useDocumentStore.subscribe((state) => {
      const { held, tool } = useToolStore.getState();

      if (held !== null && !isDrawTool(tool)) {
        follow(state);
      }
    }),
    useToolStore.subscribe((state, previous) => state.held === null && previous.held !== null && !isDrawTool(state.tool) && follow(useDocumentStore.getState())),
  ];

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}

/**
 * @description
 * Listen for a change of any store a command reads: the document, the settings, the view, what shows over the editor, the projects that are open,
 * the prefabs and the palettes there are, what is known of the user's game, whether the help is open, and which half of the side panel gives way to the other.
 * It is for what reads more than one of them, as a command does to tell whether it is available.
 * A drag on the canvas is told of once it ends, as nothing around the canvas renders during one, and of what the pointer does there
 * only that a tool is taken up, or put down, and that another guide is selected.
 * The store of the cursor is left out, which changes with every move of the pointer and decides nothing.
 * The store of the editor as an app is among them: a command can depend on what the browser offers.
 *
 * @param listener - Called after each change of a store
 * @returns Stops the listening
 */
export function subscribeToStores(listener: () => void): () => void {
  const told = onceChanged(listener);
  const unsubscribes = [
    useAppStore.subscribe(told),
    subscribeToSettledDocument(listener),
    useSettingsStore.subscribe(told),
    useViewStore.subscribe(told),
    useToolStore.subscribe(({ tool }, previous) => tool !== previous.tool && told()),
    useGuideStore.subscribe(({ selected }, previous) => selected !== previous.selected && told()),
    useHalvesStore.subscribe(told),
    useDialogStore.subscribe(told),
    useGameStore.subscribe(told),
    useTabsStore.subscribe(told),
    useHelpStore.subscribe(({ isOpen }, previous) => isOpen !== previous.isOpen && told()),
    usePrefabStore.subscribe(told),
    // While a color of a palette is dragged it is another with every move, and is told of with the document once that ends.
    usePaletteStore.subscribe(() => useToolStore.getState().held === null && told()),
  ];

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}
