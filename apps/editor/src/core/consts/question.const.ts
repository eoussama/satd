import type { IQuestion } from "../types/question.type.ts";



/**
 * @description
 * What is asked before every command is given back the shortcuts it started with
 */
export const RESET_SHORTCUTS_QUESTION: IQuestion = {
  title: "Reset all shortcuts?",
  message: "Every command goes back to the shortcuts it started with. The shortcuts you set are lost.",
  confirm: "Reset shortcuts",
  destructive: true,
  alternative: null,
};

/**
 * @description
 * What is asked before every setting is put back to its default
 */
export const RESET_SETTINGS_QUESTION: IQuestion = {
  title: "Reset all settings?",
  message: "Every setting goes back to its default, the shortcuts among them. Your projects are left as they are.",
  confirm: "Reset settings",
  destructive: true,
  alternative: null,
};
