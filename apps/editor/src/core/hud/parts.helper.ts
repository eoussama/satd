import type { TNullable } from "@eoussama/core";
import type { THudPart } from "@satd/hud";

import type { IHudSettings } from "../types/settings.type.ts";

import { EHudPart } from "@satd/hud";
import { useSettingsStore } from "../../state/settings.state.ts";
import { HUD_OFFERS } from "../consts/hud.const.ts";



/**
 * @description
 * Check if anything of what the game and SA-MP show is shown over the screen
 *
 * @param hud - What shows
 * @returns True if any part is on, false otherwise
 */
export function isAnyHudShown(hud: IHudSettings): boolean {
  return Object.values(hud.parts).some(Boolean);
}

/**
 * @description
 * Check if all of what the game and SA-MP show is shown over the screen
 *
 * @param hud - What shows
 * @returns True if every part is on, false otherwise
 */
export function isAllHudShown(hud: IHudSettings): boolean {
  return Object.values(hud.parts).every(Boolean);
}

/**
 * @description
 * Show a part of what the game and SA-MP show, or hide it. It is a setting of the editor, and no step of the history.
 *
 * @param part - The part
 * @param isShown - Whether it is to show
 */
export function showHudPart(part: THudPart, isShown: boolean): void {
  const { setHud, settings } = useSettingsStore.getState();

  setHud({ parts: { ...settings.hud.parts, [part]: isShown } });
}

/**
 * @description
 * Show all of what the game and SA-MP show, or none of it
 *
 * @param isShown - Whether it is to show
 */
export function showAllHud(isShown: boolean): void {
  useSettingsStore.getState().setHud({ parts: Object.fromEntries(HUD_OFFERS.map(({ part }) => [part, isShown])) as IHudSettings["parts"] });
}

/**
 * @description
 * What of the HUD showed as it was last switched off as a whole, or null when it was not yet. It is what comes back with it.
 */
let before: TNullable<IHudSettings["parts"]> = null;

/**
 * @description
 * Check if anything but the chat shows over the screen, which is what is meant by the HUD where the chat is switched beside it
 *
 * @param hud - What shows
 * @returns True if any of those parts is on, false otherwise
 */
export function isHudShown(hud: IHudSettings): boolean {
  return HUD_OFFERS.some(({ part }) => part !== EHudPart.CHAT && hud.parts[part]);
}

/**
 * @description
 * Show the HUD as a whole or hide it, and leave the chat as it is. What of it showed before it was hidden comes back,
 * and all of it where nothing did.
 *
 * @param isShown - Whether it is to show
 */
export function showHud(isShown: boolean): void {
  const { setHud, settings } = useSettingsStore.getState();
  const { parts } = settings.hud;

  if (isShown === isHudShown(settings.hud)) {
    return;
  }

  if (!isShown) {
    before = parts;
  }

  setHud({ parts: { ...Object.fromEntries(HUD_OFFERS.map(({ part }) => [part, isShown && (before?.[part] ?? true)])) as IHudSettings["parts"], [EHudPart.CHAT]: parts.chat } });
}
