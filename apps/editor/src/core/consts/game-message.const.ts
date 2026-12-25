/**
 * @description
 * What is said when what the user handed over holds nothing the editor reads: which folder to give it, and what it looks for there
 */
export const NOTHING_FOUND = "Nothing the editor reads was found there. Give it the folder that holds gta_sa.exe: it looks for data/fonts.dat, models/fonts.txd and the texture dictionaries (.txd) of the models folder.";

/**
 * @description
 * What is said when what the user handed over holds files the editor reads and the game could read none of them,
 * before what is wrong with the first
 */
export const NOTHING_USABLE = "None of the files found there is one the game reads. Give it the folder that holds gta_sa.exe.";

/**
 * @description
 * What is asked before the game's files are forgotten
 */
export const FORGET_QUESTION = {
  title: "Forget the game's files?",
  message: "They are taken out of this browser, and the editor draws in outline again. Your game folder is not touched.",
  confirm: "Forget",
  destructive: true,
  alternative: null,
} as const;

/**
 * @description
 * What is said of the models when the folder was read by a version of the editor that did not look for them
 */
export const MODELS_UNREAD = "Your folder was read before the editor could show models. Read it again to see model previews.";
