import type { TNullable } from "@eoussama/core";

import { tryCatch } from "@eoussama/core";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { isSheetShown } from "../panel/sheet.helper.ts";
import { notify } from "../toast/toast.helper.ts";



/*
 * The way to what keeps the text and the document one (sync.helper.ts), which is loaded once somebody has a use for a text:
 * it is shown in its panel, or a project that was kept with one is. Until then the editor carries none of it.
 */

/**
 * @description
 * What keeps the text and the document one
 */
type TEngine = typeof import("./sync.helper.ts");

/**
 * @description
 * The engine once it is loaded, or null until then
 */
let engine: TNullable<TEngine> = null;

/**
 * @description
 * Load what keeps the text and the document one, unless it is loaded already
 *
 * @returns A promise that settles with it, or with null when the browser could not get it, which is said
 */
export async function loadEngine(): Promise<TNullable<TEngine>> {
  const [error, loaded] = await tryCatch<Error, TEngine>(async () => import("./sync.helper.ts"));

  if (error !== null) {
    notify("The text of the document could not be loaded. Check the connection and open it again.", { tone: EToastTone.ERROR });

    return null;
  }

  engine = loaded;

  return loaded;
}

/**
 * @description
 * Check if something was typed in the text that the document does not say yet, which is the last thing the user did
 *
 * @returns True if there is, false while the two say the same
 */
export function hasTyping(): boolean {
  return useSheetStore.getState().draft !== null;
}

/**
 * @description
 * Take what was typed in the text and the document does not say yet, before something else goes by the document
 */
export function settleTyping(): void {
  if (hasTyping()) {
    engine?.settleSheet();
  }
}

/**
 * @description
 * Read the text to keep with the project: the one the document is written as, with what was done on the canvas in it.
 * What is half typed is left to be typed on, and is no part of it.
 *
 * @returns The text, or null when the user typed none of it: the document can be printed again at any time
 */
export function readKeptText(): TNullable<string> {
  const { kept, said } = useSheetStore.getState();

  if (kept === null && engine?.isTyped() !== true) {
    return null;
  }

  engine?.settleSheet(false);

  const { said: settled, typed: own } = useSheetStore.getState();

  return said === null && settled === null ? kept : own === null ? null : settled?.reading.source ?? kept;
}

/**
 * @description
 * Keep the text and the document one for as long as the editor shows, from the moment there is a use for a text
 *
 * @returns Stops it
 */
export function watchText(): () => void {
  let stop: TNullable<() => void> = null;
  let isStopped = false;
  let isLoading = false;

  /**
   * @description
   * Load the engine and start it, once the panel shows the text or the project has one
   */
  const begin = (): void => {
    const isUsed = isSheetShown(useSettingsStore.getState().settings, ESheetTab.TEXT) || useSheetStore.getState().kept !== null;

    if (!isUsed || isLoading || stop !== null) {
      return;
    }

    isLoading = true;

    void loadEngine().then((loaded) => {
      isLoading = false;

      if (loaded !== null && !isStopped) {
        stop = loaded.watchSheet();
      }
    });
  };

  // One that could not be loaded is asked for again when the text is shown again, and not at every change of a setting.
  const unsubscribes = [
    useSettingsStore.subscribe((state, previous) => isSheetShown(state.settings, ESheetTab.TEXT) !== isSheetShown(previous.settings, ESheetTab.TEXT) && begin()),
    useSheetStore.subscribe((state, previous) => state.kept !== previous.kept && begin()),
  ];

  begin();

  return () => {
    isStopped = true;
    unsubscribes.forEach(unsubscribe => unsubscribe());
    stop?.();
  };
}
