import type { THudPart } from "@satd/hud";

import type { IHudSettings } from "../types/settings.type.ts";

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
