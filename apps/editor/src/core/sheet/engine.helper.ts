import type { TNullable } from "@eoussama/core";

import type { ITabWork } from "../types/tab.type.ts";

import { t } from "@satd/language";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { ENGINE_PART } from "../consts/part.const.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { isSheetShown } from "../panel/sheet.helper.ts";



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
 * Load what keeps the text and the document one, unless it is loaded already
 *
 * @returns A promise that settles with it, or with null when the browser could not get it, which is said
 */
export async function loadEngine(): Promise<TNullable<TEngine>> {
  return askForPart(ENGINE_PART, t("sheet.theTextOfTheDocument"));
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
    ENGINE_PART.get()?.settleSheet();
  }
}

/**
 * @description
 * End the typing in the text, as the project is about to be left: take what the document does not say yet, and tell the browser what was typed in its palettes
 */
export function endTyping(): void {
  ENGINE_PART.get()?.leaveSheet();
}

/**
 * @description
 * Read the text to keep with the project: the one the document is written as, with what was done on the canvas in it.
 * What is half typed is left to be typed on, and is no part of it.
 *
 * @param aside - What the window has of a project whose tab is not on, or null for the one being edited, which it is unless given
 * @returns The text, or null when the user typed none of it: the document can be printed again at any time
 */
export function readKeptText(aside: TNullable<ITabWork> = null): TNullable<string> {
  const { kept, said } = aside?.sheet ?? useSheetStore.getState();
  const engine = ENGINE_PART.get();

  if (kept === null && engine?.isTyped(aside ?? undefined) !== true) {
    return null;
  }

  if (aside !== null) {
    return said === null || engine === null ? kept : engine.readTextAside(aside);
  }

  engine?.settleSheet(false);

  const { said: settled, typed: own } = useSheetStore.getState();

  return said === null && settled === null ? kept : own === null ? null : settled?.reading.source ?? kept;
}

/**
 * @description
 * Have the text that is kept with the project say the document before it is read, without holding the page: writing what thousands of TextDraws
 * went through into it takes most of a second, and is done a slice at a time. A project the user typed no text of has none to wait for.
 *
 * @param aside - What the window has of a project whose tab is not on, or null for the one being edited, which it is unless given
 * @returns A promise that settles once the text can be read at once
 */
export async function settleKeptText(aside: TNullable<ITabWork> = null): Promise<void> {
  const engine = ENGINE_PART.get();

  if (engine !== null && ((aside?.sheet ?? useSheetStore.getState()).kept !== null || engine.isTyped(aside ?? undefined))) {
    await (aside === null ? engine.settleSheetSoon() : engine.settleTextAside(aside));
  }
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
   * Check if there is a use for a text: the panel shows it, or the project has one
   *
   * @returns True if there is, false otherwise
   */
  const isUsed = (): boolean => isSheetShown(useSettingsStore.getState().settings, ESheetTab.TEXT) || useSheetStore.getState().kept !== null;

  /**
   * @description
   * Start the engine, once it is loaded and there is a use for it
   */
  const start = (): void => {
    if (stop === null && !isStopped && isUsed()) {
      stop = ENGINE_PART.get()?.watchSheet() ?? null;
    }
  };

  /**
   * @description
   * Load the engine and start it. The panel that shows the text says by itself when it cannot be loaded, and has the way to try again.
   */
  const begin = (): void => {
    if (isLoading || stop !== null || !isUsed()) {
      return;
    }

    isLoading = true;

    void (isSheetShown(useSettingsStore.getState().settings, ESheetTab.TEXT) ? ENGINE_PART.load() : loadEngine()).then(() => {
      isLoading = false;
      start();
    });
  };

  // One that could not be loaded is asked for again when the text is shown again, and not at every change of a setting.
  const unsubscribes = [
    useSettingsStore.subscribe((state, previous) => isSheetShown(state.settings, ESheetTab.TEXT) !== isSheetShown(previous.settings, ESheetTab.TEXT) && begin()),
    useSheetStore.subscribe((state, previous) => state.kept !== previous.kept && begin()),
  ];

  begin();

  // The panel may be what gets it in the end, when the user has it try again.
  void ENGINE_PART.arrival.then(start);

  return () => {
    isStopped = true;
    unsubscribes.forEach(unsubscribe => unsubscribe());
    stop?.();
  };
}
