/**
 * @description
 * What is said when what the user handed over holds nothing the editor reads: which folder to give it, and what it looks for there
 */
export const NOTHING_FOUND = "Nothing the editor reads was found there. Give it the folder that holds gta_sa.exe: it looks for data/fonts.dat, models/fonts.txd and the texture dictionaries (.txd) of the models folder.";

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
