/**
 * @description
 * What is said when what the user handed over holds nothing the editor reads
 */
export const NOTHING_FOUND = "Nothing the editor reads was found there. It looks for data/fonts.dat, models/fonts.txd and the texture dictionaries of the models folder.";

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
