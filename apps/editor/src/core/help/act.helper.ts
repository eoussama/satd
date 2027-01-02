import type { THelpAct } from "../enums/help-act.enum.ts";

import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { runCommand } from "../commands/command.helper.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EHelpAct } from "../enums/help-act.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";



/**
 * @description
 * What each button of the help that does something is called, and what it does. The one that only opens a page on the web is a link.
 */
export const HELP_ACTS: Readonly<Record<Exclude<THelpAct, typeof EHelpAct.REFERENCE>, { readonly title: string; readonly run: () => void }>> = {
  [EHelpAct.GAME_FILES]: { title: t("help.openGameFiles"), run: () => useDialogStore.getState().openSettings(ESettingsSection.GAME) },
  [EHelpAct.TEMPLATES]: { title: t("help.beginWithATemplate"), run: () => runCommand(ECommand.NEW_PROJECT) },
  [EHelpAct.COPY_GUIDE]: { title: t("commands.copyGuideForAiChats"), run: () => runCommand(ECommand.COPY_GUIDE) },
};
