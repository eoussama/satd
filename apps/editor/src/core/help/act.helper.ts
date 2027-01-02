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
 * What each button and each link of the help is called, and what it does: something in the editor, or a page on the web that it opens
 */
export const HELP_ACTS = {
  [EHelpAct.GAME_FILES]: { title: t("help.openGameFiles"), run: () => useDialogStore.getState().openSettings(ESettingsSection.GAME) },
  [EHelpAct.TEMPLATES]: { title: t("help.beginWithATemplate"), run: () => runCommand(ECommand.NEW_PROJECT) },
  [EHelpAct.COPY_GUIDE]: { title: t("commands.copyGuideForAiChats"), run: () => runCommand(ECommand.COPY_GUIDE) },
  [EHelpAct.REFERENCE]: { title: t("help.readAllOfItInEnglish"), url: FORMAT_URL },
  [EHelpAct.AI_TOOLS]: { title: t("help.readAllOfItInEnglish"), url: AI_TOOLS_URL },
} as const satisfies Readonly<Record<THelpAct, { readonly title: string; readonly run: () => void } | { readonly title: string; readonly url: string }>>;
