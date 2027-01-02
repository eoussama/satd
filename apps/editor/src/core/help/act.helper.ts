import type { THelpAct } from "../enums/help-act.enum.ts";

import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { runCommand } from "../commands/command.helper.ts";
import { AI_TOOLS_URL, FORMAT_URL } from "../consts/about.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EHelpAct } from "../enums/help-act.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";



/**
 * @description
 * What only opens a page on the web, and is a link for that
 */
type THelpPage = typeof EHelpAct.AI_TOOLS | typeof EHelpAct.REFERENCE;

/**
 * @description
 * The page behind each link
 */
export const HELP_PAGES: Readonly<Record<THelpPage, string>> = { [EHelpAct.REFERENCE]: FORMAT_URL, [EHelpAct.AI_TOOLS]: AI_TOOLS_URL };

/**
 * @description
 * What each button of the help that does something is called, and what it does
 */
export const HELP_ACTS: Readonly<Record<Exclude<THelpAct, THelpPage>, { readonly title: string; readonly run: () => void }>> = {
  [EHelpAct.GAME_FILES]: { title: t("help.openGameFiles"), run: () => useDialogStore.getState().openSettings(ESettingsSection.GAME) },
  [EHelpAct.TEMPLATES]: { title: t("help.beginWithATemplate"), run: () => runCommand(ECommand.NEW_PROJECT) },
  [EHelpAct.COPY_GUIDE]: { title: t("commands.copyGuideForAiChats"), run: () => runCommand(ECommand.COPY_GUIDE) },
};

/**
 * @description
 * Check if something in the help only opens a page on the web
 *
 * @param act - What it does
 * @returns True if it does, false for what does something in the editor
 */
export function isHelpPage(act: THelpAct): act is THelpPage {
  return act in HELP_PAGES;
}
