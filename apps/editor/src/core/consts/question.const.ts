import type { IQuestion } from "../types/question.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * What is asked before every command is given back the shortcuts it started with
 */
export const RESET_SHORTCUTS_QUESTION: IQuestion = {
  title: t("question.resetAllShortcuts"),
  message: t("question.everyCommandGoesBackToTheShortcuts"),
  confirm: t("question.resetShortcuts"),
  destructive: true,
  alternative: null,
};

/**
 * @description
 * What is asked before every setting is put back to its default
 */
export const RESET_SETTINGS_QUESTION: IQuestion = {
  title: t("question.resetAllSettings"),
  message: t("question.everySettingGoesBackToItsDefault"),
  confirm: t("question.resetSettings"),
  destructive: true,
  alternative: null,
};
