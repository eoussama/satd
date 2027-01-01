import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";
import type { IHudOffer } from "../types/hud.type.ts";
import type { IHudSettings } from "../types/settings.type.ts";

import { t } from "@satd/language";
import { useSettingsStore } from "../../state/settings.state.ts";
import { HUD_OFFERS } from "../consts/hud.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { isAllHudShown, isAnyHudShown, showAllHud, showHudPart } from "../hud/parts.helper.ts";



/**
 * @description
 * What everything that shows over the screen is called as well, for the command menu
 */
const WORDS = t("commands.hudWhatTheGameShowsOverlay");

/**
 * @description
 * Read what shows of the HUD and of SA-MP
 *
 * @returns What shows
 */
function readHud(): IHudSettings {
  return useSettingsStore.getState().settings.hud;
}

/**
 * @description
 * Make the command that shows a part of what the game and SA-MP show when it is hidden, and hides it when it shows
 *
 * @param offer - The part, as it is offered
 * @returns The command
 */
function createToggle(offer: IHudOffer): ICommand {
  return {
    id: offer.command,
    title: offer.title,
    words: t("commands.wordsWords2ShowHide", { words: offer.words, words2: WORDS }),
    group: ECommandGroup.VIEW,
    shortcuts: [],
    whileTyping: false,
    repeats: false,
    isAvailable: () => true,
    isActive: () => readHud().parts[offer.part],
    run: () => showHudPart(offer.part, !readHud().parts[offer.part]),
  };
}

/**
 * @description
 * Make the command that shows all of what the game and SA-MP show, or hides all of it
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param isShown - Whether it shows everything
 * @param isAvailable - Tells whether anything is left for it to do
 * @returns The command
 */
function createAll(id: TCommand, title: string, isShown: boolean, isAvailable: () => boolean): ICommand {
  return { id, title, words: t("commands.wordsAllEverythingNone", { words: WORDS }), group: ECommandGroup.VIEW, shortcuts: [], whileTyping: false, repeats: false, isAvailable, run: () => showAllHud(isShown) };
}

/**
 * @description
 * The commands that show and hide what the game and SA-MP show over a screen: one for each part, one for all of them and one for none
 */
export const HUD_COMMANDS: ReadonlyArray<ICommand> = [
  ...HUD_OFFERS.map(createToggle),
  createAll(ECommand.SHOW_HUD, t("commands.showTheWholeHud"), true, () => !isAllHudShown(readHud())),
  createAll(ECommand.HIDE_HUD, t("commands.hideTheWholeHud"), false, () => isAnyHudShown(readHud())),
];
