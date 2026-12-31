import type { TNullable } from "@eoussama/core";
import type { IHistory } from "@satd/history";
import type { IDocument, IPalette } from "@satd/model";

import type { IPaletteChange } from "../types/palette.type.ts";

import { isSamePalette } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { PALETTES_STORAGE_KEY } from "../consts/storage.const.ts";
import { notify } from "../toast/toast.helper.ts";
import { hearPalettes } from "./change.helper.ts";
import { describePaletteStep } from "./describe.helper.ts";
import { followEverywhere, followMissed, followWaiting, spreadPalettes } from "./follow.helper.ts";
import { readPaletteStep } from "./step.helper.ts";



/**
 * @description
 * Turn what became of palettes around, as an undo does
 *
 * @param changes - What became of each palette
 * @returns What becomes of each as that is taken back
 */
function turnAround(changes: ReadonlyArray<IPaletteChange>): ReadonlyArray<IPaletteChange> {
  return changes.map(({ after, before, index }) => ({ before: after, after: before, index }));
}

/**
 * @description
 * What an undo or a redo has to do to the palettes of the browser
 */
interface ITravel {

  /**
   * @description
   * What is to become of each palette
   */
  readonly changes: ReadonlyArray<IPaletteChange>;

  /**
   * @description
   * What the step is called that is undone or done again
   */
  readonly label: TNullable<string>;
}

/**
 * @description
 * Tell what a history that went a step back or forth has to do to the palettes of the browser
 *
 * @param history - The history
 * @param before - The history before that
 * @returns What became of each palette in that step, turned around for one that was undone, or null where the history went nowhere
 */
function readTravel(history: IHistory<IDocument>, before: IHistory<IDocument>): TNullable<ITravel> {
  const { state } = history.present;

  if (state === before.present.state) {
    return null;
  }

  if (state === before.past.at(-1)?.state) {
    return { changes: turnAround(readPaletteStep(before.present.state)), label: before.present.label };
  }

  return state === before.future[0]?.state ? { changes: readPaletteStep(state), label: history.present.label } : null;
}

/**
 * @description
 * Take the palettes of the browser along with an undo or a redo of a step that changed them, and with that every other project that has them as they were.
 * One that was changed again since, in another tab, stays as it is there. The project has it as the step left it all the same,
 * and where it does not use the palette nothing would show of that, so it is said.
 *
 * @param travel - What is to become of each palette
 * @param documents - The document that was left and the one that is gone to
 */
function goAlong(travel: ITravel, documents: ReadonlyArray<IDocument>): void {
  const heard = usePaletteStore.getState().follow();
  const { palettes } = usePaletteStore.getState();
  const read = ({ after, before }: IPaletteChange): TNullable<IPalette> => palettes.find(({ id }) => id === (after ?? before)?.id) ?? null;
  const changes = travel.changes.filter(change => isSamePalette(read(change), change.before));
  const missed = travel.changes.filter(change => !changes.includes(change) && !isSamePalette(read(change), change.after));

  if (heard.length > 0) {
    // The project that is on may be one of those that follow, and whoever hears of this change of it is to have heard of it first.
    queueMicrotask(() => followEverywhere(heard));
  }

  if (changes.length > 0) {
    spreadPalettes(changes, travel.label ?? describePaletteStep(changes));
  }

  for (const change of missed) {
    const palette = read(change) ?? change.after ?? change.before;

    if (palette !== null && documents.every(document => document.palettes.every(({ id }) => id !== palette.id))) {
      notify(`${palette.name} was changed since in another tab, and stays as it is there.`);
    }
  }
}

/**
 * @description
 * Keep the palettes of the browser and the projects of this window one, for as long as the editor shows: hear of what other windows do to them,
 * take them along with an undo and a redo, and have the projects follow what waited for a drag to be over
 *
 * @returns Stops the watching
 */
export function watchPalettes(): () => void {
  /**
   * @description
   * Hear of what another window did, which the browser tells every window but that one
   *
   * @param event - What changed in the storage. It says no key where all of it was cleared.
   */
  const onStorage = (event: StorageEvent): void => {
    if (event.key === PALETTES_STORAGE_KEY) {
      hearPalettes();
    }
  };

  /**
   * @description
   * Look at the palettes as the user comes back to the window, which the browser may have put to sleep meanwhile
   */
  const onReturn = (): void => {
    if (document.visibilityState === "visible") {
      hearPalettes();
    }
  };

  let shown = useProjectStore.getState().id;

  const stop = useDocumentStore.subscribe(({ history }, { history: before }) => {
    const { id } = useProjectStore.getState();
    // Another project was gone to, whose history has nothing to do with the one before.
    const isOther = id !== shown;

    shown = id;

    if (isOther) {
      // Whoever shows it says right after that whether another window has it.
      queueMicrotask(followMissed);

      return;
    }

    if (history === before) {
      return;
    }

    const travel = readTravel(history, before);

    if (travel !== null && travel.changes.length > 0) {
      goAlong(travel, [before.present.state, history.present.state]);
    }

    if (history.gesture === null && before.gesture !== null) {
      // The gesture is over once everyone has heard of that.
      queueMicrotask(followWaiting);
    }
  });

  window.addEventListener("storage", onStorage);
  window.addEventListener("focus", onReturn);
  document.addEventListener("visibilitychange", onReturn);
  hearPalettes();

  return () => {
    stop();
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("focus", onReturn);
    document.removeEventListener("visibilitychange", onReturn);
  };
}
