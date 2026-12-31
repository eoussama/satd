import type { IEditorSettings, IHudSettings } from "../types/settings.type.ts";

import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { HUD_GROUPS } from "../consts/hud.const.ts";
import { startProject } from "../project/session.helper.ts";
import { isUntouched } from "../tabs/show.helper.ts";



/**
 * @description
 * The parts of the HUD that are the game's own, without the chat and the list of kills, which are SA-MP's
 */
const GAME_PARTS = (HUD_GROUPS[0]?.offers ?? []).map(offer => offer.part);

/**
 * @description
 * Choose what new projects start with. The one that is on is a new one too for as long as nobody touched it: it is started again with what was chosen,
 * under its own id, so it shows that at once and is still one nobody touched, which the browser keeps nothing of. Any other keeps what it has.
 *
 * @param change - What new projects are to start with
 */
export function setNewProjects(change: Partial<Pick<IEditorSettings, "scene" | "server">>): void {
  useSettingsStore.getState().setEditor(change);

  if (isUntouched()) {
    startProject(useProjectStore.getState().id);
  }
}

/**
 * @description
 * Check if anything of the game's own HUD shows over the screen
 *
 * @param hud - What shows
 * @returns True if any part of it is on, false otherwise
 */
export function isGameHudShown(hud: IHudSettings): boolean {
  return GAME_PARTS.some(part => hud.parts[part]);
}

/**
 * @description
 * Show all of the game's own HUD, or none of it, and leave the chat and the list of kills as they are
 *
 * @param isShown - Whether it is to show
 */
export function showGameHud(isShown: boolean): void {
  const { setHud, settings } = useSettingsStore.getState();

  setHud({ parts: { ...settings.hud.parts, ...Object.fromEntries(GAME_PARTS.map(part => [part, isShown])) } });
}
