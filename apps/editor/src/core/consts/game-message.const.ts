import { t } from "@satd/language";



/**
 * @description
 * What is said when what the user handed over holds nothing the editor reads: which folder to give it, and what it looks for there
 */
export const NOTHING_FOUND = t("gameMessage.nothingTheEditorReadsWasFoundThere");

/**
 * @description
 * What is said when what the user handed over holds files the editor reads and the game could read none of them,
 * before what is wrong with the first
 */
export const NOTHING_USABLE = t("gameMessage.noneOfTheFilesFoundThereIs");

/**
 * @description
 * What is asked before the game's files are forgotten
 */
export const FORGET_QUESTION = {
  title: t("gameMessage.forgetTheGamesFiles"),
  message: t("gameMessage.theyAreTakenOutOfThisBrowser"),
  confirm: t("gameMessage.forget"),
  destructive: true,
  alternative: null,
} as const;

/**
 * @description
 * What is said of the models when the folder was read by a version of the editor that did not look for them
 */
export const MODELS_UNREAD = t("gameMessage.yourFolderWasReadBeforeTheEditor");
