import type { TSettingsSection } from "../enums/settings-section.enum.ts";

import { t } from "@satd/language";
import { ESettingsSection } from "../enums/settings-section.enum.ts";



/**
 * @description
 * The sections of the settings dialog in the order it lists them, each with what it is called and what it holds
 */
export const SETTINGS_SECTIONS: ReadonlyArray<readonly [section: TSettingsSection, title: string, hint: string]> = [
  [ESettingsSection.SHORTCUTS, t("settingsSection.shortcuts"), t("settingsSection.theKeysThatRunEachCommandClick")],
  [ESettingsSection.CANVAS, t("settingsSection.canvas"), t("settingsSection.howTheCanvasBehavesUnderThePointer")],
  [ESettingsSection.EDITOR, t("settingsSection.editor"), t("settingsSection.howTheEditorLooksHowNewThings")],
  [ESettingsSection.GAME, t("settingsSection.gameFiles"), t("settingsSection.yourOwnCopyOfTheGameIts")],
  [ESettingsSection.ABOUT, t("settingsSection.about"), t("settingsSection.whatTheEditorIsAndWhereIt")],
];
